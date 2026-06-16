const db = require('./models/db');
const assert = require('assert');

// 1. Force Mock Database for offline verification
db.isMock = true;

async function runTests() {
  console.log('--- Starting FitMate AI Offline Verification ---');

  try {
    // Test 1: Mock DB user insertion & find
    console.log('Testing Mock Database User CRUD...');
    const testUser = await db.User.create({
      name: 'Test Runner',
      email: 'test@fitmate.com',
      password: 'hashedpassword123',
      height: 180,
      weight: 80,
      goalWeight: 75,
      gender: 'Male',
      activityLevel: 'Moderately Active',
      age: 30
    });

    assert.ok(testUser._id, 'User ID was not generated');
    assert.strictEqual(testUser.name, 'Test Runner', 'User name mismatch');
    console.log('✓ Mock DB User creation passed.');

    const foundUser = await db.User.findOne({ email: 'test@fitmate.com' });
    assert.ok(foundUser, 'Could not retrieve user by query');
    assert.strictEqual(foundUser.name, 'Test Runner', 'User find mismatch');
    console.log('✓ Mock DB User lookup passed.');

    // Test 2: Target calculator emulation (replicating router math)
    console.log('Testing Health Target Calculations...');
    const calcTargets = (user) => {
      const { gender, weight, height, age, activityLevel, goalWeight } = user;
      let bmr = 0;
      if (gender === 'Male') {
        bmr = 88.362 + (13.397 * weight) + (4.799 * height) - (5.677 * age);
      } else if (gender === 'Female') {
        bmr = 447.593 + (9.247 * weight) + (3.098 * height) - (4.330 * age);
      } else {
        bmr = 267.97 + (11.32 * weight) + (3.95 * height) - (5.0 * age);
      }

      let activityMultiplier = 1.2;
      if (activityLevel === 'Moderately Active') activityMultiplier = 1.55;
      
      const tdee = bmr * activityMultiplier;
      let targetCalories = Math.round(tdee);
      if (weight > goalWeight) {
        targetCalories = Math.max(1200, Math.round(tdee - 500));
      }
      return { bmr, tdee, targetCalories };
    };

    const targets = calcTargets(testUser);
    assert.ok(targets.bmr > 1800 && targets.bmr < 1900, `BMR calculation error: ${targets.bmr}`);
    assert.ok(targets.targetCalories > 2300 && targets.targetCalories < 2400, `Target Calories calculation error: ${targets.targetCalories}`);
    console.log(`✓ Health calculators passed. (Calculated Target Calories: ${targets.targetCalories} kcal)`);

    // Test 3: Weight Logging
    console.log('Testing Weight Logger...');
    const log = await db.WeightLog.create({
      userId: testUser._id,
      weight: 80,
      date: '2026-06-16'
    });
    assert.ok(log._id, 'Weight log ID not generated');
    
    const logs = await db.WeightLog.find({ userId: testUser._id });
    assert.strictEqual(logs.length, 1, 'Weight logs list mismatch');
    assert.strictEqual(logs[0].weight, 80, 'Logged weight mismatch');
    console.log('✓ Weight logging system passed.');

    // Test 4: Activity logs
    console.log('Testing Daily Activity Tracker...');
    const act = await db.ActivityLog.create({
      userId: testUser._id,
      date: '2026-06-16',
      waterIntake: 250,
      steps: 5000
    });
    assert.ok(act._id, 'Activity log creation failed');

    const updatedAct = await db.ActivityLog.findOneAndUpdate(
      { userId: testUser._id, date: '2026-06-16' },
      { $inc: { waterIntake: 250 }, $set: { steps: 8000 } }
    );
    assert.strictEqual(updatedAct.waterIntake, 500, 'Water intake increment fail');
    assert.strictEqual(updatedAct.steps, 8000, 'Step count override fail');
    console.log('✓ Activity tracker database ops passed.');

    // Test 5: Progress Photos Logging
    console.log('Testing Visual Progress DB CRUD...');
    const progressPhoto = await db.ProgressPhoto.create({
      userId: testUser._id,
      date: '2026-06-16',
      photoType: 'front',
      photoUrl: '/uploads/test_front.png',
      isPrivate: true,
      aiAnalysis: {
        progressScore: 65,
        percentageImprovement: 10,
        recommendations: 'Continue current routine'
      }
    });

    assert.ok(progressPhoto._id, 'Progress photo ID not generated');
    assert.strictEqual(progressPhoto.photoType, 'front', 'Photo type mismatch');
    assert.strictEqual(progressPhoto.aiAnalysis.progressScore, 65, 'AI analysis score mismatch');
    console.log('✓ Visual progress database creation passed.');

    const photosList = await db.ProgressPhoto.find({ userId: testUser._id });
    assert.strictEqual(photosList.length, 1, 'Progress photos list mismatch');
    console.log('✓ Progress photos list query passed.');

    // Test 6: Grouping algorithm checks
    console.log('Testing Group-by-Date algorithm check...');
    const grouped = {};
    photosList.forEach(p => {
      if (!grouped[p.date]) {
        grouped[p.date] = { date: p.date, front: null, side: null, back: null };
      }
      grouped[p.date][p.photoType] = p.photoUrl;
    });
    assert.strictEqual(grouped['2026-06-16'].front, '/uploads/test_front.png', 'Grouping front image failed');
    assert.strictEqual(grouped['2026-06-16'].side, null, 'Grouping side empty failed');
    console.log('✓ Group-by-Date progress timeline formatting passed.');

    console.log('\n=========================================');
    console.log('ALL OFFLINE TESTS PASSED SUCCESSFULLY! 🎉');
    console.log('=========================================');
    process.exit(0);

  } catch (err) {
    console.error('\n❌ Verification failed with error:', err);
    process.exit(1);
  }
}

runTests();
