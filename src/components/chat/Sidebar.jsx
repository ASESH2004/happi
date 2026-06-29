import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { useTheme } from '../../context/ThemeContext';
import { Search, MessageSquarePlus, Sun, Moon, Settings, MessageSquareDashed, Trash2 } from 'lucide-react';
import ProfileModal from '../profile/ProfileModal';
import NewChatModal from './NewChatModal';

export default function Sidebar() {
  const { currentUser } = useAuth();
  const { chats, activeChat, selectChat, typingUsers, searchUsers, createChat, deleteContactLocally } = useChat();
  const { isDark, toggleTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNewChatOpen, setIsNewChatOpen] = useState(false);
  
  const [contactResults, setContactResults] = useState([]);
  const [isSearchingContacts, setIsSearchingContacts] = useState(false);

  // Fetch contacts if searching, or if user has no chats yet
  React.useEffect(() => {
    if (searchQuery.trim() || chats.length === 0) {
      setIsSearchingContacts(true);
      const delay = setTimeout(async () => {
        try {
          const users = await searchUsers(searchQuery);
          // Don't show users we already have a chat with in the "Contacts" section
          const chatParticipantIds = new Set(chats.flatMap(c => c.participants));
          const newContacts = users.filter(u => !chatParticipantIds.has(u.uid));
          setContactResults(newContacts);
        } catch (e) {
          console.error(e);
        } finally {
          setIsSearchingContacts(false);
        }
      }, 300);
      return () => clearTimeout(delay);
    } else {
      setContactResults([]);
    }
  }, [searchQuery, chats, searchUsers]);

  // Filter conversations
  const filteredChats = chats.filter((chat) => {
    const name = chat.recipient?.displayName || '';
    const email = chat.recipient?.email || '';
    const lastMsgText = chat.lastMessage?.text || '';
    const query = searchQuery.toLowerCase();
    return (
      name.toLowerCase().includes(query) ||
      email.toLowerCase().includes(query) ||
      lastMsgText.toLowerCase().includes(query)
    );
  });

  const formatLastMessageTime = (timeStr) => {
    if (!timeStr) return '';
    try {
      let date;
      if (typeof timeStr.toDate === 'function') {
        date = timeStr.toDate();
      } else {
        date = new Date(timeStr);
      }
      
      if (isNaN(date.getTime())) return '';
      
      const today = new Date();
      if (date.toDateString() === today.toDateString()) {
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    } catch (e) {
      return '';
    }
  };

  return (
    <div className="w-full md:w-80 lg:w-96 flex flex-col h-full bg-white dark:bg-brand-dark-sidebar border-r border-zinc-200/60 dark:border-zinc-800/40 select-none transition-colors duration-300">
      {/* Sidebar Header */}
      <div className="h-16 shrink-0 flex justify-between items-center px-4 bg-zinc-50/70 dark:bg-zinc-900/40 backdrop-blur-md border-b border-zinc-200/50 dark:border-zinc-800/30">
        <button
          onClick={() => setIsProfileOpen(true)}
          className="flex items-center gap-3 text-left focus:outline-none cursor-pointer group"
        >
          <img
            src={currentUser?.photoURL}
            alt="Profile"
            className="w-10 h-10 rounded-full border border-zinc-200/50 dark:border-zinc-800 bg-zinc-200 dark:bg-zinc-800 group-hover:scale-105 active:scale-95 transition-transform"
          />
          <div className="hidden lg:block min-w-0 max-w-[120px]">
            <h4 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 truncate leading-snug group-hover:text-brand-primary">
              {currentUser?.displayName}
            </h4>
            <span className="text-[10px] text-zinc-400 dark:text-zinc-500 truncate block">
              {currentUser?.status || 'Online'}
            </span>
          </div>
        </button>

        {/* Action icons */}
        <div className="flex items-center gap-1">
          <button
            onClick={toggleTheme}
            className="p-2 rounded-full hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50 text-zinc-500 dark:text-zinc-400 hover:text-brand-primary transition-colors cursor-pointer"
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          
          <button
            onClick={() => setIsNewChatOpen(true)}
            className="p-2 rounded-full hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50 text-zinc-500 dark:text-zinc-400 hover:text-brand-primary transition-colors cursor-pointer"
            title="New Chat"
          >
            <MessageSquarePlus className="w-5 h-5" />
          </button>

          <button
            onClick={() => setIsProfileOpen(true)}
            className="p-2 rounded-full hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50 text-zinc-500 dark:text-zinc-400 hover:text-brand-primary transition-colors cursor-pointer"
            title="Profile Settings"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Search Input */}
      <div className="p-3 shrink-0">
        <div className="relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400 pointer-events-none">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search or start new chat"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-zinc-100 dark:bg-zinc-900 border border-transparent focus:border-brand-primary/30 dark:focus:border-brand-primary/30 rounded-xl text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 outline-none text-sm transition-all duration-200"
          />
        </div>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto space-y-1 px-2 pb-4">
        {/* Render existing chats */}
        {filteredChats.length > 0 && (
          <div className="mb-4">
            {searchQuery && <div className="px-3 py-2 text-xs font-semibold text-zinc-500 uppercase tracking-wider">Chats</div>}
            {filteredChats.map((chat) => {
              const recipient = chat.recipient;
              if (!recipient) return null;

              const isSelected = activeChat?.id === chat.id;
              const isTyping = typingUsers[chat.id]?.[recipient.uid];
              const unreadCount = chat.unreadCount?.[currentUser?.uid] || 0;
              const lastMsg = chat.lastMessage;

              return (
                <button
                  key={chat.id}
                  onClick={() => selectChat(chat)}
                  className={`w-full flex items-center gap-3 p-3 rounded-2xl text-left transition-all duration-250 cursor-pointer ${
                    isSelected
                      ? 'bg-brand-primary/10 dark:bg-brand-primary/15 border-l-4 border-brand-primary pl-2 text-zinc-950 dark:text-white'
                      : 'hover:bg-zinc-100/60 dark:hover:bg-zinc-800/20 border-l-4 border-transparent text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  {/* Avatar with Presence Indicator */}
                  <div className="relative shrink-0 select-none">
                    <img
                      src={recipient.photoURL}
                      alt={recipient.displayName}
                      className="w-12 h-12 rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800 object-cover"
                    />
                    {recipient.online && (
                      <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-brand-primary border-2 border-white dark:border-brand-dark-sidebar rounded-full shadow-sm animate-pulse-subtle"></span>
                    )}
                  </div>

                  {/* Message Meta */}
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline mb-0.5">
                      <h4 className="font-semibold text-zinc-800 dark:text-zinc-200 text-sm truncate">
                        {recipient.displayName}
                      </h4>
                      <span className="text-[10px] text-zinc-400 dark:text-zinc-500 shrink-0 font-medium ml-1">
                        {formatLastMessageTime(lastMsg?.timestamp)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-1 text-xs">
                      {isTyping ? (
                        <span className="text-brand-primary font-medium truncate animate-pulse">
                          typing...
                        </span>
                      ) : (
                        <p className="text-zinc-500 dark:text-zinc-400 truncate flex-1 min-w-0">
                          {lastMsg ? (
                            <>
                              {lastMsg.senderId === currentUser?.uid && (
                                <span className="font-medium text-zinc-400 dark:text-zinc-500 mr-1">
                                  You:
                                </span>
                              )}
                              {lastMsg.text}
                            </>
                          ) : (
                            <span className="italic text-zinc-400">No messages yet</span>
                          )}
                        </p>
                      )}

                      {/* Unread badge */}
                      {unreadCount > 0 && (
                        <span className="min-w-5 h-5 px-1.5 flex items-center justify-center bg-brand-primary text-white text-[10px] font-bold rounded-full shadow-sm shrink-0">
                          {unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Render suggested contacts if no chats or searching */}
        {contactResults.length > 0 && (
          <div className="mb-4">
            <div className="px-3 py-2 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
              {searchQuery ? 'Global Search (Add People)' : 'Add People (Suggested)'}
            </div>
            {contactResults.map((user) => (
              <div
                key={user.uid}
                className="w-full flex items-center justify-between p-3 hover:bg-zinc-100/60 dark:hover:bg-zinc-800/20 rounded-2xl transition-all duration-250 border-l-4 border-transparent group"
              >
                {/* Clickable user info area */}
                <button
                  onClick={async () => {
                    try {
                      await createChat(user);
                      setSearchQuery('');
                    } catch (e) {
                      console.error(e);
                    }
                  }}
                  className="flex flex-1 items-center gap-3 cursor-pointer text-left min-w-0"
                >
                  <div className="relative shrink-0 select-none">
                    <img
                      src={user.photoURL}
                      alt={user.displayName}
                      className="w-10 h-10 rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800 object-cover"
                    />
                    {user.online && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 bg-brand-primary border-2 border-white dark:border-brand-dark-sidebar rounded-full shadow-sm"></span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-zinc-800 dark:text-zinc-200 text-sm truncate group-hover:text-brand-primary transition-colors">
                      {user.displayName}
                    </h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">{user.status || user.email}</p>
                  </div>
                </button>

                {/* Delete button on the right */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteContactLocally(user.uid);
                    setContactResults(prev => prev.filter(c => c.uid !== user.uid));
                  }}
                  className="p-2 ml-2 rounded-full hover:bg-red-50 dark:hover:bg-red-500/10 text-zinc-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all focus:opacity-100 shrink-0"
                  title="Remove contact"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {filteredChats.length === 0 && contactResults.length === 0 && !isSearchingContacts && (
          <div className="flex flex-col items-center justify-center h-48 text-center text-zinc-400 dark:text-zinc-500 px-4 mt-8">
            <MessageSquareDashed className="w-12 h-12 mb-3 text-zinc-300 dark:text-zinc-700" />
            <p className="text-sm font-medium">No results found</p>
            <p className="text-xs text-zinc-400 dark:text-zinc-600 mt-1">Try a different search term</p>
          </div>
        )}
      </div>

      {/* Modals */}
      <ProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />
      <NewChatModal isOpen={isNewChatOpen} onClose={() => setIsNewChatOpen(false)} />
    </div>
  );
}
