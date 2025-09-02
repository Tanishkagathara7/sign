import React, { useState } from "react";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Badge } from "./ui/badge";
import { 
  User, 
  Mail, 
  Calendar, 
  Shield, 
  Sun, 
  Moon, 
  LogOut, 
  Settings,
  Bell,
  Activity
} from "lucide-react";

const Dashboard = ({ user, onLogout, darkMode, toggleDarkMode }) => {
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    await onLogout();
    setIsLoggingOut(false);
  };

  const formatDate = (dateString) => {
    if (!dateString) return "Not provided";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long", 
      day: "numeric"
    });
  };

  const getInitials = (name) => {
    return name
      .split(" ")
      .map(word => word.charAt(0))
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const getAccountType = () => {
    // Determine if user signed up via Google OAuth or regular registration
    return user.picture ? "Google Account" : "Email Account";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50 dark:from-slate-900 dark:via-blue-900 dark:to-indigo-900">
      {/* Background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-20 left-20 w-72 h-72 bg-blue-400 rounded-full mix-blend-multiply filter blur-xl opacity-10 animate-float"></div>
        <div className="absolute top-40 right-20 w-72 h-72 bg-purple-400 rounded-full mix-blend-multiply filter blur-xl opacity-10 animate-float" style={{ animationDelay: '2s' }}></div>
        <div className="absolute -bottom-8 left-40 w-72 h-72 bg-pink-400 rounded-full mix-blend-multiply filter blur-xl opacity-10 animate-float" style={{ animationDelay: '4s' }}></div>
      </div>

      {/* Header */}
      <header className="relative z-10 glass-card border-b border-white/20 dark:border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-semibold text-slate-800 dark:text-white">
                Dashboard
              </h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <Button
                onClick={toggleDarkMode}
                className="dark-mode-toggle w-10 h-10 rounded-full"
                size="icon"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>
              
              <Button
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="btn-secondary text-slate-700 dark:text-slate-200"
              >
                {isLoggingOut ? (
                  <div className="flex items-center">
                    <div className="spinner mr-2"></div>
                    Signing Out...
                  </div>
                ) : (
                  <>
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8 animate-fadeInUp">
          <div className="glass-card rounded-2xl p-8">
            <div className="flex items-center space-x-6">
              <Avatar className="w-20 h-20 border-4 border-white/20 dark:border-white/10">
                <AvatarImage src={user.picture} alt={user.name} />
                <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-600 text-white text-xl font-semibold">
                  {getInitials(user.name)}
                </AvatarFallback>
              </Avatar>
              
              <div className="flex-1">
                <h2 className="text-3xl font-bold text-slate-800 dark:text-white mb-2">
                  Welcome back, {user.name.split(' ')[0]}! 👋
                </h2>
                <p className="text-slate-600 dark:text-slate-300 mb-4">
                  Here's your account overview and recent activity.
                </p>
                <div className="flex items-center space-x-4">
                  <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">
                    <Activity className="w-3 h-3 mr-1" />
                    Active
                  </Badge>
                  <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300">
                    {getAccountType()}
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* User Information Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {/* Profile Information */}
          <Card className="glass-card border-white/20 dark:border-white/10 animate-fadeInUp" style={{ animationDelay: '0.1s' }}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-300">
                Profile Information
              </CardTitle>
              <User className="h-4 w-4 text-slate-400" />
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Mail className="h-4 w-4 text-slate-400" />
                  <span className="text-sm text-slate-700 dark:text-slate-200 truncate">
                    {user.email}
                  </span>
                </div>
                
                {user.gender && (
                  <div className="flex items-center space-x-2">
                    <User className="h-4 w-4 text-slate-400" />
                    <span className="text-sm text-slate-700 dark:text-slate-200 capitalize">
                      {user.gender}
                    </span>
                  </div>
                )}
                
                {user.date_of_birth && (
                  <div className="flex items-center space-x-2">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    <span className="text-sm text-slate-700 dark:text-slate-200">
                      {formatDate(user.date_of_birth)}
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Account Status */}
          <Card className="glass-card border-white/20 dark:border-white/10 animate-fadeInUp" style={{ animationDelay: '0.2s' }}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-300">
                Account Status
              </CardTitle>
              <Shield className="h-4 w-4 text-slate-400" />
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600 dark:text-slate-400">Status</span>
                  <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">
                    Active
                  </Badge>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600 dark:text-slate-400">Account Type</span>
                  <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300">
                    {getAccountType()}
                  </Badge>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600 dark:text-slate-400">Member Since</span>
                  <span className="text-sm text-slate-700 dark:text-slate-200">
                    {formatDate(user.created_at)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card className="glass-card border-white/20 dark:border-white/10 animate-fadeInUp" style={{ animationDelay: '0.3s' }}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-300">
                Quick Actions
              </CardTitle>
              <Settings className="h-4 w-4 text-slate-400" />
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Button className="w-full justify-start btn-secondary text-left">
                  <Settings className="h-4 w-4 mr-2" />
                  Account Settings
                </Button>
                
                <Button className="w-full justify-start btn-secondary text-left">
                  <Bell className="h-4 w-4 mr-2" />
                  Notifications
                </Button>
                
                <Button className="w-full justify-start btn-secondary text-left">
                  <Shield className="h-4 w-4 mr-2" />
                  Security Settings
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <Card className="glass-card border-white/20 dark:border-white/10 animate-fadeInUp" style={{ animationDelay: '0.4s' }}>
          <CardHeader>
            <CardTitle className="text-slate-800 dark:text-white">Recent Activity</CardTitle>
            <CardDescription className="text-slate-600 dark:text-slate-300">
              Your recent account activity and security events
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center space-x-4 p-4 bg-white/50 dark:bg-slate-800/50 rounded-lg">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-800 dark:text-white">
                    Successfully signed in
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {new Date().toLocaleString()}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center space-x-4 p-4 bg-white/50 dark:bg-slate-800/50 rounded-lg">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-800 dark:text-white">
                    Account created
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatDate(user.created_at)}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default Dashboard;