const express = require('express');
const router = express.Router();
const db = require('../models/db');
const auth = require('../middleware/auth');

// Helper to check and update streaks and award badges
async function checkStreakAndBadges(userId, actionType, actionValue, userObj = null) {
  const user = userObj || await db.User.findById(userId);
  if (!user) return null;

  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  
  let streakUpdated = false;
  let newStreak = user.streakCount;
  let lastActive = user.lastActiveDate;

  // 1. Streak verification
  if (lastActive !== today) {
    if (lastActive === yesterday) {
      newStreak += 1;
    } else {
      newStreak = 1; // Streak reset/started new
    }
    lastActive = today;
    streakUpdated = true;
  }

  // 2. Badge Award Logic
  let newBadges = [...(user.badges || [])];
  
  // Badge: "First Step" - Created account or did any activity
  if (!newBadges.includes('First Step')) {
    newBadges.push('First Step');
  }

  // Activity-based badges
  // Fetch today's activity log to check targets
  const activity = await db.ActivityLog.findOne({ userId, date: today });
  
  if (activity) {
    // Badge: "Hydration Hero" - Met daily water target
    if (activity.waterIntake >= user.targetWater && !newBadges.includes('Hydration Hero')) {
      newBadges.push('Hydration Hero');
    }
    // Badge: "Walking Legend" - Met daily step target
    if (activity.steps >= user.targetSteps && !newBadges.includes('Walking Legend')) {
      newBadges.push('Walking Legend');
    }
  }

  // Streak-based badges
  if (newStreak >= 3 && !newBadges.includes('Consistent Committer')) {
    newBadges.push('Consistent Committer');
  }
  if (newStreak >= 7 && !newBadges.includes('Streak Master')) {
    newBadges.push('Streak Master');
  }

  // Weight-based badges
  const weightLogs = await db.WeightLog.find({ userId });
  if (weightLogs.length >= 3 && !newBadges.includes('Weight Warrior')) {
    newBadges.push('Weight Warrior');
  }

  const updates = {};
  if (streakUpdated) {
    updates.streakCount = newStreak;
    updates.lastActiveDate = lastActive;
  }
  // Check if badges changed
  if (newBadges.length !== (user.badges || []).length) {
    updates.badges = newBadges;
  }

  if (Object.keys(updates).length > 0) {
    return await db.User.findByIdAndUpdate(userId, { $set: updates }, { new: true });
  }

  return user;
}

// @route   GET api/tracker/dashboard
// @desc    Get dashboard metrics, logs, streaks, and badges
// @access  Private
router.get('/dashboard', auth, async (req, res) => {
  const today = new Date().toISOString().split('T')[0];

  try {
    // 1. Get/Update user streak and badges
    const user = await checkStreakAndBadges(req.user.id, 'dashboard', null);

    // 2. Get today's activity log or create one if not exists
    let activity = await db.ActivityLog.findOne({ userId: req.user.id, date: today });
    if (!activity) {
      activity = await db.ActivityLog.create({
        userId: req.user.id,
        date: today,
        waterIntake: 0,
        steps: 0,
        caloriesConsumed: 0,
        caloriesBurned: 0
      });
    }

    // 3. Get weight logs (last 7 logs for chart)
    const allWeightLogs = await db.WeightLog.find({ userId: req.user.id });
    const weightLogs = allWeightLogs.slice(-7); // take last 7

    res.json({
      user: {
        streakCount: user.streakCount,
        badges: user.badges,
        weight: user.weight,
        goalWeight: user.goalWeight,
        height: user.height,
        age: user.age,
        targetCalories: user.targetCalories,
        targetWater: user.targetWater,
        targetSteps: user.targetSteps
      },
      activity,
      weightLogs
    });

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST api/tracker/water
// @desc    Log water intake (ml)
// @access  Private
router.post('/water', auth, async (req, res) => {
  const { amount } = req.body; // e.g. 250, 500, or negative to reset
  if (!amount) {
    return res.status(400).json({ msg: 'Please enter a valid amount' });
  }

  const today = new Date().toISOString().split('T')[0];

  try {
    let activity = await db.ActivityLog.findOne({ userId: req.user.id, date: today });
    if (!activity) {
      activity = await db.ActivityLog.create({
        userId: req.user.id,
        date: today,
        waterIntake: Math.max(0, amount)
      });
    } else {
      activity = await db.ActivityLog.findOneAndUpdate(
        { userId: req.user.id, date: today },
        { $inc: { waterIntake: amount } },
        { new: true }
      );
      // Prevent negative water intake
      if (activity.waterIntake < 0) {
        activity = await db.ActivityLog.findOneAndUpdate(
          { userId: req.user.id, date: today },
          { $set: { waterIntake: 0 } },
          { new: true }
        );
      }
    }

    // Check badges
    const updatedUser = await checkStreakAndBadges(req.user.id, 'water', amount);

    res.json({ activity, user: updatedUser });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST api/tracker/steps
// @desc    Log daily steps (direct set or increment)
// @access  Private
router.post('/steps', auth, async (req, res) => {
  const { steps } = req.body;
  if (steps === undefined || steps < 0) {
    return res.status(400).json({ msg: 'Please enter a valid step count' });
  }

  const today = new Date().toISOString().split('T')[0];

  try {
    let activity = await db.ActivityLog.findOne({ userId: req.user.id, date: today });
    if (!activity) {
      activity = await db.ActivityLog.create({
        userId: req.user.id,
        date: today,
        steps
      });
    } else {
      activity = await db.ActivityLog.findOneAndUpdate(
        { userId: req.user.id, date: today },
        { $set: { steps } },
        { new: true }
      );
    }

    // Check badges
    const updatedUser = await checkStreakAndBadges(req.user.id, 'steps', steps);

    res.json({ activity, user: updatedUser });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST api/tracker/weight
// @desc    Log weight
// @access  Private
router.post('/weight', auth, async (req, res) => {
  const { weight } = req.body;
  if (!weight || weight <= 0) {
    return res.status(400).json({ msg: 'Please enter a valid weight' });
  }

  const today = new Date().toISOString().split('T')[0];

  try {
    // 1. Update user profile weight
    let user = await db.User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: 'User not found' });

    user = await db.User.findByIdAndUpdate(
      req.user.id,
      { $set: { weight } },
      { new: true }
    );

    // 2. Create weight log
    let weightLog = await db.WeightLog.create({
      userId: req.user.id,
      weight,
      date: today
    });

    // 3. Update streak and badges
    const updatedUser = await checkStreakAndBadges(req.user.id, 'weight', weight, user);

    // 4. Retrieve last 7 weight logs
    const allLogs = await db.WeightLog.find({ userId: req.user.id });
    const weightLogs = allLogs.slice(-7);

    res.json({
      weightLogs,
      user: updatedUser
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST api/tracker/calories
// @desc    Log calories consumed
// @access  Private
router.post('/calories', auth, async (req, res) => {
  const { amount } = req.body;
  if (!amount || amount <= 0) {
    return res.status(400).json({ msg: 'Please enter a valid calorie amount' });
  }

  const today = new Date().toISOString().split('T')[0];

  try {
    let activity = await db.ActivityLog.findOne({ userId: req.user.id, date: today });
    if (!activity) {
      activity = await db.ActivityLog.create({
        userId: req.user.id,
        date: today,
        caloriesConsumed: amount
      });
    } else {
      activity = await db.ActivityLog.findOneAndUpdate(
        { userId: req.user.id, date: today },
        { $inc: { caloriesConsumed: amount } },
        { new: true }
      );
    }

    res.json({ activity });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;
