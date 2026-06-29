import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Mail, Lock, AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import Logo from '../common/Logo';

export default function Login({ onViewChange }) {
  const { login, isDemoMode } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      return setError('Please fill in all fields.');
    }
    
    setError('');
    setIsLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to sign in. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickDemo = async () => {
    setError('');
    setIsLoading(true);
    try {
      await login('demo@happichat.com', 'password');
    } catch (err) {
      console.error(err);
      setError(err.message || 'Demo sign in failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 p-4 transition-colors duration-300">
      {/* Background decoration bubbles */}
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-brand-primary/10 rounded-full blur-3xl -z-10 animate-pulse"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-brand-primary-light/5 rounded-full blur-3xl -z-10"></div>

      <div className="w-full max-w-md glass-effect border border-zinc-200/50 dark:border-zinc-800/40 rounded-3xl p-8 shadow-premium dark:shadow-none transition-all duration-300">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-brand-primary/10 dark:bg-brand-primary/20 rounded-2xl flex items-center justify-center p-3 mb-4 shadow-sm">
            <Logo className="w-full h-full" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Welcome to Happi</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1.5 text-center">
            {isDemoMode 
              ? "Running in offline Demo Mode. Register locally or sign in." 
              : "Live real-time messaging inspired by WhatsApp."}
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3.5 bg-red-50 dark:bg-red-950/30 border border-red-200/50 dark:border-red-900/50 text-red-600 dark:text-red-400 rounded-2xl flex items-start gap-2.5 text-sm animate-shake">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5 ml-1">
              Email Address
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-zinc-400 pointer-events-none">
                <Mail className="w-5 h-5" />
              </span>
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-zinc-100/50 focus:bg-white dark:bg-zinc-900/50 dark:focus:bg-zinc-900 border border-transparent focus:border-brand-primary/40 dark:focus:border-brand-primary/40 rounded-2xl text-zinc-900 dark:text-zinc-100 outline-none transition-all duration-200 text-sm"
                required
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5 ml-1">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Password
              </label>
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-zinc-400 pointer-events-none">
                <Lock className="w-5 h-5" />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-11 pr-11 py-3 bg-zinc-100/50 focus:bg-white dark:bg-zinc-900/50 dark:focus:bg-zinc-900 border border-transparent focus:border-brand-primary/40 dark:focus:border-brand-primary/40 rounded-2xl text-zinc-900 dark:text-zinc-100 outline-none transition-all duration-200 text-sm"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 px-4 bg-brand-primary hover:bg-brand-primary-dark text-white font-medium rounded-2xl shadow-sm hover:shadow transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-zinc-200 dark:border-zinc-800"></div>
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white dark:bg-zinc-900 px-3.5 text-zinc-400 font-semibold tracking-wider">
              OR
            </span>
          </div>
        </div>

        <button
          onClick={handleQuickDemo}
          disabled={isLoading}
          className="w-full py-3 px-4 bg-zinc-200/60 dark:bg-zinc-800/60 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 font-medium rounded-2xl transition-all duration-200 flex items-center justify-center gap-2 border border-zinc-300/40 dark:border-zinc-700/40 cursor-pointer disabled:opacity-50"
        >
          ✨ Quick Demo Mode Login
        </button>

        <p className="text-center text-sm text-zinc-500 dark:text-zinc-400 mt-6">
          Don't have an account?{' '}
          <button
            onClick={() => onViewChange('signup')}
            className="text-brand-primary hover:underline font-medium focus:outline-none"
          >
            Sign Up
          </button>
        </p>
      </div>
    </div>
  );
}
