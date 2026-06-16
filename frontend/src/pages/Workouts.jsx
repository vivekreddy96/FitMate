import React, { useState, useEffect, useContext } from 'react';
import { AuthContext, API_URL } from '../context/AuthContext';
import { Dumbbell, Clock, Flame, ShieldAlert, CheckSquare, Square, RefreshCw, Award } from 'lucide-react';

export default function Workouts() {
  const { getHeaders } = useContext(AuthContext);
  const [workouts, setWorkouts] = useState(null);
  const [goal, setGoal] = useState('Fat Loss'); // 'Fat Loss' | 'Muscle Gain' | 'Stay Fit'
  const [type, setType] = useState('Home'); // 'Home' | 'Gym'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [checkedExercises, setCheckedExercises] = useState({});

  useEffect(() => {
    const fetchWorkouts = async () => {
      try {
        const res = await fetch(`${API_URL.replace('/api', '')}/api/workouts`);
        if (res.ok) {
          const data = await res.json();
          setWorkouts(data);
        } else {
          throw new Error('Failed to fetch workout libraries');
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchWorkouts();
  }, []);

  const handleToggleCheck = (index) => {
    setCheckedExercises(prev => ({
      ...prev,
      [`${goal}-${type}-${index}`]: !prev[`${goal}-${type}-${index}`]
    }));
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gray-50 dark:bg-darkBg text-gray-900 dark:text-white">
        <div className="flex flex-col items-center space-y-4">
          <RefreshCw className="w-12 h-12 text-cyan-500 animate-spin" />
          <span className="text-lg font-semibold tracking-wider">Loading workouts...</span>
        </div>
      </div>
    );
  }

  const currentRoutine = workouts?.[goal]?.[type];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-darkBg text-gray-900 dark:text-white transition-colors duration-300 pb-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        
        {/* Header Title */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-cyan-500 to-emerald-500 bg-clip-text text-transparent flex items-center justify-center space-x-2">
            <Dumbbell className="w-8 h-8 animate-pulse text-cyan-500" />
            <span>FitMate AI Workouts</span>
          </h1>
          <p className="text-gray-500 dark:text-gray-400 max-w-xl mx-auto text-sm">
            Discover tailored exercises based on your primary goals. Follow routines at home with zero equipment or at your local gym.
          </p>
        </div>

        {/* Goal Selector Buttons */}
        <div className="grid grid-cols-3 gap-2">
          {['Fat Loss', 'Muscle Gain', 'Stay Fit'].map((goalName) => (
            <button
              key={goalName}
              onClick={() => setGoal(goalName)}
              className={`py-3 rounded-2xl font-bold border transition-all ${
                goal === goalName
                  ? 'bg-gradient-to-r from-cyan-500 to-emerald-500 text-white border-transparent shadow-lg shadow-cyan-500/10'
                  : 'bg-white/40 dark:bg-black/10 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-800 hover:bg-gray-100 dark:hover:bg-gray-800/50'
              }`}
            >
              {goalName}
            </button>
          ))}
        </div>

        {/* Location Selector (Home vs Gym) */}
        <div className="flex justify-center">
          <div className="bg-gray-200 dark:bg-gray-900 p-1 rounded-2xl flex space-x-1 border border-gray-300/50 dark:border-gray-800/50">
            <button
              onClick={() => setType('Home')}
              className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${
                type === 'Home'
                  ? 'bg-white dark:bg-gray-800 text-cyan-500 dark:text-cyan-400 shadow-sm'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              Home Workout
            </button>
            <button
              onClick={() => setType('Gym')}
              className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${
                type === 'Gym'
                  ? 'bg-white dark:bg-gray-800 text-cyan-500 dark:text-cyan-400 shadow-sm'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              Gym Workout
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/30 text-rose-500 rounded-2xl text-center text-sm">
            Error loading routines: {error}
          </div>
        )}

        {/* Workout Routine Card */}
        {currentRoutine ? (
          <div className="glass-panel-light dark:glass-panel p-6 rounded-3xl border border-gray-200/50 dark:border-gray-800/50 shadow-xl space-y-6">
            
            {/* Header info */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-gray-100 dark:border-gray-800 pb-4 gap-4">
              <div>
                <h3 className="text-xl font-extrabold text-gray-800 dark:text-gray-200">
                  {currentRoutine.title}
                </h3>
                <span className="text-xs text-gray-400 uppercase tracking-wider font-bold">Location: {type}</span>
              </div>
              
              <div className="flex space-x-3">
                <div className="flex items-center space-x-1 bg-cyan-500/10 text-cyan-500 px-3 py-1 rounded-full text-xs font-semibold">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{currentRoutine.duration}</span>
                </div>
                <div className="flex items-center space-x-1 bg-orange-500/10 text-orange-500 px-3 py-1 rounded-full text-xs font-semibold">
                  <Flame className="w-3.5 h-3.5" />
                  <span>{currentRoutine.calories}</span>
                </div>
                <div className="flex items-center space-x-1 bg-purple-500/10 text-purple-500 px-3 py-1 rounded-full text-xs font-semibold">
                  <Award className="w-3.5 h-3.5" />
                  <span>{currentRoutine.difficulty}</span>
                </div>
              </div>
            </div>

            {/* Exercises Checklist */}
            <div className="space-y-4">
              <h4 className="text-sm font-black uppercase tracking-wider text-gray-500 dark:text-gray-400 block mb-2">Exercise Schedule</h4>
              
              <div className="space-y-3">
                {currentRoutine.exercises?.map((exercise, index) => {
                  const isChecked = !!checkedExercises[`${goal}-${type}-${index}`];
                  return (
                    <div
                      key={index}
                      onClick={() => handleToggleCheck(index)}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start space-x-4 ${
                        isChecked
                          ? 'bg-emerald-500/5 border-emerald-500/30 text-gray-400 line-through dark:opacity-60'
                          : 'bg-white/40 dark:bg-black/10 border-gray-300 dark:border-gray-800 hover:bg-gray-100 dark:hover:bg-gray-800/40'
                      }`}
                    >
                      <button className="mt-0.5 text-cyan-500 flex-shrink-0">
                        {isChecked ? (
                          <CheckSquare className="w-5 h-5 text-emerald-500" />
                        ) : (
                          <Square className="w-5 h-5 text-gray-400" />
                        )}
                      </button>

                      <div className="space-y-1">
                        <div className="flex items-baseline space-x-2">
                          <span className={`font-bold text-sm ${isChecked ? 'text-gray-400' : 'text-gray-800 dark:text-gray-200'}`}>
                            {exercise.name}
                          </span>
                          <span className="text-xs text-gray-500 font-medium">({exercise.sets} sets x {exercise.reps})</span>
                        </div>
                        <p className={`text-xs ${isChecked ? 'text-gray-500' : 'text-gray-500 dark:text-gray-400'}`}>
                          {exercise.instruction}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        ) : (
          <div className="p-8 text-center text-gray-400 border border-dashed border-gray-300 dark:border-gray-800 rounded-3xl">
            No routines matching selection.
          </div>
        )}

      </div>
    </div>
  );
}
