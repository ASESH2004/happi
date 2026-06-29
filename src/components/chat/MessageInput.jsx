import React, { useState, useRef, useEffect } from 'react';
import { useChat } from '../../context/ChatContext';
import { useTheme } from '../../context/ThemeContext';
import { Smile, Paperclip, Send, X, File, Image, Camera, User, FileText } from 'lucide-react';
import data from '@emoji-mart/data';
import Picker from '@emoji-mart/react';

export default function MessageInput() {
  const { sendMessage, setTypingState, activeChat } = useChat();
  const { isDark } = useTheme();
  const [text, setText] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [showAttach, setShowAttach] = useState(false);
  const [attachment, setAttachment] = useState(null); // { name, type, url }
  
  const typingTimeoutRef = useRef(null);
  const isTypingRef = useRef(false);
  const attachRef = useRef(null);
  const emojiRef = useRef(null);
  const inputRef = useRef(null);

  // Close dropdowns on outside clicks
  useEffect(() => {
    function handleOutsideClick(e) {
      if (attachRef.current && !attachRef.current.contains(e.target)) {
        setShowAttach(false);
      }
      if (emojiRef.current && !emojiRef.current.contains(e.target)) {
        setShowEmoji(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Auto-focus input when chat opens
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, [activeChat?.id]);

  const handleTextChange = (e) => {
    setText(e.target.value);

    // Typing state logic
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      setTypingState(true);
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      isTypingRef.current = false;
      setTypingState(false);
    }, 2500);
  };

  const handleSend = (e) => {
    if (e) e.preventDefault();
    if (!text.trim() && !attachment) return;

    // Send message through context
    sendMessage(text, attachment);
    
    // Reset state
    setText('');
    setAttachment(null);
    setShowEmoji(false);
    
    // Clear typing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    isTypingRef.current = false;
    setTypingState(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Add emoji to text field
  const handleEmojiSelect = (emoji) => {
    setText((prev) => prev + emoji.native);
  };

  // Set mock attachments to show feature richness
  const handleSelectMockAttachment = (type) => {
    setShowAttach(false);
    if (type === 'image') {
      setAttachment({
        name: 'mock_photo_verde.jpg',
        type: 'image',
        url: 'https://images.unsplash.com/photo-1579202673506-ca3ce28943ef?w=400'
      });
    } else if (type === 'document') {
      setAttachment({
        name: 'Whisper_Project_Brief.pdf',
        type: 'document',
        url: '#'
      });
    }
  };

  return (
    <div className="p-3 bg-zinc-50 dark:bg-zinc-900 border-t border-zinc-200/50 dark:border-zinc-800/40 relative z-20 transition-colors duration-300">
      
      {/* Attachment Preview Box */}
      {attachment && (
        <div className="mb-2 p-2.5 bg-zinc-200/50 dark:bg-zinc-800/60 rounded-2xl flex items-center justify-between border border-zinc-300/20 dark:border-zinc-700/20 animate-in slide-in-from-bottom duration-150">
          <div className="flex items-center gap-2.5 min-w-0">
            {attachment.type === 'image' ? (
              <img src={attachment.url} alt="Thumbnail" className="w-10 h-10 object-cover rounded-lg border border-white/20" />
            ) : (
              <div className="w-10 h-10 bg-brand-primary/10 rounded-lg flex items-center justify-center text-brand-primary">
                <FileText className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 truncate">{attachment.name}</p>
              <span className="text-[10px] text-zinc-400 dark:text-zinc-500 uppercase tracking-wide">{attachment.type} attachment loaded</span>
            </div>
          </div>
          <button 
            onClick={() => setAttachment(null)}
            className="p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/60 rounded-full transition-colors"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>
      )}

      {/* Main Input Form */}
      <form onSubmit={handleSend} className="flex items-center gap-2 relative">
        <div className="flex items-center gap-1.5">
          
          {/* Emoji Button */}
          <div ref={emojiRef} className="relative">
            <button
              type="button"
              onClick={() => setShowEmoji(!showEmoji)}
              className={`p-2.5 rounded-full transition-colors cursor-pointer ${
                showEmoji 
                  ? 'text-brand-primary bg-brand-primary/10' 
                  : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50'
              }`}
            >
              <Smile className="w-5.5 h-5.5" />
            </button>
            {showEmoji && (
              <div className="absolute bottom-14 left-0 z-50 shadow-premium border border-zinc-200/20 rounded-2xl overflow-hidden scale-90 md:scale-100 origin-bottom-left transition-all">
                <Picker
                  data={data}
                  onEmojiSelect={handleEmojiSelect}
                  theme={isDark ? 'dark' : 'light'}
                  previewPosition="none"
                  skinTonePosition="none"
                />
              </div>
            )}
          </div>

          {/* Attachment Button */}
          <div ref={attachRef} className="relative">
            <button
              type="button"
              onClick={() => setShowAttach(!showAttach)}
              className={`p-2.5 rounded-full transition-colors cursor-pointer ${
                showAttach 
                  ? 'text-brand-primary bg-brand-primary/10' 
                  : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50'
              }`}
            >
              <Paperclip className="w-5.5 h-5.5" />
            </button>

            {/* Mock Attachment Dropdown */}
            {showAttach && (
              <div className="absolute bottom-14 left-0 w-44 bg-white dark:bg-zinc-850 border border-zinc-200/50 dark:border-zinc-800/50 shadow-premium rounded-2xl p-1.5 z-50 flex flex-col gap-0.5 animate-in slide-in-from-bottom-2 duration-150">
                <button
                  type="button"
                  onClick={() => handleSelectMockAttachment('image')}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 rounded-xl transition-all cursor-pointer text-left"
                >
                  <Image className="w-4.5 h-4.5 text-blue-500" />
                  Photos & Videos
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectMockAttachment('document')}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 rounded-xl transition-all cursor-pointer text-left"
                >
                  <File className="w-4.5 h-4.5 text-purple-500" />
                  Document
                </button>
                <button
                  type="button"
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-zinc-400 dark:text-zinc-500 rounded-xl cursor-not-allowed text-left opacity-60"
                  disabled
                >
                  <Camera className="w-4.5 h-4.5 text-green-500" />
                  Camera (UI only)
                </button>
                <button
                  type="button"
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-zinc-400 dark:text-zinc-500 rounded-xl cursor-not-allowed text-left opacity-60"
                  disabled
                >
                  <User className="w-4.5 h-4.5 text-amber-500" />
                  Contact (UI only)
                </button>
              </div>
            )}
          </div>

        </div>

        {/* Text Input */}
        <input
          ref={inputRef}
          type="text"
          value={text}
          onChange={handleTextChange}
          onKeyDown={handleKeyDown}
          placeholder="Type a message"
          className="flex-1 px-4 py-2.5 bg-white dark:bg-zinc-950 border border-zinc-200/50 dark:border-zinc-800/50 rounded-2xl text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 outline-none text-sm focus:border-brand-primary/45 transition-colors"
        />

        {/* Send Button */}
        <button
          type="submit"
          disabled={!text.trim() && !attachment}
          className="p-2.5 bg-brand-primary hover:bg-brand-primary-dark text-white rounded-full transition-all duration-200 flex items-center justify-center shrink-0 shadow-sm cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed hover:scale-105 active:scale-95"
        >
          <Send className="w-5 h-5 translate-x-[1px] -translate-y-[0.5px]" />
        </button>
      </form>
    </div>
  );
}
