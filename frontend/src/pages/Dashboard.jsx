import React, { useContext, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext, API_URL, API_BASE_URL } from '../context/AuthContext';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Flame, Trophy, CheckCircle, Scale, Award, Droplet, Footprints, Settings, Sparkles, Plus, RefreshCw, Camera, ChevronRight } from 'lucide-react';

const MOTIVATION_QUOTES = [
  "Your body can stand almost anything. It's your mind that you have to convince.",
  "Consistency is what transforms average into excellence.",
  "The only bad workout is the one that didn't happen.",
  "Your health is an investment, not an expense.",
  "Small daily improvements over time lead to stunning results.",
  "Believe you can and you're halfway there.",
  "It's not about being the best. It's about being better than you were yesterday."
];

const BADGE_INFO = {
  'First Step': { name: 'First Step', desc: 'Started your fitness journey', icon: Sparkles, color: 'text-blue-500 bg-blue-500/10 border-blue-500/20' },
  'Hydration Hero': { name: 'Hydration Hero', desc: 'Met daily water target', icon: Droplet, color: 'text-cyan-500 bg-cyan-500/10 border-cyan-500/20' },
  'Walking Legend': { name: 'Walking Legend', desc: 'Met daily step target', icon: Footprints, color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' },
  'Consistent Committer': { name: 'Consistent Committer', desc: 'Maintained a 3-day active streak', icon: Flame, color: 'text-amber-500 bg-amber-500/10 border-amber-500/20' },
  'Streak Master': { name: 'Streak Master', desc: 'Maintained a 7-day active streak', icon: Award, color: 'text-orange-500 bg-orange-500/10 border-orange-500/20' },
  'Weight Warrior': { name: 'Weight Warrior', desc: 'Logged weight at least 3 times', icon: Scale, color: 'text-purple-500 bg-purple-500/10 border-purple-500/20' }
};

export default function Dashboard() {
  const { user, getHeaders, updateUserData } = useContext(AuthContext);
  
  // Dashboard states
  const [activity, setActivity] = useState(null);
  const [weightLogs, setWeightLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quote, setQuote] = useState('');
  const [progressHistory, setProgressHistory] = useState([]);
  const [weeksToGoal, setWeeksToGoal] = useState('Indeterminate (log weight)');
  
  // Modals / Input states
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [weightInput, setWeightInput] = useState('');
  const [stepInput, setStepInput] = useState('');
  const [calorieInput, setCalorieInput] = useState('');
  
  // Profile settings state
  const [profileForm, setProfileForm] = useState({
    age: user?.age || 25,
    height: user?.height || 170,
    weight: user?.weight || 70,
    goalWeight: user?.goalWeight || 65,
    gender: user?.gender || 'Other',
    activityLevel: user?.activityLevel || 'Moderately Active'
  });

  const fetchDashboardData = async () => {
    try {
      const res = await fetch(`${API_URL}/tracker/dashboard`, {
        headers: getHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setActivity(data.activity);
        setWeightLogs(data.weightLogs);
        if (data.user) {
          updateUserData({ ...user, ...data.user });
        }
      }
    } catch (err) {
      console.error('Error fetching dashboard data', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchProgressHistory = async () => {
    try {
      const res = await fetch(`${API_URL}/progress/history`, {
        headers: getHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setProgressHistory(data.history || []);
        setWeeksToGoal(data.weeksToGoal || 'Indeterminate');
      }
    } catch (err) {
      console.error('Error fetching progress history', err);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    fetchProgressHistory();
    // Set random quote
    const randIndex = Math.floor(Math.random() * MOTIVATION_QUOTES.length);
    setQuote(MOTIVATION_QUOTES[randIndex]);
  }, []);

  // Update local profile form state when user changes
  useEffect(() => {
    if (user) {
      setProfileForm({
        age: user.age,
        height: user.height,
        weight: user.weight,
        goalWeight: user.goalWeight,
        gender: user.gender,
        activityLevel: user.activityLevel
      });
    }
  }, [user]);

  // Log water handler
  const handleLogWater = async (amount) => {
    try {
      const res = await fetch(`${API_URL}/tracker/water`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ amount })
      });
      if (res.ok) {
        const data = await res.json();
        setActivity(data.activity);
        updateUserData(data.user);
      }
    } catch (err) {
      console.error('Error logging water', err);
    }
  };

  // Log steps handler
  const handleLogSteps = async (e) => {
    e.preventDefault();
    const steps = Number(stepInput);
    if (isNaN(steps) || steps < 0) return;

    try {
      const res = await fetch(`${API_URL}/tracker/steps`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ steps })
      });
      if (res.ok) {
        const data = await res.json();
        setActivity(data.activity);
        updateUserData(data.user);
        setStepInput('');
      }
    } catch (err) {
      console.error('Error logging steps', err);
    }
  };

  // Log weight handler
  const handleLogWeight = async (e) => {
    e.preventDefault();
    const weight = Number(weightInput);
    if (!weight || weight <= 0) return;

    try {
      const res = await fetch(`${API_URL}/tracker/weight`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ weight })
      });
      if (res.ok) {
        const data = await res.json();
        setWeightLogs(data.weightLogs);
        updateUserData(data.user);
        setWeightInput('');
      }
    } catch (err) {
      console.error('Error logging weight', err);
    }
  };

  // Log calories handler (simulate food logging directly in activity log)
  const handleLogCalories = async (e) => {
    e.preventDefault();
    const cal = Number(calorieInput);
    if (isNaN(cal) || cal <= 0) return;

    try {
      // We'll update caloriesConsumed by sending a PUT to a helper route or tracker endpoint. 
      // We can use a direct endpoint or simply create a custom express route, but wait, 
      // let's do a fetch call. In e:\vivek-projects\FitMate\backend\routes\tracker.js we don't have a direct /calories endpoint, 
      // but let's implement it inside the backend or check if we can update calories consumed.
      // Wait, let's create a POST /api/tracker/calories endpoint! 
      // Wait, I can easily write a quick update to backend/routes/tracker.js if needed, 
      // OR let's just make it call the tracker/water endpoint type or implement /calories. Let's inspect tracker.js. It does not have /calories yet.
      // Let's add /calories endpoint to backend/routes/tracker.js or add it right here as a POST to a standard endpoint. 
      // Let's see: we can edit tracker.js later, or we can just edit it now. Let's look at what we wrote in tracker.js. Yes, we had no /calories. 
      // Let's add it to tracker.js to support calories consumed logging! Let's do a replace_file_content or multi_replace_file_content.
      // Wait! Let's write the frontend logic assuming we have `/calories` endpoint, and then update the backend to support it. That's a great technique!
      
      const res = await fetch(`${API_URL}/tracker/calories`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ amount: cal })
      });
      if (res.ok) {
        const data = await res.json();
        setActivity(data.activity);
        setCalorieInput('');
      }
    } catch (err) {
      console.error('Error logging calories', err);
    }
  };

  // Profile update handler
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_URL}/auth/profile`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(profileForm)
      });
      if (res.ok) {
        const updatedUser = await res.json();
        updateUserData(updatedUser);
        setShowProfileModal(false);
        // Refresh dashboard data for new targets
        fetchDashboardData();
      }
    } catch (err) {
      console.error('Error updating profile', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gray-50 dark:bg-darkBg text-gray-900 dark:text-white">
        <div className="flex flex-col items-center space-y-4">
          <RefreshCw className="w-12 h-12 text-cyan-500 animate-spin" />
          <span className="text-lg font-semibold tracking-wider">Syncing your fitness data...</span>
        </div>
      </div>
    );
  }

  // Calculate local dashboard metrics
  const weight = user?.weight || 70;
  const height = user?.height || 170;
  const goalWeight = user?.goalWeight || 65;
  
  const heightM = height / 100;
  const bmi = (weight / (heightM * heightM)).toFixed(1);

  // BMI status
  let bmiCategory = 'Normal';
  let bmiColor = 'text-emerald-500';
  let bmiPercent = 50; // visual representation percentage
  if (bmi < 18.5) {
    bmiCategory = 'Underweight';
    bmiColor = 'text-amber-500';
    bmiPercent = 20;
  } else if (bmi < 25) {
    bmiCategory = 'Normal';
    bmiColor = 'text-emerald-500';
    bmiPercent = 45;
  } else if (bmi < 30) {
    bmiCategory = 'Overweight';
    bmiColor = 'text-orange-500';
    bmiPercent = 70;
  } else {
    bmiCategory = 'Obese';
    bmiColor = 'text-rose-500';
    bmiPercent = 90;
  }

  const waterLogged = activity?.waterIntake || 0;
  const waterTarget = user?.targetWater || 3000;
  const waterProgress = Math.min(100, Math.round((waterLogged / waterTarget) * 100));

  const stepsLogged = activity?.steps || 0;
  const stepsTarget = user?.targetSteps || 10000;
  const stepsProgress = Math.min(100, Math.round((stepsLogged / stepsTarget) * 100));

  const caloriesConsumed = activity?.caloriesConsumed || 0;
  const caloriesTarget = user?.targetCalories || 2000;
  const caloriesProgress = Math.min(100, Math.round((caloriesConsumed / caloriesTarget) * 100));

  // Overall Daily Completion Progress
  const dailyProgress = Math.round((waterProgress + stepsProgress) / 2);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-darkBg text-gray-900 dark:text-white transition-colors duration-300 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        
        {/* Top Header Row with Motivation Quote */}
        <div className="glass-panel-light dark:glass-panel p-6 rounded-3xl border border-gray-200/50 dark:border-gray-800/50 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl">
          <div className="space-y-1 text-center md:text-left">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome back, <span className="bg-gradient-to-r from-cyan-500 to-emerald-500 bg-clip-text text-transparent">{user?.name}</span>!
            </h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm italic">
              "{quote}"
            </p>
          </div>
          <button
            onClick={() => setShowProfileModal(true)}
            className="flex items-center space-x-2 px-5 py-2.5 bg-gray-100 dark:bg-gray-800/60 hover:bg-gray-200 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-2xl border border-gray-300/50 dark:border-gray-700/50 text-sm font-semibold transition-all hover:scale-[1.02]"
          >
            <Settings className="w-4 h-4" />
            <span>Customize Goals</span>
          </button>
        </div>

        {/* Dashboard Grid 1: Key Metrics Bar */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          <div className="glass-panel-light dark:glass-panel p-4 rounded-2xl border border-gray-200/50 dark:border-gray-800/50 shadow-md text-center">
            <span className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider block">Current Weight</span>
            <span className="text-2xl font-bold text-cyan-500">{weight} <span className="text-xs font-normal text-gray-500">kg</span></span>
          </div>
          <div className="glass-panel-light dark:glass-panel p-4 rounded-2xl border border-gray-200/50 dark:border-gray-800/50 shadow-md text-center">
            <span className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider block">Goal Weight</span>
            <span className="text-2xl font-bold text-emerald-500">{goalWeight} <span className="text-xs font-normal text-gray-500">kg</span></span>
          </div>
          <div className="glass-panel-light dark:glass-panel p-4 rounded-2xl border border-gray-200/50 dark:border-gray-800/50 shadow-md text-center">
            <span className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider block">BMI Status</span>
            <span className={`text-2xl font-bold ${bmiColor}`}>{bmi}</span>
            <span className="text-[10px] text-gray-400 block">{bmiCategory}</span>
          </div>
          <div className="glass-panel-light dark:glass-panel p-4 rounded-2xl border border-gray-200/50 dark:border-gray-800/50 shadow-md text-center">
            <span className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider block">Daily Calories</span>
            <span className="text-2xl font-bold text-orange-500">{caloriesTarget} <span className="text-xs font-normal text-gray-500">kcal</span></span>
          </div>
          <div className="glass-panel-light dark:glass-panel p-4 rounded-2xl border border-gray-200/50 dark:border-gray-800/50 shadow-md text-center">
            <span className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider block">Water Target</span>
            <span className="text-2xl font-bold text-cyan-400">{(waterTarget / 1000).toFixed(1)} <span className="text-xs font-normal text-gray-500">L</span></span>
          </div>
          <div className="glass-panel-light dark:glass-panel p-4 rounded-2xl border border-gray-200/50 dark:border-gray-800/50 shadow-md text-center">
            <span className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider block">Day Progress</span>
            <span className="text-2xl font-bold text-emerald-400">{dailyProgress}%</span>
            <div className="w-full bg-gray-200 dark:bg-gray-800 h-1.5 rounded-full mt-1.5 overflow-hidden">
              <div className="bg-gradient-to-r from-cyan-500 to-emerald-500 h-full rounded-full" style={{ width: `${dailyProgress}%` }}></div>
            </div>
          </div>
        </div>

        {/* Dashboard Grid 2: Interactive Tracker Widgets */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* LEFT AREA: WEIGHT PROGRESS (8 Columns on desktop) */}
          <div className="lg:col-span-7 space-y-8">
            {/* Weight Chart Panel */}
            <div className="glass-panel-light dark:glass-panel p-6 rounded-3xl border border-gray-200/50 dark:border-gray-800/50 shadow-xl space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold tracking-wide flex items-center space-x-2">
                  <Scale className="text-cyan-500 w-5 h-5" />
                  <span>Weight Logs Chart</span>
                </h3>
                <form onSubmit={handleLogWeight} className="flex items-center space-x-2">
                  <input
                    type="number"
                    step="0.1"
                    placeholder="Log kg"
                    required
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    className="w-24 px-3 py-1.5 text-sm rounded-xl border border-gray-300 dark:border-gray-800 bg-white/70 dark:bg-black/20 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                  <button
                    type="submit"
                    className="bg-cyan-500 hover:bg-cyan-600 text-white p-2 rounded-xl transition-all hover:scale-105"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </form>
              </div>

              {/* Chart container */}
              <div className="h-64 w-full">
                {weightLogs.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-gray-400 border border-dashed border-gray-200 dark:border-gray-800 rounded-2xl">
                    No logs available. Enter your weight to begin tracking progress!
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={weightLogs} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#222" opacity={0.1} />
                      <XAxis dataKey="date" stroke="#999" fontSize={11} tickLine={false} />
                      <YAxis domain={['dataMin - 3', 'dataMax + 3']} stroke="#999" fontSize={11} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'rgba(10, 15, 25, 0.95)',
                          borderRadius: '16px',
                          border: '1px solid rgba(255,255,255,0.1)',
                          color: '#fff'
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="weight"
                        stroke="url(#weightGradient)"
                        strokeWidth={3}
                        dot={{ r: 4, stroke: '#06b6d4', strokeWidth: 2, fill: '#fff' }}
                        activeDot={{ r: 6 }}
                      />
                      <defs>
                        <linearGradient id="weightGradient" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#06b6d4" />
                          <stop offset="100%" stopColor="#10b981" />
                        </linearGradient>
                      </defs>
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* BMI visual slider and Calorie Progress */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              
              {/* BMI widget card */}
              <div className="glass-panel-light dark:glass-panel p-6 rounded-3xl border border-gray-200/50 dark:border-gray-800/50 shadow-xl space-y-4">
                <h4 className="text-md font-bold tracking-wide flex items-center space-x-2">
                  <Scale className="text-purple-500 w-4 h-4" />
                  <span>BMI Analysis</span>
                </h4>
                
                <div className="text-center py-2">
                  <span className={`text-4xl font-extrabold ${bmiColor}`}>{bmi}</span>
                  <span className="block text-sm text-gray-500 dark:text-gray-400 mt-1">Status: <span className="font-semibold">{bmiCategory}</span></span>
                </div>

                {/* BMI Color Scale Slider */}
                <div className="space-y-1 relative">
                  <div className="h-2 rounded-full w-full bg-gradient-to-r from-amber-400 via-emerald-400 via-orange-400 to-rose-500"></div>
                  
                  {/* Pointer indicator */}
                  <div
                    className="absolute -top-1 w-3 h-3 bg-white border-2 border-black dark:border-white rounded-full shadow-md transition-all duration-500"
                    style={{ left: `${bmiPercent}%` }}
                  ></div>
                  
                  <div className="flex justify-between text-[10px] text-gray-400 pt-1">
                    <span>18.5</span>
                    <span>25.0</span>
                    <span>30.0</span>
                  </div>
                </div>
              </div>

              {/* Calorie Intake Widget Card */}
              <div className="glass-panel-light dark:glass-panel p-6 rounded-3xl border border-gray-200/50 dark:border-gray-800/50 shadow-xl space-y-4">
                <h4 className="text-md font-bold tracking-wide flex items-center space-x-2">
                  <Flame className="text-orange-500 w-4 h-4" />
                  <span>Calorie Counter</span>
                </h4>

                <div className="flex justify-between items-center">
                  <div>
                    <span className="text-2xl font-extrabold text-orange-500">{caloriesConsumed}</span>
                    <span className="text-gray-400 text-xs"> / {caloriesTarget} kcal</span>
                  </div>
                  <form onSubmit={handleLogCalories} className="flex items-center space-x-1">
                    <input
                      type="number"
                      placeholder="Add cal"
                      required
                      value={calorieInput}
                      onChange={(e) => setCalorieInput(e.target.value)}
                      className="w-18 px-2 py-1 text-xs rounded-lg border border-gray-300 dark:border-gray-800 bg-white/70 dark:bg-black/20 text-gray-900 dark:text-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="bg-orange-500 hover:bg-orange-600 text-white p-1 rounded-lg transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>

                <div className="w-full bg-gray-200 dark:bg-gray-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-orange-500 to-amber-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${caloriesProgress}%` }}
                  ></div>
                </div>
                <div className="flex justify-between text-[10px] text-gray-400">
                  <span>Consumed</span>
                  <span>{caloriesProgress}% of goal</span>
                </div>
              </div>

            </div>
          </div>

          {/* RIGHT AREA: WATER & STEP LOGGERS (5 Columns on desktop) */}
          <div className="lg:col-span-5 space-y-8">
            
            {/* Water Tracker Widget */}
            <div className="glass-panel-light dark:glass-panel p-6 rounded-3xl border border-gray-200/50 dark:border-gray-800/50 shadow-xl space-y-6">
              <h3 className="text-lg font-bold tracking-wide flex items-center space-x-2">
                <Droplet className="text-cyan-500 w-5 h-5 fill-cyan-500" />
                <span>Water Balance</span>
              </h3>

              <div className="flex items-center justify-between">
                {/* Visual Glass Cylinder fluid representation */}
                <div className="relative w-24 h-32 rounded-2xl border-2 border-cyan-500/30 dark:border-cyan-500/20 overflow-hidden bg-cyan-500/5 flex items-end shadow-inner">
                  {/* Floating Fluid simulation */}
                  <div
                    className="w-[200%] h-[200%] absolute left-[-50%] bg-gradient-to-t from-cyan-600/60 to-cyan-400/80 rounded-[40%] water-wave transition-all duration-700"
                    style={{
                      bottom: `calc(-100% + ${waterProgress}%)`,
                      animation: 'wave 8s infinite linear'
                    }}
                  ></div>
                  <div className="w-full text-center relative z-10 pb-4 font-bold text-lg drop-shadow-md">
                    {waterProgress}%
                  </div>
                </div>

                {/* Amount logged details and buttons */}
                <div className="space-y-4 flex-1 pl-6">
                  <div>
                    <span className="text-3xl font-extrabold text-cyan-400">{waterLogged}</span>
                    <span className="text-gray-400 text-sm"> / {waterTarget} ml</span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => handleLogWater(250)}
                      className="px-3 py-1.5 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-500 border border-cyan-500/20 rounded-xl text-xs font-semibold transition-all hover:scale-105"
                    >
                      +250ml
                    </button>
                    <button
                      onClick={() => handleLogWater(500)}
                      className="px-3 py-1.5 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-500 border border-cyan-500/20 rounded-xl text-xs font-semibold transition-all hover:scale-105"
                    >
                      +500ml
                    </button>
                    <button
                      onClick={() => handleLogWater(-waterLogged)}
                      className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/20 rounded-xl text-xs font-semibold transition-all hover:scale-105"
                    >
                      Reset
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Step Tracker Widget */}
            <div className="glass-panel-light dark:glass-panel p-6 rounded-3xl border border-gray-200/50 dark:border-gray-800/50 shadow-xl space-y-6">
              <h3 className="text-lg font-bold tracking-wide flex items-center space-x-2">
                <Footprints className="text-emerald-500 w-5 h-5" />
                <span>Daily Steps</span>
              </h3>

              <div className="flex items-center justify-between">
                {/* Visual Circular Ring Progress Dial */}
                <div className="relative w-28 h-28 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    {/* Background Circle */}
                    <circle cx="50" cy="50" r="40" stroke="rgba(16, 185, 129, 0.1)" strokeWidth="8" fill="transparent" />
                    {/* Active Progress Circle */}
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="url(#stepGradient)"
                      strokeWidth="8"
                      fill="transparent"
                      strokeDasharray="251.2"
                      strokeDashoffset={251.2 - (251.2 * stepsProgress) / 100}
                      strokeLinecap="round"
                      className="transition-all duration-700"
                    />
                    <defs>
                      <linearGradient id="stepGradient" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#10b981" />
                        <stop offset="100%" stopColor="#06b6d4" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute flex flex-col items-center">
                    <span className="text-md font-black">{stepsProgress}%</span>
                    <span className="text-[10px] text-gray-500 uppercase">of goal</span>
                  </div>
                </div>

                {/* Steps logs details and logger */}
                <div className="flex-1 pl-6 space-y-4">
                  <div>
                    <span className="text-3xl font-extrabold text-emerald-500">{stepsLogged.toLocaleString()}</span>
                    <span className="text-gray-400 text-sm"> / {stepsTarget.toLocaleString()}</span>
                  </div>

                  <form onSubmit={handleLogSteps} className="flex space-x-2">
                    <input
                      type="number"
                      placeholder="Today's steps"
                      required
                      value={stepInput}
                      onChange={(e) => setStepInput(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs rounded-xl border border-gray-300 dark:border-gray-800 bg-white/70 dark:bg-black/20 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <button
                      type="submit"
                      className="bg-emerald-500 hover:bg-emerald-600 text-white p-2 rounded-xl transition-all hover:scale-105"
                    >
                      <CheckCircle className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* AI Visual Progress Dashboard Section */}
        <div className="glass-panel-light dark:glass-panel p-6 rounded-3xl border border-gray-200/50 dark:border-gray-800/50 shadow-xl space-y-6">
          <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-800 pb-3">
            <h3 className="text-lg font-bold tracking-wide flex items-center space-x-2">
              <Camera className="text-cyan-500 w-5.5 h-5.5" />
              <span>AI Progress & Goal Estimation</span>
            </h3>
            <Link
              to="/progress"
              className="text-xs font-semibold text-cyan-500 hover:underline flex items-center space-x-1"
            >
              <span>Manage Progress Photos</span>
              <ChevronRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            
            {/* Before vs Current Comparison (Thumbnails) */}
            <div className="md:col-span-5 space-y-3">
              <span className="text-xs text-gray-500 font-bold block">Visual Transformation (Front View)</span>
              
              {progressHistory.length === 0 ? (
                <div className="h-32 flex flex-col items-center justify-center border border-dashed border-gray-200 dark:border-gray-850 rounded-2xl text-center text-gray-400 p-4 bg-gray-50 dark:bg-black/10">
                  <span className="text-xs">No photos uploaded yet.</span>
                  <Link to="/progress" className="text-xs text-cyan-500 hover:underline mt-1 font-bold">Upload Photos</Link>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {/* Before (Oldest) */}
                  <div className="space-y-1">
                    <span className="text-[10px] text-gray-400 block text-center">Before ({progressHistory[progressHistory.length - 1]?.date})</span>
                    <div className="aspect-[3/4] bg-gray-200 dark:bg-gray-900 rounded-xl overflow-hidden border border-gray-300 dark:border-gray-800 flex items-center justify-center">
                      {progressHistory[progressHistory.length - 1]?.front ? (
                        <img
                          src={`${API_BASE_URL}${progressHistory[progressHistory.length - 1].front}`}
                          alt="Before front"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-[9px] text-gray-500 italic">No front view</span>
                      )}
                    </div>
                  </div>

                  {/* Current (Newest) */}
                  <div className="space-y-1">
                    <span className="text-[10px] text-cyan-500 block text-center font-semibold">Current ({progressHistory[0]?.date})</span>
                    <div className="aspect-[3/4] bg-gray-200 dark:bg-gray-900 rounded-xl overflow-hidden border border-cyan-500/20 flex items-center justify-center">
                      {progressHistory[0]?.front ? (
                        <img
                          src={`${API_BASE_URL}${progressHistory[0].front}`}
                          alt="Current front"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-[9px] text-gray-500 italic">No front view</span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* AI Recommendations & Weeks to Goal */}
            <div className="md:col-span-7 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-white/40 dark:bg-black/10 border border-gray-200 dark:border-gray-800">
                  <span className="text-[10px] text-gray-500 block font-bold uppercase tracking-wider">Estimated Time to Goal</span>
                  <span className="text-md font-bold text-cyan-400 block mt-1">{weeksToGoal}</span>
                </div>
                
                <div className="p-4 rounded-xl bg-white/40 dark:bg-black/10 border border-gray-200 dark:border-gray-800">
                  <span className="text-[10px] text-gray-500 block font-bold uppercase tracking-wider">Visual Scan Score</span>
                  <span className="text-md font-bold text-emerald-400 block mt-1">
                    {progressHistory[0]?.analysis?.progressScore ? `${progressHistory[0].analysis.progressScore} / 100` : 'N/A'}
                  </span>
                </div>
              </div>

              {/* AI recommendation snippet */}
              <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
                <span className="text-[10px] text-emerald-500 font-bold block uppercase tracking-wider">Latest AI Coach Recommendation</span>
                <p className="text-xs leading-relaxed text-gray-700 dark:text-gray-300 mt-1 font-medium">
                  {progressHistory[0]?.analysis?.recommendations || 'Upload your first set of progress photos to receive personalized diet & calorie recommendations.'}
                </p>
              </div>
            </div>

          </div>
        </div>

        {/* Dashboard Grid 3: Achievements and Badges */}
        <div className="glass-panel-light dark:glass-panel p-6 rounded-3xl border border-gray-200/50 dark:border-gray-800/50 shadow-xl space-y-6">
          <div className="flex items-center space-x-2">
            <Trophy className="text-amber-500 w-6 h-6 animate-bounce" />
            <h3 className="text-lg font-bold tracking-wide">Unlocked Badges & Achievements</h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
            {Object.keys(BADGE_INFO).map((badgeKey) => {
              const badge = BADGE_INFO[badgeKey];
              const isUnlocked = user?.badges?.includes(badgeKey);
              const BadgeIcon = badge.icon;

              return (
                <div
                  key={badgeKey}
                  className={`p-4 rounded-2xl border text-center flex flex-col items-center justify-center space-y-2 transition-all duration-300 ${
                    isUnlocked
                      ? `${badge.color} hover:scale-105 shadow-md`
                      : 'text-gray-400 bg-gray-100/40 dark:bg-gray-900/40 border-gray-200 dark:border-gray-800 opacity-40 filter grayscale'
                  }`}
                >
                  <div className={`p-2.5 rounded-xl border ${isUnlocked ? 'border-current' : 'border-gray-700'}`}>
                    <BadgeIcon className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-bold block">{badge.name}</span>
                  <span className="text-[9px] block leading-tight text-gray-500 dark:text-gray-400">{badge.desc}</span>
                  {isUnlocked && (
                    <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 font-semibold uppercase tracking-wider mt-1">Unlocked</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Goal Customization Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-white dark:bg-gray-950 rounded-3xl border border-gray-200 dark:border-gray-800 shadow-2xl p-6 space-y-6 overflow-hidden">
            <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-800 pb-4">
              <h3 className="text-lg font-bold">Customize Health Settings</h3>
              <button
                onClick={() => setShowProfileModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-sm font-semibold"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Age (years)</label>
                  <input
                    type="number"
                    value={profileForm.age}
                    onChange={(e) => setProfileForm({ ...profileForm, age: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-800 bg-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Height (cm)</label>
                  <input
                    type="number"
                    value={profileForm.height}
                    onChange={(e) => setProfileForm({ ...profileForm, height: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-800 bg-transparent"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Weight (kg)</label>
                  <input
                    type="number"
                    value={profileForm.weight}
                    onChange={(e) => setProfileForm({ ...profileForm, weight: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-800 bg-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Goal Weight (kg)</label>
                  <input
                    type="number"
                    value={profileForm.goalWeight}
                    onChange={(e) => setProfileForm({ ...profileForm, goalWeight: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-800 bg-transparent"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-gray-500 block mb-1">Gender</label>
                <select
                  value={profileForm.gender}
                  onChange={(e) => setProfileForm({ ...profileForm, gender: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-800 bg-white dark:bg-gray-900"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-gray-500 block mb-1">Activity Level</label>
                <select
                  value={profileForm.activityLevel}
                  onChange={(e) => setProfileForm({ ...profileForm, activityLevel: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-800 bg-white dark:bg-gray-900"
                >
                  <option value="Sedentary">Sedentary (little to no exercise)</option>
                  <option value="Lightly Active">Lightly Active (exercise 1-3 days/week)</option>
                  <option value="Moderately Active">Moderately Active (exercise 3-5 days/week)</option>
                  <option value="Very Active">Very Active (heavy exercise 6-7 days/week)</option>
                </select>
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  className="w-full py-2.5 bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-600 hover:to-emerald-600 text-white font-semibold rounded-xl transition-all"
                >
                  Calculate & Update Target Goals
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
