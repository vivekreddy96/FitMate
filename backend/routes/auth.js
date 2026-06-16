const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../models/db');
const auth = require('../middleware/auth');

// Helper to calculate target metrics
function calculateTargets(user) {
  const { gender, weight, height, age, activityLevel, goalWeight } = user;

  // 1. Calculate BMR (Harris-Benedict Equation)
  let bmr = 0;
  if (gender === 'Male') {
    bmr = 88.362 + (13.397 * weight) + (4.799 * height) - (5.677 * age);
  } else if (gender === 'Female') {
    bmr = 447.593 + (9.247 * weight) + (3.098 * height) - (4.330 * age);
  } else {
    // Average
    bmr = 267.97 + (11.32 * weight) + (3.95 * height) - (5.0 * age);
  }

  // 2. Calculate TDEE (Total Daily Energy Expenditure) based on activity level
  let activityMultiplier = 1.2;
  let stepGoal = 6000;
  
  if (activityLevel === 'Sedentary') {
    activityMultiplier = 1.2;
    stepGoal = 6000;
  } else if (activityLevel === 'Lightly Active') {
    activityMultiplier = 1.375;
    stepGoal = 8000;
  } else if (activityLevel === 'Moderately Active') {
    activityMultiplier = 1.55;
    stepGoal = 10000;
  } else if (activityLevel === 'Very Active') {
    activityMultiplier = 1.725;
    stepGoal = 12000;
  }

  const tdee = bmr * activityMultiplier;

  // 3. Adjust Target Calories based on Goal Weight
  let targetCalories = Math.round(tdee);
  if (weight > goalWeight) {
    targetCalories = Math.max(1200, Math.round(tdee - 500)); // Calorie deficit
  } else if (weight < goalWeight) {
    targetCalories = Math.round(tdee + 500); // Calorie surplus
  }

  // 4. Calculate Target Water (35ml per kg bodyweight + activity overhead)
  let waterMultiplier = activityLevel === 'Very Active' ? 1000 : activityLevel === 'Moderately Active' ? 500 : 0;
  let targetWater = Math.round((weight * 35) + waterMultiplier);
  // Cap water between 2000ml and 5000ml for health safety
  targetWater = Math.max(2000, Math.min(5000, targetWater));

  return {
    targetCalories,
    targetWater,
    targetSteps: stepGoal
  };
}

// @route   POST api/auth/register
// @desc    Register user
// @access  Public
router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ msg: 'Please enter all fields' });
  }

  try {
    // Check for existing user
    let user = await db.User.findOne({ email });
    if (user) {
      return res.status(400).json({ msg: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const newUser = await db.User.create({
      name,
      email,
      password: hashedPassword
    });

    // Generate JWT
    const payload = { id: newUser._id || newUser.id };
    const JWT_SECRET = process.env.JWT_SECRET || 'fitmate_secret_key_123';
    
    jwt.sign(payload, JWT_SECRET, { expiresIn: 360000 }, (err, token) => {
      if (err) throw err;
      res.json({
        token,
        user: {
          id: newUser._id || newUser.id,
          name: newUser.name,
          email: newUser.email,
          age: newUser.age,
          height: newUser.height,
          weight: newUser.weight,
          goalWeight: newUser.goalWeight,
          gender: newUser.gender,
          activityLevel: newUser.activityLevel,
          targetCalories: newUser.targetCalories,
          targetWater: newUser.targetWater,
          targetSteps: newUser.targetSteps,
          streakCount: newUser.streakCount,
          badges: newUser.badges
        }
      });
    });

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST api/auth/login
// @desc    Authenticate user & get token
// @access  Public
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ msg: 'Please enter all fields' });
  }

  try {
    // Check for user
    let user = await db.User.findOne({ email });
    if (!user) {
      return res.status(400).json({ msg: 'Invalid credentials' });
    }

    // Validate password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ msg: 'Invalid credentials' });
    }

    // Generate JWT
    const payload = { id: user._id || user.id };
    const JWT_SECRET = process.env.JWT_SECRET || 'fitmate_secret_key_123';

    jwt.sign(payload, JWT_SECRET, { expiresIn: 360000 }, (err, token) => {
      if (err) throw err;
      res.json({
        token,
        user: {
          id: user._id || user.id,
          name: user.name,
          email: user.email,
          age: user.age,
          height: user.height,
          weight: user.weight,
          goalWeight: user.goalWeight,
          gender: user.gender,
          activityLevel: user.activityLevel,
          targetCalories: user.targetCalories,
          targetWater: user.targetWater,
          targetSteps: user.targetSteps,
          streakCount: user.streakCount,
          badges: user.badges
        }
      });
    });

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/auth/user
// @desc    Get user data
// @access  Private
router.get('/user', auth, async (req, res) => {
  try {
    const user = await db.User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: 'User not found' });
    
    // Don't return password
    const userObj = { ...user };
    delete userObj.password;
    res.json(userObj);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   PUT api/auth/profile
// @desc    Update user profile & recalculate targets
// @access  Private
router.put('/profile', auth, async (req, res) => {
  const { age, height, weight, goalWeight, gender, activityLevel } = req.body;

  try {
    const user = await db.User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: 'User not found' });

    // Prepare draft updates
    const draftUser = {
      age: Number(age) || user.age,
      height: Number(height) || user.height,
      weight: Number(weight) || user.weight,
      goalWeight: Number(goalWeight) || user.goalWeight,
      gender: gender || user.gender,
      activityLevel: activityLevel || user.activityLevel
    };

    // Calculate target metrics based on new profile values
    const targets = calculateTargets(draftUser);

    const updateData = {
      ...draftUser,
      ...targets
    };

    const updatedUser = await db.User.findByIdAndUpdate(
      req.user.id,
      { $set: updateData },
      { new: true }
    );

    // Auto-create weight log if weight changed
    if (Number(weight) && Number(weight) !== user.weight) {
      const today = new Date().toISOString().split('T')[0];
      // Check if log for today already exists
      const existingLogs = await db.WeightLog.find({ userId: req.user.id });
      const todayLog = existingLogs.find(l => l.date === today);
      if (!todayLog) {
        await db.WeightLog.create({
          userId: req.user.id,
          weight: Number(weight),
          date: today
        });
      }
    }

    res.json(updatedUser);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;
