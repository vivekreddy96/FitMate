import React, { useState, useContext } from 'react';
import { AuthContext, API_URL } from '../context/AuthContext';
import { Sparkles, Soup, Coffee, Apple, Sun, ShieldCheck, Flame, RefreshCw } from 'lucide-react';

export default function DietPlanner() {
  const { getHeaders } = useContext(AuthContext);
  const [preference, setPreference] = useState('Veg');
  const [dietType, setDietType] = useState('General');
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/ai/diet-plan`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ preference, dietType })
      });
      if (res.ok) {
        const data = await res.json();
        setPlan(data);
      } else {
        const errData = await res.json();
        throw new Error(errData.msg || 'Failed to generate plan');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-darkBg text-gray-900 dark:text-white transition-colors duration-300 pb-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        
        {/* Header Title */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-cyan-500 to-emerald-500 bg-clip-text text-transparent">
            AI Telangana Diet Planner
          </h1>
          <p className="text-gray-500 dark:text-gray-400 max-w-xl mx-auto text-sm">
            Generate customized day meal plans incorporating local food habits (Idli, Pappu, Jowar Roti, Millets, Curds) calibrated to your fitness goals.
          </p>
        </div>

        {/* Configuration Card */}
        <div className="glass-panel-light dark:glass-panel p-6 rounded-3xl border border-gray-200/50 dark:border-gray-800/50 shadow-xl">
          <form onSubmit={handleGenerate} className="flex flex-col md:flex-row items-end gap-6">
            <div className="flex-1 w-full space-y-2">
              <label className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider block">Food Preference</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPreference('Veg')}
                  className={`py-3 rounded-xl font-semibold border transition-all ${
                    preference === 'Veg'
                      ? 'bg-emerald-500 text-white border-emerald-500 shadow-md shadow-emerald-500/10'
                      : 'bg-white/40 dark:bg-black/10 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-800 hover:bg-gray-100 dark:hover:bg-gray-800/50'
                  }`}
                >
                  Vegetarian
                </button>
                <button
                  type="button"
                  onClick={() => setPreference('Non-Veg')}
                  className={`py-3 rounded-xl font-semibold border transition-all ${
                    preference === 'Non-Veg'
                      ? 'bg-orange-500 text-white border-orange-500 shadow-md shadow-orange-500/10'
                      : 'bg-white/40 dark:bg-black/10 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-800 hover:bg-gray-100 dark:hover:bg-gray-800/50'
                  }`}
                >
                  Non-Vegetarian
                </button>
              </div>
            </div>

            <div className="flex-1 w-full space-y-2">
              <label className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider block">Diet Goal Variant</label>
              <select
                value={dietType}
                onChange={(e) => setDietType(e.target.value)}
                className="w-full py-3 px-4 rounded-xl border border-gray-300 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 font-medium"
              >
                <option value="General">General (Balanced)</option>
                <option value="High Protein">High Protein</option>
                <option value="Low Carb">Low Carb</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full md:w-auto px-8 py-3 bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-600 hover:to-emerald-600 text-white font-bold rounded-xl shadow-lg shadow-cyan-500/20 transition-all transform hover:scale-[1.01] flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>Configuring Meals...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 animate-pulse" />
                  <span>Generate Diet Plan</span>
                </>
              )}
            </button>
          </form>
        </div>

        {error && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/30 text-rose-500 rounded-2xl text-center text-sm">
            {error}
          </div>
        )}

        {/* Generated Diet Plan Results */}
        {plan && (
          <div className="space-y-8 animate-fadeIn">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Breakfast Card */}
              <div className="glass-panel-light dark:glass-panel p-6 rounded-3xl border border-gray-200/50 dark:border-gray-800/50 shadow-lg space-y-4 hover:shadow-cyan-500/5 transition-all">
                <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-800 pb-3">
                  <span className="flex items-center space-x-2 font-bold text-gray-800 dark:text-gray-200">
                    <Coffee className="text-cyan-500 w-5 h-5" />
                    <span>Breakfast</span>
                  </span>
                  <div className="flex space-x-2 text-xs">
                    <span className="bg-cyan-500/10 text-cyan-500 px-2 py-0.5 rounded-full font-bold">{plan.breakfast?.calories} kcal</span>
                    <span className="bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-full font-bold">{plan.breakfast?.protein}g protein</span>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-gray-700 dark:text-gray-300">
                  {plan.breakfast?.items}
                </p>
              </div>

              {/* Lunch Card */}
              <div className="glass-panel-light dark:glass-panel p-6 rounded-3xl border border-gray-200/50 dark:border-gray-800/50 shadow-lg space-y-4 hover:shadow-cyan-500/5 transition-all">
                <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-800 pb-3">
                  <span className="flex items-center space-x-2 font-bold text-gray-800 dark:text-gray-200">
                    <Sun className="text-amber-500 w-5 h-5" />
                    <span>Lunch</span>
                  </span>
                  <div className="flex space-x-2 text-xs">
                    <span className="bg-cyan-500/10 text-cyan-500 px-2 py-0.5 rounded-full font-bold">{plan.lunch?.calories} kcal</span>
                    <span className="bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-full font-bold">{plan.lunch?.protein}g protein</span>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-gray-700 dark:text-gray-300">
                  {plan.lunch?.items}
                </p>
              </div>

              {/* Snacks Card */}
              <div className="glass-panel-light dark:glass-panel p-6 rounded-3xl border border-gray-200/50 dark:border-gray-800/50 shadow-lg space-y-4 hover:shadow-cyan-500/5 transition-all">
                <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-800 pb-3">
                  <span className="flex items-center space-x-2 font-bold text-gray-800 dark:text-gray-200">
                    <Apple className="text-emerald-500 w-5 h-5" />
                    <span>Evening Snacks</span>
                  </span>
                  <div className="flex space-x-2 text-xs">
                    <span className="bg-cyan-500/10 text-cyan-500 px-2 py-0.5 rounded-full font-bold">{plan.snack?.calories} kcal</span>
                    <span className="bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-full font-bold">{plan.snack?.protein}g protein</span>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-gray-700 dark:text-gray-300">
                  {plan.snack?.items}
                </p>
              </div>

              {/* Dinner Card */}
              <div className="glass-panel-light dark:glass-panel p-6 rounded-3xl border border-gray-200/50 dark:border-gray-800/50 shadow-lg space-y-4 hover:shadow-cyan-500/5 transition-all">
                <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-800 pb-3">
                  <span className="flex items-center space-x-2 font-bold text-gray-800 dark:text-gray-200">
                    <Soup className="text-orange-500 w-5 h-5" />
                    <span>Dinner</span>
                  </span>
                  <div className="flex space-x-2 text-xs">
                    <span className="bg-cyan-500/10 text-cyan-500 px-2 py-0.5 rounded-full font-bold">{plan.dinner?.calories} kcal</span>
                    <span className="bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-full font-bold">{plan.dinner?.protein}g protein</span>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-gray-700 dark:text-gray-300">
                  {plan.dinner?.items}
                </p>
              </div>

            </div>

            {/* Summary Advisor panel */}
            <div className="glass-panel-light dark:glass-panel p-6 rounded-3xl border border-emerald-500/20 bg-emerald-500/5 shadow-xl flex items-start space-x-4">
              <ShieldCheck className="w-8 h-8 text-emerald-500 flex-shrink-0 mt-1" />
              <div className="space-y-1">
                <h4 className="font-bold text-emerald-500 text-sm uppercase tracking-wider">Coach Diet Recommendation</h4>
                <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-300">
                  {plan.summary}
                </p>
              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
