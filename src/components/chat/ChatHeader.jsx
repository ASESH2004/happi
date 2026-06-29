import React, { useState, useRef, useEffect } from 'react';
import { useChat } from '../../context/ChatContext';
import { useAuth } from '../../context/AuthContext';
import { Phone, Video, Search, MoreVertical, ArrowLeft, Trash2 } from 'lucide-react';

export default function ChatHeader() {
  const { currentUser } = useAuth();
  const { activeChat, selectChat, typingUsers, deleteChat } = useChat();
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [dropdownRef]);

  if (!activeChat || !activeChat.recipient) return null;

  const recipient = activeChat.recipient;
  const isTyping = typingUsers[activeChat.id]?.[recipient.uid];

  // Format presence status
  const getPresenceText = () => {
    if (isTyping) {
      return <span className="text-brand-primary font-medium animate-pulse">typing...</span>;
    }
    if (recipient.online) {
      return <span className="text-brand-primary font-medium">online</span>;
    }
    
    // Format Last Seen
    if (!recipient.lastSeen) return 'offline';
    try {
      let date;
      if (typeof recipient.lastSeen.toDate === 'function') {
        date = recipient.lastSeen.toDate();
      } else {
        date = new Date(recipient.lastSeen);
      }
      
      if (isNaN(date.getTime())) return 'offline';
      
      const today = new Date();
      const yesterday = new Date(Date.now() - 86400000);
      
      const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      
      if (date.toDateString() === today.toDateString()) {
        return `last seen today at ${timeStr}`;
      }
      if (date.toDateString() === yesterday.toDateString()) {
        return `last seen yesterday at ${timeStr}`;
      }
      
      const dateStr = date.toLocaleDateString([], { month: 'short', day: 'numeric' });
      return `last seen on ${dateStr} at ${timeStr}`;
    } catch (e) {
      return 'offline';
    }
  };

  return (
    <div className="h-16 shrink-0 flex items-center justify-between px-4 bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border-b border-zinc-200/50 dark:border-zinc-800/30 select-none transition-colors duration-300 z-30">
      
      {/* User profile section */}
      <div className="flex items-center gap-3 min-w-0">
        
        {/* Mobile Back Button */}
        <button
          onClick={() => selectChat(null)}
          className="md:hidden p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full text-zinc-500 dark:text-zinc-400 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        {/* Profile Image & online dot */}
        <div className="relative shrink-0">
          <img
            src={recipient.photoURL}
            alt={recipient.displayName}
            className="w-10 h-10 rounded-full border border-zinc-200/50 dark:border-zinc-800 bg-zinc-200 dark:bg-zinc-800 object-cover"
          />
          {recipient.online && !isTyping && (
            <span className="absolute bottom-0 right-0 w-3 h-3 bg-brand-primary border-2 border-white dark:border-zinc-900 rounded-full"></span>
          )}
        </div>

        {/* Text descriptions */}
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 truncate leading-snug">
            {recipient.displayName}
          </h3>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
            {getPresenceText()}
          </p>
        </div>
      </div>

      {/* Header controls (UI mockup) */}
      <div className="flex items-center gap-2">
        <button 
          className="p-2 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-brand-primary transition-colors cursor-not-allowed opacity-50"
          title="Video Call (UI only)"
          disabled
        >
          <Video className="w-4.5 h-4.5" />
        </button>
        <button 
          className="p-2 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-brand-primary transition-colors cursor-not-allowed opacity-50"
          title="Voice Call (UI only)"
          disabled
        >
          <Phone className="w-4.5 h-4.5" />
        </button>
        <div className="h-5 w-[1px] bg-zinc-200 dark:bg-zinc-800 mx-1"></div>
        <button 
          className="p-2 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-brand-primary transition-colors cursor-not-allowed opacity-70"
          title="Search chat"
          disabled
        >
          <Search className="w-4.5 h-4.5" />
        </button>
        <div className="relative" ref={dropdownRef}>
          <button 
            onClick={() => setShowDropdown(!showDropdown)}
            className="p-2 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-brand-primary transition-colors cursor-pointer"
            title="More options"
          >
            <MoreVertical className="w-4.5 h-4.5" />
          </button>
          
          {showDropdown && (
            <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-zinc-800 border border-zinc-200/50 dark:border-zinc-700/50 rounded-xl shadow-premium overflow-hidden z-50 py-1 animate-in slide-in-from-top-2 duration-150">
              <button
                onClick={() => {
                  deleteChat(activeChat.id);
                  setShowDropdown(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors cursor-pointer text-left font-medium"
              >
                <Trash2 className="w-4 h-4" />
                Delete Chat
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
