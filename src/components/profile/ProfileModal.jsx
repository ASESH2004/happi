import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { X, Camera, LogOut, Loader2, Info, User, ShieldAlert } from 'lucide-react';

export default function ProfileModal({ isOpen, onClose }) {
  const { currentUser, updateProfile, logout, isDemoMode } = useAuth();
  const [displayName, setDisplayName] = useState(currentUser?.displayName || '');
  const [status, setStatus] = useState(currentUser?.status || '');
  const [avatarSeed, setAvatarSeed] = useState(() => {
    // Extract seed from Dicebear url if possible, or randomize
    if (currentUser?.photoURL?.includes('seed=')) {
      const match = currentUser.photoURL.match(/seed=([^&]+)/);
      return match ? decodeURIComponent(match[1]) : 'verde';
    }
    return 'verde';
  });
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    if (!displayName.trim()) {
      return setError('Name cannot be empty.');
    }

    setIsUpdating(true);
    setError('');
    setSuccess(false);

    try {
      const photoURL = `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(avatarSeed)}`;
      await updateProfile(displayName, photoURL, status);
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onClose();
      }, 1000);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to update profile.');
    } finally {
      setIsUpdating(false);
    }
  };

  const rollAvatar = () => {
    setAvatarSeed(Math.random().toString(36).substring(7));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-zinc-950/40 dark:bg-zinc-950/70 backdrop-blur-sm"
        onClick={onClose}
      ></div>

      {/* Modal Container */}
      <div className="w-full max-w-md glass-effect border border-zinc-200/50 dark:border-zinc-800/40 rounded-3xl p-6 shadow-premium dark:shadow-none relative z-10 transition-all duration-300 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">Profile Settings</h3>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50 text-zinc-500 dark:text-zinc-400 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200/50 dark:border-red-900/50 text-red-600 dark:text-red-400 rounded-xl flex items-center gap-2 text-sm">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-4 p-3 bg-brand-primary/10 border border-brand-primary/20 text-brand-primary-dark dark:text-brand-primary-light rounded-xl text-center text-sm font-medium">
            Profile updated successfully!
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-5">
          {/* Avatar Edit */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative group">
              <img
                src={`https://api.dicebear.com/7.x/adventurer/svg?seed=${avatarSeed}`}
                alt="Avatar"
                className="w-24 h-24 rounded-full border-4 border-brand-primary bg-zinc-100 dark:bg-zinc-800 shadow-md object-cover"
              />
              <button
                type="button"
                onClick={rollAvatar}
                className="absolute bottom-0 right-0 p-2 bg-brand-primary hover:bg-brand-primary-dark text-white rounded-full shadow hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer"
                title="Change Avatar"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Click camera to roll a random avatar</p>
          </div>

          {/* Name Field */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5 ml-1">
              Your Name
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-zinc-400 pointer-events-none">
                <User className="w-4.5 h-4.5" />
              </span>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-zinc-100/50 focus:bg-white dark:bg-zinc-900/50 dark:focus:bg-zinc-900 border border-transparent focus:border-brand-primary/30 dark:focus:border-brand-primary/30 rounded-xl text-zinc-900 dark:text-zinc-100 outline-none transition-all duration-200 text-sm"
                required
              />
            </div>
          </div>

          {/* Bio Field */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5 ml-1">
              Status Bio
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-zinc-400 pointer-events-none">
                <Info className="w-4.5 h-4.5" />
              </span>
              <input
                type="text"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-zinc-100/50 focus:bg-white dark:bg-zinc-900/50 dark:focus:bg-zinc-900 border border-transparent focus:border-brand-primary/30 dark:focus:border-brand-primary/30 rounded-xl text-zinc-900 dark:text-zinc-100 outline-none transition-all duration-200 text-sm"
              />
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-3 pt-3 border-t border-zinc-200/50 dark:border-zinc-800/40">
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/20 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 font-medium rounded-xl text-sm transition-colors duration-200 flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Log Out
            </button>
            <button
              type="submit"
              disabled={isUpdating}
              className="flex-1 py-2.5 bg-brand-primary hover:bg-brand-primary-dark text-white font-medium rounded-xl text-sm transition-colors duration-200 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isUpdating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                'Save Changes'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
