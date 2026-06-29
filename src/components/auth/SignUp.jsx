import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Mail, Lock, User, Image, AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import Logo from '../common/Logo';

export default function SignUp({ onViewChange }) {
  const { signUp, isDemoMode } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [avatarSeed, setAvatarSeed] = useState(() => Math.random().toString(36).substring(7));
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password || !displayName) {
      return setError('Please fill in all fields.');
    }
    if (password.length < 6) {
      return setError('Password must be at least 6 characters.');
    }

    setError('');
    setIsLoading(true);
    
    // Create photo URL using Dicebear
    const photoURL = `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(avatarSeed)}`;

    try {
      await signUp(email, password, displayName, photoURL);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to create account. Please check details.');
    } finally {
      setIsLoading(false);
    }
  };

  const rollAvatar = () => {
    setAvatarSeed(Math.random().toString(36).substring(7));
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
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Create Account</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1.5 text-center">
            {isDemoMode 
              ? "Running in offline Demo Mode. Accounts are saved locally." 
              : "Register and start chatting in real time."}
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3.5 bg-red-50 dark:bg-red-950/30 border border-red-200/50 dark:border-red-900/50 text-red-600 dark:text-red-400 rounded-2xl flex items-start gap-2.5 text-sm animate-shake">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Avatar Preview */}
          <div className="flex flex-col items-center gap-2 mb-4 bg-zinc-100/50 dark:bg-zinc-900/40 p-4 rounded-2xl border border-zinc-200/20 dark:border-zinc-800/20">
            <img
              src={`https://api.dicebear.com/7.x/adventurer/svg?seed=${avatarSeed}`}
              alt="Avatar Preview"
              className="w-16 h-16 rounded-full border-2 border-brand-primary bg-zinc-200 dark:bg-zinc-800"
            />
            <button
              type="button"
              onClick={rollAvatar}
              className="text-xs font-medium text-brand-primary hover:text-brand-primary-dark select-none"
            >
              🎲 Roll Random Avatar
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5 ml-1">
              Full Name
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-zinc-400 pointer-events-none">
                <User className="w-5 h-5" />
              </span>
              <input
                type="text"
                placeholder="Jane Doe"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-zinc-100/50 focus:bg-white dark:bg-zinc-900/50 dark:focus:bg-zinc-900 border border-transparent focus:border-brand-primary/40 dark:focus:border-brand-primary/40 rounded-2xl text-zinc-900 dark:text-zinc-100 outline-none transition-all duration-200 text-sm"
                required
              />
            </div>
          </div>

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
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5 ml-1">
              Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-zinc-400 pointer-events-none">
                <Lock className="w-5 h-5" />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Min. 6 characters"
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
              'Create Account'
            )}
          </button>
        </form>

        <p className="text-center text-sm text-zinc-500 dark:text-zinc-400 mt-6">
          Already have an account?{' '}
          <button
            onClick={() => onViewChange('login')}
            className="text-brand-primary hover:underline font-medium focus:outline-none"
          >
            Sign In
          </button>
        </p>
      </div>
    </div>
  );
}
