import React, { useState, useRef, useEffect } from "react";
import { Eye, EyeOff, Mail, Lock, User, Calendar, Sun, Moon, Chrome } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Checkbox } from "./ui/checkbox";
import { RadioGroup, RadioGroupItem } from "./ui/radio-group";
import { toast } from "sonner";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AuthPage = ({ onLogin, onSignup, darkMode, toggleDarkMode }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  
  // Form data
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    gender: "",
    dateOfBirth: ""
  });
  
  // Password validation
  const [passwordValidation, setPasswordValidation] = useState({
    score: 0,
    strength: "Very Weak",
    feedback: [],
    is_valid: false
  });
  
  const [passwordsMatch, setPasswordsMatch] = useState(true);
  const containerRef = useRef(null);

  useEffect(() => {
    if (formData.password) {
      validatePassword(formData.password);
    }
  }, [formData.password]);

  useEffect(() => {
    if (formData.confirmPassword && formData.password) {
      setPasswordsMatch(formData.password === formData.confirmPassword);
    }
  }, [formData.password, formData.confirmPassword]);

  const validatePassword = async (password) => {
    if (!password) {
      setPasswordValidation({
        score: 0,
        strength: "Very Weak",
        feedback: [],
        is_valid: false
      });
      return;
    }

    try {
      const response = await axios.post(`${API}/auth/validate-password`, {
        password: password
      });
      setPasswordValidation(response.data);
    } catch (error) {
      console.error("Password validation error:", error);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleGenderChange = (value) => {
    setFormData(prev => ({
      ...prev,
      gender: value
    }));
  };

  const handleGoogleSignIn = () => {
    const currentUrl = window.location.origin + "/profile";
    const googleAuthUrl = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(currentUrl)}`;
    window.location.href = googleAuthUrl;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (isSignUp) {
        // Validate form data
        if (!formData.name || !formData.email || !formData.password) {
          toast.error("Please fill in all required fields");
          return;
        }

        if (!passwordValidation.is_valid) {
          toast.error("Please choose a stronger password");
          return;
        }

        if (!passwordsMatch) {
          toast.error("Passwords do not match");
          return;
        }

        if (!acceptTerms) {
          toast.error("Please accept the terms and conditions");
          return;
        }

        const signupData = {
          name: formData.name,
          email: formData.email,
          password: formData.password,
          gender: formData.gender || null,
          date_of_birth: formData.dateOfBirth || null
        };

        const result = await onSignup(signupData);
        if (!result.success) {
          // Error is already handled in parent component
        }
      } else {
        // Sign In
        if (!formData.email || !formData.password) {
          toast.error("Please enter your email and password");
          return;
        }

        const result = await onLogin(formData.email, formData.password, rememberMe);
        if (!result.success) {
          // Error is already handled in parent component
        }
      }
    } catch (error) {
      console.error("Auth error:", error);
      toast.error("An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  const toggleAuthMode = () => {
    setIsSignUp(!isSignUp);
    setFormData({
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      gender: "",
      dateOfBirth: ""
    });
    setPasswordValidation({
      score: 0,
      strength: "Very Weak",
      feedback: [],
      is_valid: false
    });
    setPasswordsMatch(true);
    setAcceptTerms(false);
    setRememberMe(false);
  };

  const getPasswordStrengthColor = (strength) => {
    switch (strength) {
      case "Very Weak": return "strength-very-weak";
      case "Weak": return "strength-weak";
      case "Fair": return "strength-fair";
      case "Good": return "strength-good";
      case "Strong": return "strength-strong";
      default: return "strength-very-weak";
    }
  };

  const getMaxDateForDOB = () => {
    const today = new Date();
    const minAge = 13; // Minimum age requirement
    const maxDate = new Date(today.getFullYear() - minAge, today.getMonth(), today.getDate());
    return maxDate.toISOString().split('T')[0];
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background elements */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-slate-900 dark:via-blue-900 dark:to-indigo-900"></div>
      <div className="absolute top-20 left-20 w-72 h-72 bg-blue-400 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-float"></div>
      <div className="absolute top-40 right-20 w-72 h-72 bg-purple-400 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-float" style={{ animationDelay: '2s' }}></div>
      <div className="absolute -bottom-8 left-40 w-72 h-72 bg-pink-400 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-float" style={{ animationDelay: '4s' }}></div>

      {/* Dark mode toggle */}
      <Button
        onClick={toggleDarkMode}
        className="absolute top-6 right-6 dark-mode-toggle w-12 h-12 rounded-full"
        size="icon"
      >
        {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
      </Button>

      {/* Main content */}
      <div className="relative z-10 w-full max-w-md" ref={containerRef}>
        <div className="glass-card rounded-2xl p-8 shadow-2xl">
          {/* Header */}
          <div className="text-center mb-8 animate-fadeInUp">
            <h1 className="text-3xl font-bold text-slate-800 dark:text-white mb-2">
              {isSignUp ? "Create Account" : "Welcome Back"}
            </h1>
            <p className="text-slate-600 dark:text-slate-300">
              {isSignUp 
                ? "Sign up to get started with our platform" 
                : "Sign in to access your account"
              }
            </p>
          </div>

          {/* Google Sign In */}
          <Button
            onClick={handleGoogleSignIn}
            disabled={isLoading}
            className="w-full mb-6 social-btn bg-white dark:bg-slate-800 text-slate-700 dark:text-white border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700"
          >
            <Chrome className="w-5 h-5 mr-2" />
            Continue with Google
          </Button>

          {/* Divider */}
          <div className="relative mb-6">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-slate-300 dark:border-slate-600"></span>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                Or continue with email
              </span>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name field - Sign Up only */}
            {isSignUp && (
              <div className="space-y-2 animate-slideInLeft">
                <Label htmlFor="name">Full Name *</Label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                  <Input
                    id="name"
                    name="name"
                    type="text"
                    placeholder="Enter your full name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="input-field pl-10"
                    required
                  />
                </div>
              </div>
            )}

            {/* Email field */}
            <div className="space-y-2 animate-slideInLeft" style={{ animationDelay: isSignUp ? '0.1s' : '0s' }}>
              <Label htmlFor="email">Email Address *</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="Enter your email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="input-field pl-10"
                  required
                />
              </div>
            </div>

            {/* Password field */}
            <div className="space-y-2 animate-slideInLeft" style={{ animationDelay: isSignUp ? '0.2s' : '0.1s' }}>
              <Label htmlFor="password">Password *</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleInputChange}
                  className="input-field pl-10 pr-10"
                  required
                />
                <Button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 p-0 h-5 w-5 bg-transparent hover:bg-transparent text-slate-400"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              
              {/* Password strength meter - Sign Up only */}
              {isSignUp && formData.password && (
                <div className="space-y-2">
                  <div className="password-strength-meter">
                    <div className={`password-strength-fill ${getPasswordStrengthColor(passwordValidation.strength)}`}></div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Password strength: <span className="font-medium">{passwordValidation.strength}</span>
                  </p>
                  {passwordValidation.feedback.length > 0 && (
                    <ul className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
                      {passwordValidation.feedback.map((feedback, index) => (
                        <li key={index}>• {feedback}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* Confirm Password field - Sign Up only */}
            {isSignUp && (
              <div className="space-y-2 animate-slideInLeft" style={{ animationDelay: '0.3s' }}>
                <Label htmlFor="confirmPassword">Confirm Password *</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirm your password"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    className={`input-field pl-10 pr-10 ${!passwordsMatch && formData.confirmPassword ? 'border-red-500' : ''}`}
                    required
                  />
                  <Button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-3 p-0 h-5 w-5 bg-transparent hover:bg-transparent text-slate-400"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                {!passwordsMatch && formData.confirmPassword && (
                  <p className="text-xs text-red-500">Passwords do not match</p>
                )}
              </div>
            )}

            {/* Gender and DOB fields - Sign Up only */}
            {isSignUp && (
              <>
                <div className="space-y-3 animate-slideInLeft" style={{ animationDelay: '0.4s' }}>
                  <Label>Gender (Optional)</Label>
                  <RadioGroup value={formData.gender} onValueChange={handleGenderChange} className="radio-wrapper flex space-x-6">
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="male" id="male" />
                      <Label htmlFor="male" className="text-sm">Male</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="female" id="female" />
                      <Label htmlFor="female" className="text-sm">Female</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="other" id="other" />
                      <Label htmlFor="other" className="text-sm">Other</Label>
                    </div>
                  </RadioGroup>
                </div>

                <div className="space-y-2 animate-slideInLeft" style={{ animationDelay: '0.5s' }}>
                  <Label htmlFor="dateOfBirth">Date of Birth (Optional)</Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                    <Input
                      id="dateOfBirth"
                      name="dateOfBirth"
                      type="date"
                      value={formData.dateOfBirth}
                      onChange={handleInputChange}
                      max={getMaxDateForDOB()}
                      className="input-field pl-10"
                    />
                  </div>
                </div>
              </>
            )}

            {/* Remember Me checkbox - Sign In only */}
            {!isSignUp && (
              <div className="checkbox-wrapper flex items-center space-x-2 animate-slideInLeft" style={{ animationDelay: '0.2s' }}>
                <Checkbox
                  id="rememberMe"
                  checked={rememberMe}
                  onCheckedChange={setRememberMe}
                />
                <Label htmlFor="rememberMe" className="text-sm text-slate-600 dark:text-slate-300">
                  Remember me
                </Label>
              </div>
            )}

            {/* Terms checkbox - Sign Up only */}
            {isSignUp && (
              <div className="checkbox-wrapper flex items-center space-x-2 animate-slideInLeft" style={{ animationDelay: '0.6s' }}>
                <Checkbox
                  id="acceptTerms"
                  checked={acceptTerms}
                  onCheckedChange={setAcceptTerms}
                  required
                />
                <Label htmlFor="acceptTerms" className="text-sm text-slate-600 dark:text-slate-300">
                  I agree to the{" "}
                  <a href="#" className="text-blue-600 hover:underline">
                    Terms & Conditions
                  </a>
                </Label>
              </div>
            )}

            {/* Submit button */}
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full btn-primary text-white font-medium py-3 rounded-lg animate-slideInLeft"
              style={{ animationDelay: isSignUp ? '0.7s' : '0.3s' }}
            >
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <div className="spinner mr-2"></div>
                  {isSignUp ? "Creating Account..." : "Signing In..."}
                </div>
              ) : (
                isSignUp ? "Create Account" : "Sign In"
              )}
            </Button>
          </form>

          {/* Forgot password link - Sign In only */}
          {!isSignUp && (
            <div className="text-center mt-4 animate-slideInLeft" style={{ animationDelay: '0.4s' }}>
              <a href="#" className="text-sm text-blue-600 hover:underline">
                Forgot your password?
              </a>
            </div>
          )}

          {/* Toggle auth mode */}
          <div className="text-center mt-6 animate-slideInLeft" style={{ animationDelay: isSignUp ? '0.8s' : '0.5s' }}>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
              <button
                type="button"
                onClick={toggleAuthMode}
                className="text-blue-600 hover:underline font-medium"
              >
                {isSignUp ? "Sign In" : "Sign Up"}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;