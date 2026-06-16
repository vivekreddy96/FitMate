import React, { useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import DietPlanner from './pages/DietPlanner';
import Workouts from './pages/Workouts';
import Chatbot from './pages/Chatbot';
import ProgressTracker from './pages/ProgressTracker';
import Login from './pages/Login';
import Register from './pages/Register';
import { RefreshCw } from 'lucide-react';

// Guard for private paths
const PrivateRoute = ({ children }) => {
  const { token, loading } = useContext(AuthContext);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-darkBg text-gray-900 dark:text-white">
        <div className="flex flex-col items-center space-y-4">
          <RefreshCw className="w-12 h-12 text-cyan-500 animate-spin" />
          <span className="text-lg font-semibold tracking-wider">Verifying session...</span>
        </div>
      </div>
    );
  }

  return token ? children : <Navigate to="/login" replace />;
};

// Guard for login/register when already logged in
const PublicRoute = ({ children }) => {
  const { token, loading } = useContext(AuthContext);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-darkBg text-gray-900 dark:text-white">
        <div className="flex flex-col items-center space-y-4">
          <RefreshCw className="w-12 h-12 text-cyan-500 animate-spin" />
          <span className="text-lg font-semibold tracking-wider">Verifying session...</span>
        </div>
      </div>
    );
  }

  return !token ? children : <Navigate to="/" replace />;
};

function AppContent() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-50 dark:bg-darkBg text-gray-900 dark:text-white transition-colors duration-300">
        <Navbar />
        <Routes>
          {/* Private routes */}
          <Route
            path="/"
            element={
              <PrivateRoute>
                <Dashboard />
              </PrivateRoute>
            }
          />
          <Route
            path="/diet"
            element={
              <PrivateRoute>
                <DietPlanner />
              </PrivateRoute>
            }
          />
          <Route
            path="/workouts"
            element={
              <PrivateRoute>
                <Workouts />
              </PrivateRoute>
            }
          />
          <Route
            path="/coach"
            element={
              <PrivateRoute>
                <Chatbot />
              </PrivateRoute>
            }
          />
          <Route
            path="/progress"
            element={
              <PrivateRoute>
                <ProgressTracker />
              </PrivateRoute>
            }
          />

          {/* Public routes */}
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicRoute>
                <Register />
              </PublicRoute>
            }
          />

          {/* Fallback redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
