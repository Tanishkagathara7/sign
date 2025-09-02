import React, { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import axios from "axios";
import { Toaster } from "./components/ui/sonner";
import { toast } from "sonner";
import AuthPage from "./components/AuthPage";
import Dashboard from "./components/Dashboard";
import "./App.css";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Set up axios defaults
axios.defaults.withCredentials = true;

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(false);

  // Check for existing authentication on app load
  useEffect(() => {
    checkAuth();
    
    // Check for Google OAuth redirect with session_id
    const handleOAuthRedirect = () => {
      const hash = window.location.hash;
      if (hash.includes('session_id=')) {
        const sessionId = hash.split('session_id=')[1];
        handleGoogleAuth(sessionId);
        // Clear the hash from URL
        window.history.replaceState(null, null, window.location.pathname);
      }
    };

    handleOAuthRedirect();
  }, []);

  // Apply dark mode class to document
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const checkAuth = async () => {
    try {
      const response = await axios.get(`${API}/auth/me`);
      setUser(response.data);
    } catch (error) {
      console.log("Not authenticated");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async (sessionId) => {
    try {
      const response = await axios.post(`${API}/auth/google`, {
        session_id: sessionId
      });
      
      setUser(response.data.user);
      toast.success("Welcome! You've been signed in with Google.", {
        description: "Your account is now connected.",
      });
    } catch (error) {
      console.error("Google auth error:", error);
      toast.error("Google authentication failed", {
        description: "Please try again or use email/password.",
      });
    }
  };

  const handleLogin = async (email, password, rememberMe = false) => {
    try {
      const response = await axios.post(`${API}/auth/login`, {
        email,
        password
      });
      
      setUser(response.data.user);
      toast.success("Welcome back!", {
        description: "You've been successfully signed in.",
      });
      
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.detail || "Login failed";
      toast.error("Sign in failed", {
        description: message,
      });
      return { success: false, error: message };
    }
  };

  const handleSignup = async (userData) => {
    try {
      const response = await axios.post(`${API}/auth/signup`, userData);
      
      setUser(response.data.user);
      toast.success("Account created successfully!", {
        description: "Welcome to our platform!",
      });
      
      return { success: true };
    } catch (error) {
      const detail = error.response?.data?.detail;
      let message = "Registration failed";
      
      if (typeof detail === 'string') {
        message = detail;
      } else if (detail?.message) {
        message = detail.message;
      }
      
      toast.error("Registration failed", {
        description: message,
      });
      
      return { success: false, error: detail };
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post(`${API}/auth/logout`);
      setUser(null);
      toast.success("See you soon!", {
        description: "You've been successfully signed out.",
      });
    } catch (error) {
      console.error("Logout error:", error);
      setUser(null); // Force logout on client side
    }
  };

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-blue-900">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="text-slate-600 dark:text-slate-300">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`App ${darkMode ? 'dark' : ''}`}>
      <BrowserRouter>
        <Routes>
          <Route 
            path="/auth" 
            element={
              user ? <Navigate to="/dashboard" replace /> : 
              <AuthPage 
                onLogin={handleLogin}
                onSignup={handleSignup}
                darkMode={darkMode}
                toggleDarkMode={toggleDarkMode}
              />
            } 
          />
          <Route 
            path="/dashboard" 
            element={
              user ? 
              <Dashboard 
                user={user} 
                onLogout={handleLogout}
                darkMode={darkMode}
                toggleDarkMode={toggleDarkMode}
              /> : 
              <Navigate to="/auth" replace />
            } 
          />
          <Route 
            path="/profile" 
            element={
              user ? 
              <Dashboard 
                user={user} 
                onLogout={handleLogout}
                darkMode={darkMode}
                toggleDarkMode={toggleDarkMode}
              /> : 
              <Navigate to="/auth" replace />
            } 
          />
          <Route 
            path="/" 
            element={<Navigate to={user ? "/dashboard" : "/auth"} replace />} 
          />
        </Routes>
      </BrowserRouter>
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: darkMode ? '#1e293b' : '#ffffff',
            color: darkMode ? '#f1f5f9' : '#0f172a',
            border: darkMode ? '1px solid #334155' : '1px solid #e2e8f0',
          },
        }}
      />
    </div>
  );
}

export default App;