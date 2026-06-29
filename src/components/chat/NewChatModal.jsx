import React, { useState, useEffect } from 'react';
import { useChat } from '../../context/ChatContext';
import { Search, X, UserPlus, Loader2, MessageSquare } from 'lucide-react';

export default function NewChatModal({ isOpen, onClose }) {
  const { searchUsers, createChat } = useChat();
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    const delayDebounce = setTimeout(async () => {
      setIsLoading(true);
      try {
        const users = await searchUsers(searchTerm);
        setResults(users);
        setHasSearched(true);
      } catch (err) {
        console.error('Error searching:', err);
      } finally {
        setIsLoading(false);
      }
    }, 450); // Debounce typing

    return () => clearTimeout(delayDebounce);
  }, [searchTerm]);

  if (!isOpen) return null;

  const handleSelectUser = async (user) => {
    setIsLoading(true);
    try {
      await createChat(user);
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-zinc-950/40 dark:bg-zinc-950/70 backdrop-blur-sm"
        onClick={onClose}
      ></div>

      {/* Modal Box */}
      <div className="w-full max-w-md glass-effect border border-zinc-200/50 dark:border-zinc-800/40 rounded-3xl p-6 shadow-premium dark:shadow-none relative z-10 transition-all duration-300 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center mb-5">
          <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">Start New Chat</h3>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50 text-zinc-500 dark:text-zinc-400 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search input */}
        <div className="relative mb-5">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-zinc-400 pointer-events-none">
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Search className="w-5 h-5" />
            )}
          </span>
          <input
            type="text"
            placeholder="Search by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-zinc-100/60 focus:bg-white dark:bg-zinc-900/60 dark:focus:bg-zinc-900 border border-transparent focus:border-brand-primary/30 dark:focus:border-brand-primary/30 rounded-2xl text-zinc-900 dark:text-zinc-100 outline-none transition-all duration-200 text-sm"
          />
        </div>

        {/* Results Container */}
        <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
          {results.length > 0 ? (
            results.map((user) => (
              <button
                key={user.uid}
                onClick={() => handleSelectUser(user)}
                className="w-full flex items-center gap-3 p-3 hover:bg-zinc-100/80 dark:hover:bg-zinc-800/40 rounded-2xl text-left transition-all duration-250 cursor-pointer group"
              >
                <div className="relative shrink-0">
                  <img
                    src={user.photoURL}
                    alt={user.displayName}
                    className="w-11 h-11 rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-200 dark:bg-zinc-800"
                  />
                  {user.online && (
                    <span className="absolute bottom-0 right-0 w-3 h-3 bg-brand-primary border-2 border-white dark:border-zinc-900 rounded-full"></span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-zinc-800 dark:text-zinc-200 truncate group-hover:text-brand-primary transition-colors text-sm">
                    {user.displayName}
                  </h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">{user.status || user.email}</p>
                </div>
                <div className="shrink-0 text-brand-primary opacity-0 group-hover:opacity-100 transition-opacity">
                  <MessageSquare className="w-5 h-5" />
                </div>
              </button>
            ))
          ) : hasSearched ? (
            <div className="text-center py-8 text-zinc-500 dark:text-zinc-400">
              <p className="text-sm">No users found matching "{searchTerm}"</p>
            </div>
          ) : (
            <div className="text-center py-8 text-zinc-500 dark:text-zinc-400">
              <p className="text-xs">Type a contact's name or email to begin</p>
              {/* Hint */}
              <div className="mt-4 p-3 bg-zinc-100/50 dark:bg-zinc-900/30 rounded-2xl text-left border border-zinc-200/10 text-[11px] text-zinc-400 leading-relaxed">
                <strong>Demo contacts available to message:</strong>
                <ul className="list-disc pl-4 mt-1 space-y-0.5">
                  <li>sarah (Sarah Connor)</li>
                  <li>alex (Alex Mercer)</li>
                  <li>david (David Attenborough)</li>
                  <li>maya (Maya Lin)</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
