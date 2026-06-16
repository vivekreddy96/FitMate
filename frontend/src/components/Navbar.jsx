import React, { useContext, useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Dumbbell, Flame, Trophy, Sun, Moon, LogOut, Menu, X, User } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [theme, setTheme] = useState(localStorage.getItem('fitmate_theme') || 'dark');
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('fitmate_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const handleLogout = () => {
    logout();
    setIsOpen(false);
    navigate('/login');
  };

  const activeLinkClass = (path) => {
    const isActive = location.pathname === path;
    return isActive
      ? "text-cyan-500 dark:text-cyan-400 font-semibold border-b-2 border-cyan-500 dark:border-cyan-400 pb-1 px-1 transition-all"
      : "text-gray-600 dark:text-gray-300 hover:text-cyan-500 dark:hover:text-cyan-400 transition-all px-1";
  };

  const activeMobileLinkClass = (path) => {
    const isActive = location.pathname === path;
    return isActive
      ? "bg-cyan-500/10 text-cyan-500 dark:text-cyan-400 font-semibold block px-3 py-2 rounded-md"
      : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 block px-3 py-2 rounded-md";
  };

  return (
    <nav className="sticky top-0 z-50 transition-colors duration-300 glass-panel-light dark:glass-panel border-b border-gray-200 dark:border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <div className="bg-gradient-to-br from-cyan-500 to-emerald-500 p-2 rounded-xl text-white shadow-lg shadow-cyan-500/20">
              <Dumbbell className="w-6 h-6 animate-pulse" />
            </div>
            <span className="text-xl font-bold tracking-wider bg-gradient-to-r from-cyan-500 to-emerald-500 bg-clip-text text-transparent">
              FitMate AI
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          {user && (
            <div className="hidden md:flex space-x-8 items-center">
              <Link to="/" className={activeLinkClass('/')}>Dashboard</Link>
              <Link to="/diet" className={activeLinkClass('/diet')}>Diet Planner</Link>
              <Link to="/workouts" className={activeLinkClass('/workouts')}>Workouts</Link>
              <Link to="/coach" className={activeLinkClass('/coach')}>AI Coach</Link>
              <Link to="/progress" className={activeLinkClass('/progress')}>Progress Tracker</Link>
            </div>
          )}

          {/* Right side items */}
          <div className="hidden md:flex items-center space-x-4">
            {user && (
              <>
                {/* Streak Counter */}
                <div className="flex items-center space-x-1 bg-amber-500/10 text-amber-500 px-3 py-1.5 rounded-full border border-amber-500/20 shadow-sm shadow-amber-500/5 hover:scale-105 transition-transform">
                  <Flame className="w-5 h-5 fill-amber-500 animate-bounce" />
                  <span className="font-bold text-sm">{user.streakCount || 0} Day Streak</span>
                </div>

                {/* Badges Indicator */}
                {user.badges && user.badges.length > 0 && (
                  <div className="flex items-center space-x-1 bg-purple-500/10 text-purple-400 px-3 py-1.5 rounded-full border border-purple-500/20 shadow-sm shadow-purple-500/5 hover:scale-105 transition-transform">
                    <Trophy className="w-4 h-4 fill-purple-400" />
                    <span className="font-bold text-sm">{user.badges.length} Badges</span>
                  </div>
                )}
              </>
            )}

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              aria-label="Toggle Theme"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-indigo-600" />}
            </button>

            {user ? (
              <div className="flex items-center space-x-3">
                <div className="flex items-center space-x-1.5 text-gray-700 dark:text-gray-300 text-sm font-medium">
                  <User className="w-4 h-4 text-cyan-500" />
                  <span>{user.name}</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-1 px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 rounded-lg text-sm font-medium border border-rose-500/20 transition-all"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-cyan-500 dark:hover:text-cyan-400 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-600 hover:to-emerald-600 rounded-xl shadow-md transition-all hover:scale-[1.02]"
                >
                  Register
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center space-x-2">
            {user && (
              <div className="flex items-center bg-amber-500/10 text-amber-500 px-2.5 py-1 rounded-full border border-amber-500/20 text-xs font-bold">
                <Flame className="w-4 h-4 fill-amber-500 mr-0.5" />
                <span>{user.streakCount || 0}d</span>
              </div>
            )}
            <button
              onClick={toggleTheme}
              className="p-1.5 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-indigo-600" />}
            </button>
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden glass-panel-light dark:glass-panel border-b border-gray-200 dark:border-gray-800 px-2 pt-2 pb-4 space-y-1">
          {user ? (
            <>
              <div className="px-3 py-2 text-gray-500 dark:text-gray-400 text-sm border-b border-gray-100 dark:border-gray-800 mb-2">
                Signed in as <span className="font-semibold text-cyan-500">{user.name}</span>
              </div>
              <Link to="/" onClick={() => setIsOpen(false)} className={activeMobileLinkClass('/')}>Dashboard</Link>
              <Link to="/diet" onClick={() => setIsOpen(false)} className={activeMobileLinkClass('/diet')}>Diet Planner</Link>
              <Link to="/workouts" onClick={() => setIsOpen(false)} className={activeMobileLinkClass('/workouts')}>Workouts</Link>
              <Link to="/coach" onClick={() => setIsOpen(false)} className={activeMobileLinkClass('/coach')}>AI Coach</Link>
              <Link to="/progress" onClick={() => setIsOpen(false)} className={activeMobileLinkClass('/progress')}>Progress Tracker</Link>
              
              {user.badges && user.badges.length > 0 && (
                <div className="flex items-center space-x-2 px-3 py-2 text-purple-400 text-sm">
                  <Trophy className="w-4 h-4" />
                  <span>{user.badges.length} Badges Unlocked</span>
                </div>
              )}

              <button
                onClick={handleLogout}
                className="w-full flex items-center space-x-2 px-3 py-2 mt-4 bg-rose-500/10 text-rose-500 rounded-md text-sm font-medium"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <div className="space-y-2 p-2">
              <Link
                to="/login"
                onClick={() => setIsOpen(false)}
                className="block w-full text-center px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setIsOpen(false)}
                className="block w-full text-center px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-cyan-500 to-emerald-500 rounded-md"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}
