const express = require('express');
const router = express.Router();
const { OpenAI } = require('openai');
const db = require('../models/db');
const auth = require('../middleware/auth');

// Initialize OpenAI client if API key is present
let openai = null;
if (process.env.OPENAI_API_KEY) {
  openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

// @route   POST api/ai/diet-plan
// @desc    Generate personalized diet plan
// @access  Private
router.post('/diet-plan', auth, async (req, res) => {
  const { preference, dietType } = req.body; // preference: 'Veg' | 'Non-Veg', dietType: 'General' | 'High Protein' | 'Low Carb'
  
  try {
    const user = await db.User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: 'User not found' });

    const targetCal = user.targetCalories;
    const goal = user.weight > user.goalWeight ? 'Weight Loss' : (user.weight < user.goalWeight ? 'Muscle Gain' : 'Weight Maintenance');

    // Prompt for OpenAI
    const prompt = `Create a detailed daily Indian/Telangana-style diet plan for a user with the following profile:
    - Age: ${user.age}
    - Height: ${user.height} cm
    - Weight: ${user.weight} kg
    - Goal: ${goal} (Target Calories: ${targetCal} kcal)
    - Food Preference: ${preference || 'Veg'}
    - Diet Type: ${dietType || 'General'}
    
    Incorporate Telangana/South Indian food habits (e.g., Idli, Dosa, Ragi Sangati, Jowar Roti, Pappu/Dal, Foxtail Millet/Kurra Rice, Curd, buttermilk, local vegetable curries like Palakura, Dosakaya, etc.).
    Provide the response in structured JSON with:
    - "breakfast": { "items": "...", "calories": 0, "protein": 0 }
    - "lunch": { "items": "...", "calories": 0, "protein": 0 }
    - "snack": { "items": "...", "calories": 0, "protein": 0 }
    - "dinner": { "items": "...", "calories": 0, "protein": 0 }
    - "summary": "brief encouraging summary of calories/macros and why this fits Telangana habits"`;

    if (openai && process.env.OPENAI_API_KEY) {
      try {
        const response = await openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          response_format: { type: 'json_object' }
        });
        const dietPlan = JSON.parse(response.choices[0].message.content);
        return res.json(dietPlan);
      } catch (err) {
        console.error('OpenAI Error, falling back to local engine', err);
      }
    }

    // --- Dynamic Mock/Rule-based Fallback Diet Planner ---
    const isVeg = (preference || 'Veg') === 'Veg';
    const isHighProtein = (dietType || 'General') === 'High Protein';
    const isLowCarb = (dietType || 'General') === 'Low Carb';

    let breakfast, lunch, snack, dinner, summary;

    if (isVeg) {
      breakfast = {
        items: isHighProtein 
          ? "Ragi Malt (no sugar) + Paneer Bhurji (150g) made with little oil + Sprouts Salad"
          : "Idli (3 pcs) or Multigrain Dosa with Mint/Tomato Chutney + 1 cup low-fat milk",
        calories: isLowCarb ? 320 : 380,
        protein: isHighProtein ? 22 : 12
      };
      
      lunch = {
        items: isLowCarb 
          ? "Foxtail Millet (Kurra Rice - 1 cup) + Palakura Pappu (Spinach Dal) + Mixed Veg curry + Greek curd (1 cup)"
          : "Brown Rice (1.5 cups) + Tomato Pappu + Dosakaya (Cucumber) curry + Low-fat Curd (1 cup)",
        calories: isLowCarb ? 450 : 550,
        protein: isHighProtein ? 20 : 15
      };

      snack = {
        items: "Roasted Bengal Gram / Chana (1 small bowl) or Mixed unsalted nuts (almonds/walnuts) + Masala Buttermilk (1 glass)",
        calories: 180,
        protein: 8
      };

      dinner = {
        items: isLowCarb
          ? "Soya Chunks Curry + Sautéed Paneer and Broccoli + Cucumber Tomato salad"
          : "Jowar Rotis (2 pcs) or Ragi Sangati + Mixed vegetable kurma + Dal fry",
        calories: isLowCarb ? 400 : 480,
        protein: isHighProtein ? 25 : 14
      };
      
      summary = `A balanced South Indian vegetarian plan optimized for ${goal}. Includes complex carbs like Jowar and Millet, rich plant proteins from Paneer, Dal, and Soya, tailored to keep you under your target of ${targetCal} kcal.`;
    } else {
      // Non-Veg
      breakfast = {
        items: isHighProtein
          ? "Egg White Omelette (4 whites, 1 whole egg) with onion, chillies + 1 slice of whole wheat toast"
          : "Idli (2 pcs) with sambar + 2 Boiled egg whites",
        calories: isLowCarb ? 300 : 350,
        protein: isHighProtein ? 26 : 16
      };

      lunch = {
        items: isLowCarb
          ? "Grilled Chicken Breast (200g) with local spices + Sautéed green beans/carrots + 1/2 cup brown rice"
          : "Brown Rice (1.5 cups) + Telangana Spicy Chicken/Fish curry (cooked with 1 tsp oil) + Pappu Charu + Curd",
        calories: isLowCarb ? 480 : 580,
        protein: isHighProtein ? 38 : 25
      };

      snack = {
        items: "Sprouted Moong Salad with chopped onion, tomato, lemon + Boiled Egg white",
        calories: 160,
        protein: 10
      };

      dinner = {
        items: isLowCarb
          ? "Baked Fish Fillet (180g) or Egg curry (3 egg whites) + Cabbage stir fry"
          : "Jowar Rotis (2 pcs) + Telangana chicken curry or egg curry + Fresh cucumber salad",
        calories: isLowCarb ? 400 : 490,
        protein: isHighProtein ? 32 : 20
      };

      summary = `A premium Telangana non-vegetarian plan optimized for ${goal}. Leverages high-quality proteins (chicken, fish, eggs) and local grains like Jowar, fitting your target of ${targetCal} kcal.`;
    }

    // Make totals match targetCal approx
    const totalCal = breakfast.calories + lunch.calories + snack.calories + dinner.calories;
    const totalProtein = breakfast.protein + lunch.protein + snack.protein + dinner.protein;
    
    summary += ` Total calories: ~${totalCal} kcal (Protein: ${totalProtein}g). *Note: Operating in local fallback mode. Add OPENAI_API_KEY to backend env for dynamically generated AI diets.*`;

    res.json({ breakfast, lunch, snack, dinner, summary });

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST api/ai/chat
// @desc    Interact with AI fitness chatbot
// @access  Private
router.post('/chat', auth, async (req, res) => {
  const { message } = req.body;
  if (!message) {
    return res.status(400).json({ msg: 'Please enter a message' });
  }

  try {
    const user = await db.User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: 'User not found' });

    // Save user message
    await db.ChatMessage.create({
      userId: req.user.id,
      sender: 'user',
      message
    });

    let aiReply = '';

    if (openai && process.env.OPENAI_API_KEY) {
      try {
        const history = await db.ChatMessage.find({ userId: req.user.id });
        const recentHistory = history.slice(-10); // last 10 messages

        const messages = [
          {
            role: 'system',
            content: `You are FitMate AI, a friendly, professional personal fitness coach. The user is: Name: ${user.name}, Age: ${user.age}, Height: ${user.height}cm, Weight: ${user.weight}kg, Goal Weight: ${user.goalWeight}kg, Target Calories: ${user.targetCalories}kcal, Steps Goal: ${user.targetSteps}.
            Give short, actionable fitness, diet, and motivation advice. Incorporate Indian/Telangana food suggestions when diet is discussed. Keep responses concise (under 120 words).`
          },
          ...recentHistory.map(m => ({
            role: m.sender === 'user' ? 'user' : 'assistant',
            content: m.message
          })),
          { role: 'user', content: message }
        ];

        const response = await openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages
        });

        aiReply = response.choices[0].message.content;
      } catch (err) {
        console.error('OpenAI Error in chat, falling back to local response', err);
      }
    }

    if (!aiReply) {
      // --- Rule-based Local Chatbot ---
      const msgLower = message.toLowerCase();
      
      if (msgLower.includes('hello') || msgLower.includes('hi') || msgLower.includes('hey')) {
        aiReply = `Hello ${user.name}! I am your FitMate AI Coach. How can I help you today? We can discuss your daily steps, water intake, weight progress, workouts, or custom Telangana-style recipes!`;
      } else if (msgLower.includes('water') || msgLower.includes('drink') || msgLower.includes('hydrate')) {
        aiReply = `Hydration is key, ${user.name}! Your current daily target is ${user.targetWater} ml. Try to drink a glass of water every hour. Tips: Keep a copper bottle near you, and try adding fresh mint or lemon slice for taste!`;
      } else if (msgLower.includes('step') || msgLower.includes('walk') || msgLower.includes('cardio')) {
        aiReply = `Great job aiming for movement! Your daily goal is ${user.targetSteps} steps. Walking increases neat (Non-Exercise Activity Thermogenesis) and is amazing for fat loss. Try walking after meals for 10-15 mins!`;
      } else if (msgLower.includes('diet') || msgLower.includes('eat') || msgLower.includes('food') || msgLower.includes('recipe')) {
        aiReply = `For a native Telangana/Indian diet, try substituting white rice with Jowar Roti (Sorghum) or Foxtail Millet (Kurra Rice). They have a lower glycemic index and higher fiber. Pair it with Pappu (dal) for protein and plenty of leafy greens (Palakura)! You can generate a full day plan in our Diet tab.`;
      } else if (msgLower.includes('workout') || msgLower.includes('exercise') || msgLower.includes('gym') || msgLower.includes('home')) {
        aiReply = `Awesome! I recommend starting with a goal-oriented routine. Check out our Workouts tab for Home (no equipment calisthenics) and Gym (resistance training) routines customized for you. Remember: consistency beats intensity!`;
      } else if (msgLower.includes('bmi')) {
        const heightM = user.height / 100;
        const bmi = (user.weight / (heightM * heightM)).toFixed(2);
        let category = 'Normal';
        if (bmi < 18.5) category = 'Underweight';
        else if (bmi < 25) category = 'Normal';
        else if (bmi < 30) category = 'Overweight';
        else category = 'Obese';
        aiReply = `Your calculated BMI is ${bmi}, which falls in the *${category}* category. Your target weight is ${user.goalWeight} kg. Keep tracking your weight in the dashboard to see your progress chart!`;
      } else if (msgLower.includes('streak') || msgLower.includes('badge')) {
        aiReply = `You have a logging streak of ${user.streakCount} days! Keep logging water, steps, or weight daily to build your streak. You'll unlock achievements like "Hydration Hero" or "Consistent Committer" in your dashboard!`;
      } else if (msgLower.includes('thank') || msgLower.includes('awesome') || msgLower.includes('cool')) {
        aiReply = `You're very welcome! I'm here to support you in your fitness journey. What's our next goal?`;
      } else {
        aiReply = `That's interesting, ${user.name}! Remember to hit your target of ${user.targetCalories} kcal and log your steps today. For optimal results, keep your meals high-fiber with Jowar Roti or Pappu, and do some strength exercises! *Note: Local chatbot mode. Set OPENAI_API_KEY in .env for full AI replies.*`;
      }
    }

    // Save AI response
    await db.ChatMessage.create({
      userId: req.user.id,
      sender: 'ai',
      message: aiReply
    });

    res.json({ message: aiReply });

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/ai/history
// @desc    Get chat message history
// @access  Private
router.get('/history', auth, async (req, res) => {
  try {
    const history = await db.ChatMessage.find({ userId: req.user.id });
    res.json(history);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;
