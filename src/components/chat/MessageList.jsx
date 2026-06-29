import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { Loader2, ArrowDown, FileText } from 'lucide-react';

export default function MessageList() {
  const { currentUser } = useAuth();
  const { messages, loadingMessages, loadMoreMessages, hasMoreMessages } = useChat();
  const containerRef = useRef(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [isPrevLoading, setIsPrevLoading] = useState(false);
  const scrollHeightRef = useRef(0);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (containerRef.current) {
      const container = containerRef.current;
      // If we were already near the bottom, scroll to bottom
      const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 200;
      
      if (isNearBottom || messages.length <= 25) {
        container.scrollTop = container.scrollHeight;
      }
    }
  }, [messages]);

  // Monitor scroll for scroll-to-bottom button and infinite scroll trigger
  const handleScroll = async () => {
    if (!containerRef.current) return;
    const container = containerRef.current;

    // Show scroll button if scrolled up
    setShowScrollBtn(container.scrollHeight - container.scrollTop - container.clientHeight > 400);

    // Infinite scroll trigger: when hitting the top
    if (container.scrollTop < 50 && hasMoreMessages && !loadingMessages && !isPrevLoading) {
      setIsPrevLoading(true);
      // Save scroll height to restore scroll anchor later
      scrollHeightRef.current = container.scrollHeight;
      
      await loadMoreMessages();
      
      // Restore scroll height anchor
      setTimeout(() => {
        if (containerRef.current) {
          containerRef.current.scrollTop = containerRef.current.scrollHeight - scrollHeightRef.current;
        }
        setIsPrevLoading(false);
      }, 50);
    }
  };

  const scrollToBottom = () => {
    if (containerRef.current) {
      containerRef.current.scrollTo({
        top: containerRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  };

  // Helper: Format message time
  const formatTime = (timeStr) => {
    if (!timeStr) return '';
    try {
      let date;
      if (typeof timeStr.toDate === 'function') {
        date = timeStr.toDate();
      } else {
        date = new Date(timeStr);
      }
      if (isNaN(date.getTime())) return '';
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '';
    }
  };

  // Helper: Group messages by date
  const groupMessagesByDate = () => {
    const groups = {};
    messages.forEach((msg) => {
      if (!msg.timestamp) return;
      
      let date;
      if (typeof msg.timestamp.toDate === 'function') {
        date = msg.timestamp.toDate();
      } else {
        date = new Date(msg.timestamp);
      }
      
      if (isNaN(date.getTime())) return;
      
      const dateStr = date.toDateString();
      if (!groups[dateStr]) {
        groups[dateStr] = [];
      }
      groups[dateStr].push(msg);
    });
    return groups;
  };

  const getDayLabel = (dateStr) => {
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    if (dateStr === today) return 'Today';
    if (dateStr === yesterday) return 'Yesterday';
    
    // Normal date format
    const date = new Date(dateStr);
    return date.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
  };

  const messageGroups = groupMessagesByDate();

  // Tick receipt icon builder
  const renderStatusTicks = (status) => {
    if (status === 'sent') {
      return (
        <svg viewBox="0 0 16 15" width="16" height="15" className="fill-zinc-400">
          <path d="M10.91 3.316l-.778-.767-5.07 5.021-2.29-2.27-.777.767 3.067 3.04z" />
        </svg>
      );
    }
    if (status === 'delivered') {
      return (
        <svg viewBox="0 0 16 15" width="16" height="15" className="fill-zinc-400">
          <path d="M15.01 3.316l-.778-.767-5.07 5.021-2.29-2.27-.777.767 3.067 3.04zm-4.1 0l-.778-.767-5.07 5.021-2.29-2.27-.777.767 3.067 3.04z" />
        </svg>
      );
    }
    if (status === 'read') {
      return (
        <svg viewBox="0 0 16 15" width="16" height="15" className="fill-brand-primary">
          <path d="M15.01 3.316l-.778-.767-5.07 5.021-2.29-2.27-.777.767 3.067 3.04zm-4.1 0l-.778-.767-5.07 5.021-2.29-2.27-.777.767 3.067 3.04z" />
        </svg>
      );
    }
    return null;
  };

  return (
    <div className="flex-1 relative flex flex-col min-h-0 bg-zinc-100 dark:bg-brand-dark-chat">
      {/* Background Chat Pattern overlay */}
      <div className="absolute inset-0 chat-pattern-light dark:chat-pattern-dark pointer-events-none opacity-80 z-0"></div>

      {/* Scrollable Container */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 py-6 space-y-6 relative z-10"
      >
        {/* Loading Spinner for history */}
        {loadingMessages && (
          <div className="flex justify-center items-center py-2">
            <Loader2 className="w-6 h-6 animate-spin text-brand-primary" />
          </div>
        )}

        {/* Message bubbles grouped by date */}
        {Object.entries(messageGroups).map(([dateStr, msgs]) => (
          <div key={dateStr} className="space-y-4">
            {/* Date Tag */}
            <div className="flex justify-center select-none">
              <span className="px-3 py-1 bg-white/70 dark:bg-zinc-800/80 backdrop-blur border border-zinc-200/20 dark:border-zinc-700/20 text-zinc-500 dark:text-zinc-400 text-[11px] font-semibold tracking-wide rounded-full shadow-sm">
                {getDayLabel(dateStr)}
              </span>
            </div>

            {/* Messages */}
            {msgs.map((msg) => {
              if (msg.senderId === 'system') {
                return null;
              }

              const isOutgoing = msg.senderId === currentUser?.uid;

              return (
                <div
                  key={msg.id}
                  className={`flex ${isOutgoing ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-150`}
                >
                  <div
                    className={`max-w-[85%] md:max-w-[70%] rounded-2xl px-4 py-2.5 shadow-premium text-sm relative group transition-all duration-200 ${
                      isOutgoing
                        ? 'bg-brand-primary text-white rounded-tr-none'
                        : 'bg-white dark:bg-zinc-800/90 text-zinc-800 dark:text-zinc-200 rounded-tl-none border border-zinc-200/20 dark:border-zinc-700/10'
                    }`}
                  >
                    {/* Attachment rendering */}
                    {msg.attachment && (
                      <div className="mb-2 max-w-xs rounded-xl overflow-hidden bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10">
                        {msg.attachment.type === 'image' ? (
                          <img
                            src={msg.attachment.url}
                            alt={msg.attachment.name}
                            className="w-full h-auto object-cover max-h-60"
                          />
                        ) : (
                          <div className="p-3 flex items-center gap-3">
                            <FileText className={`w-8 h-8 shrink-0 ${isOutgoing ? 'text-white' : 'text-brand-primary'}`} />
                            <div className="min-w-0 flex-1">
                              <p className={`text-xs font-semibold truncate ${isOutgoing ? 'text-white' : 'text-zinc-800 dark:text-zinc-200'}`}>
                                {msg.attachment.name}
                              </p>
                              <span className="text-[10px] text-zinc-400">File Attachment</span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Message Text */}
                    <p className="leading-relaxed break-words whitespace-pre-wrap">{msg.text}</p>

                    {/* Metadata Footer */}
                    <div className="flex items-center justify-end gap-1.5 mt-1 select-none text-[10px] float-right ml-4 -mr-1 -mb-1 opacity-70">
                      <span className={`${isOutgoing ? 'text-zinc-100/90' : 'text-zinc-400 dark:text-zinc-500'} font-medium`}>
                        {formatTime(msg.timestamp)}
                      </span>
                      {isOutgoing && renderStatusTicks(msg.status)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Floating Scroll to Bottom button */}
      {showScrollBtn && (
        <button
          onClick={scrollToBottom}
          className="absolute bottom-5 right-5 p-2 bg-white dark:bg-zinc-850 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-200 rounded-full shadow-lg border border-zinc-200/50 dark:border-zinc-700/50 hover:scale-105 active:scale-95 transition-all duration-200 z-20 cursor-pointer"
        >
          <ArrowDown className="w-5 h-5 animate-bounce-subtle" />
        </button>
      )}
    </div>
  );
}
