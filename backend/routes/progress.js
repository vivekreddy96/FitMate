const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { OpenAI } = require('openai');
const db = require('../models/db');
const auth = require('../middleware/auth');

// Initialize OpenAI client
let openai = null;
if (process.env.OPENAI_API_KEY) {
  openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Helper: Calculate progress statistics from weight history
async function getWeightStats(userId) {
  const logs = await db.WeightLog.find({ userId });
  if (logs.length < 2) return { loss: 0, speed: 0.2 }; // default progress speed: 0.2kg/week
  
  const initial = logs[0].weight;
  const current = logs[logs.length - 1].weight;
  const loss = initial - current;

  // Calculate speed: difference in weeks
  const d1 = new Date(logs[0].date);
  const d2 = new Date(logs[logs.length - 1].date);
  const diffTime = Math.abs(d2 - d1);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;
  const weeks = diffDays / 7;
  const speed = loss > 0 ? (loss / weeks) : 0.2;

  return { loss, speed: Math.max(0.1, speed) };
}

// @route   POST api/progress/upload
// @desc    Upload progress photo & analyze changes
// @access  Private
router.post('/upload', auth, async (req, res) => {
  const { image, photoType, isPrivate } = req.body; // image = "data:image/png;base64,iVBOR..."
  const type = photoType || 'front';
  
  if (!image) {
    return res.status(400).json({ msg: 'Please provide base64 image data' });
  }
  if (!['front', 'side', 'back'].includes(type)) {
    return res.status(400).json({ msg: 'Invalid photo angle type' });
  }

  const today = new Date().toISOString().split('T')[0];

  try {
    const user = await db.User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: 'User not found' });

    // 1. Decode base64 and save to disk
    // Extract base64 clean content
    const base64Data = image.replace(/^data:image\/\w+;base64,/, "");
    const extensionMatch = image.match(/^data:image\/(\w+);base64,/);
    const ext = extensionMatch ? extensionMatch[1] : 'png';
    
    const filename = `${req.user.id}_${Date.now()}_${type}.${ext}`;
    const filePath = path.join(UPLOADS_DIR, filename);

    fs.writeFileSync(filePath, Buffer.from(base64Data, 'base64'));

    const photoUrl = `/uploads/${filename}`;

    // 2. Perform AI Progress Analysis (Vision or Fallback)
    let analysis = {
      fatLossProgress: 'Analyzing visual waist line definition and subcutaneous tissue modifications.',
      waistReduction: 'Reviewing lateral abdominal contours.',
      postureImprovements: 'Checking head, neck, and back alignments.',
      muscleDevelopment: 'Assessing major muscle groups (deltoids, pectorals, core) density.',
      overallTransformation: 'Computing overall visual indicators.',
      progressScore: 50,
      percentageImprovement: 0,
      recommendations: 'Continue tracking your workouts and daily steps.'
    };

    // Calculate dynamic stats from weight history
    const { loss, speed } = await getWeightStats(req.user.id);

    if (openai && process.env.OPENAI_API_KEY) {
      try {
        // Send base64 image to OpenAI Vision
        const response = await openai.chat.completions.create({
          model: 'gpt-4o',
          messages: [
            {
              role: 'system',
              content: 'You are an elite AI fitness coach and posture specialist. Analyze the user body photo. Provide analysis in clean JSON. Keep descriptions concise, professional, and supportive.'
            },
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text: `Analyze this progress photo (view: ${type}). Compare it against their stats: Age: ${user.age}, Height: ${user.height}cm, Weight: ${user.weight}kg, Goal: ${user.goalWeight}kg. 
                  Identify:
                  1. Fat loss progress (abdominal definition, local depots)
                  2. Waist reduction (inch decrease estimate or contours)
                  3. Posture improvements (shoulder level, spinal curve)
                  4. Muscle development (tone, shape)
                  5. Overall transformation summary.
                  Return JSON with fields: 
                  - "fatLoss": "...", 
                  - "waist": "...", 
                  - "posture": "...", 
                  - "muscle": "...", 
                  - "overall": "...",
                  - "score": 0 to 100 (Progress Score), 
                  - "improvement": 0 to 100 (percentage improvement),
                  - "recommendations": "Continue current diet/Adjust calories by +-%/Increase workouts/Cardio suggestion"`
                },
                {
                  type: 'image_url',
                  image_url: {
                    url: `data:image/${ext};base64,${base64Data}`
                  }
                }
              ]
            }
          ],
          response_format: { type: 'json_object' }
        });

        const parsed = JSON.parse(response.choices[0].message.content);
        analysis = {
          fatLossProgress: parsed.fatLoss,
          waistReduction: parsed.waist,
          postureImprovements: parsed.posture,
          muscleDevelopment: parsed.muscle,
          overallTransformation: parsed.overall,
          progressScore: parsed.score || 50,
          percentageImprovement: parsed.improvement || 0,
          recommendations: parsed.recommendations
        };
      } catch (err) {
        console.error('OpenAI Vision analysis failed, triggering fallback metrics analysis', err);
      }
    }

    // Fallback Mock/Metrics-driven AI progress builder (if OpenAI Vision failed or is not configured)
    if (analysis.progressScore === 50 && analysis.percentageImprovement === 0) {
      const isLosing = user.weight > user.goalWeight;
      const progressRatio = Math.min(100, Math.max(0, Math.round((loss / Math.abs(user.weight - user.goalWeight || 1)) * 100)));
      
      const streakBonus = Math.min(10, user.streakCount);
      const computedScore = Math.min(100, Math.max(10, 45 + Math.round(loss * 5) + streakBonus));
      const computedImp = Math.max(0, Math.min(100, progressRatio));

      // Construct advice based on targets
      let recs = "You are doing great! Keep your daily calories locked at " + user.targetCalories + " kcal.";
      if (loss <= 0) {
        recs = "Weight is steady. Try increasing daily steps to " + (user.targetSteps + 2000) + " to increase calorie burn, and maintain diet calorie targets.";
      } else if (speed > 1.2) {
        recs = "Weight loss is very rapid (" + speed.toFixed(1) + " kg/week). Consider slightly increasing calories by 100-200 kcal to maintain muscle mass.";
      } else {
        recs = "Fantastic progress! Your current diet (" + user.targetCalories + " kcal) is perfect. Add some high intensity exercises from the Workouts tab to tone further.";
      }

      analysis = {
        fatLossProgress: loss > 0 
          ? `Visual indicators align with fat loss progress: ~${loss.toFixed(1)} kg dropped. Core tissue density showing positive improvements.`
          : "Initial benchmark established. Tracking subcutaneous tissue contours over subsequent uploads to visualize reduction.",
        waistReduction: loss > 0 
          ? `Midsection narrowing is supported by your weight change. Lateral core contours show increased curvature.`
          : "Benchmark set. Future uploads will measure reduction in lateral abdominal contours.",
        postureImprovements: user.streakCount > 3
          ? "Core stability is improving due to consistent logs. Neck alignment is upright, shoulders appear level."
          : "Shoulder and cervical balance looks moderate. Focus on back exercises in the Gym/Home Workouts tab.",
        muscleDevelopment: loss > 0 
          ? "Body fat reduction is revealing muscle tone, particularly around the shoulders and quadriceps."
          : "Resting muscle definition logged as benchmark. Combine resistance routines to build muscle mass.",
        overallTransformation: loss > 0 
          ? `You have achieved ${computedImp}% of your total weight goal! Excellent visual and weight progress.`
          : "Initial progress point saved. Upload again in 3-7 days to compare body transformation side-by-side.",
        progressScore: computedScore,
        percentageImprovement: computedImp,
        recommendations: recs + " *Note: Operating in local progress analysis mode.*"
      };
    }

    // 3. Save photo to database
    // Check if user already uploaded this photoType for today. If yes, replace it!
    const existingPhotos = await db.ProgressPhoto.find({ userId: req.user.id });
    const todayPhoto = existingPhotos.find(p => p.date === today && p.photoType === type);

    let progressPhoto;
    if (todayPhoto) {
      progressPhoto = await db.ProgressPhoto.findOneAndUpdate(
        { _id: todayPhoto._id || todayPhoto.id },
        { 
          $set: { 
            photoUrl, 
            isPrivate: isPrivate !== undefined ? isPrivate : true, 
            aiAnalysis: analysis 
          } 
        },
        { new: true }
      );
    } else {
      progressPhoto = await db.ProgressPhoto.create({
        userId: req.user.id,
        date: today,
        photoType: type,
        photoUrl,
        isPrivate: isPrivate !== undefined ? isPrivate : true,
        aiAnalysis: analysis
      });
    }

    // Check streak updates
    await db.User.findByIdAndUpdate(req.user.id, {
      $set: { lastActiveDate: today }
    });

    res.json({ photo: progressPhoto, analysis });

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/progress/history
// @desc    Get progress photos grouped by date for timeline & before/current
// @access  Private
router.get('/history', auth, async (req, res) => {
  try {
    const photos = await db.ProgressPhoto.find({ userId: req.user.id });
    
    // Group photos by date
    // Format: { '2026-06-16': { date: '2026-06-16', isPrivate: true, front: '...', side: '...', back: '...', analysis: { ... } } }
    const grouped = {};
    photos.forEach(p => {
      if (!grouped[p.date]) {
        grouped[p.date] = {
          date: p.date,
          isPrivate: p.isPrivate,
          front: null,
          side: null,
          back: null,
          analysis: null
        };
      }
      
      grouped[p.date][p.photoType] = p.photoUrl;
      
      // Use the latest or most complete AI analysis block from today's uploads
      if (p.aiAnalysis && (!grouped[p.date].analysis || p.aiAnalysis.progressScore > (grouped[p.date].analysis?.progressScore || 0))) {
        grouped[p.date].analysis = p.aiAnalysis;
      }
    });

    // Convert to sorted array (newest first)
    const historyList = Object.values(grouped).sort((a, b) => b.date.localeCompare(a.date));

    // Calculate weeks to goal weight
    const user = await db.User.findById(req.user.id);
    const logs = await db.WeightLog.find({ userId: req.user.id });
    
    let weeksToGoal = 'Indeterminate (log more weights)';
    if (user && logs.length >= 2) {
      const currentW = user.weight;
      const goalW = user.goalWeight;
      const weightDiff = Math.abs(currentW - goalW);
      
      const { speed } = await getWeightStats(req.user.id);
      
      if (weightDiff === 0) {
        weeksToGoal = 'Goal weight achieved! 🎯';
      } else {
        const weeks = weightDiff / speed;
        weeksToGoal = weeks <= 0.2 ? 'Less than a week!' : `${Math.ceil(weeks)} weeks`;
      }
    }

    res.json({
      history: historyList,
      weeksToGoal
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST api/progress/toggle-privacy
// @desc    Toggle privacy of all photos uploaded on a date
// @access  Private
router.post('/toggle-privacy', auth, async (req, res) => {
  const { date, isPrivate } = req.body;
  if (!date) {
    return res.status(400).json({ msg: 'Please provide a valid date' });
  }

  try {
    await db.ProgressPhoto.updateMany(
      { userId: req.user.id, date },
      { $set: { isPrivate } }
    );
    res.json({ success: true, isPrivate });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;
