import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ChatProvider, useChat } from './context/ChatContext';
import { usePresence } from './hooks/usePresence';
import Login from './components/auth/Login';
import SignUp from './components/auth/SignUp';
import Sidebar from './components/chat/Sidebar';
import ChatArea from './components/chat/ChatArea';

function Dashboard() {
  // Active presence heartbeat updates for the current user
  usePresence();
  
  const { activeChat } = useChat();

  return (
    <div className="flex h-[100dvh] w-screen overflow-hidden bg-zinc-100 dark:bg-brand-dark-bg transition-colors duration-300">
      
      {/* Left panel: Sidebar (Conversations, Profile, Tools) */}
      <div className={`h-full ${activeChat ? 'hidden md:flex' : 'flex'} w-full md:w-auto shrink-0`}>
        <Sidebar />
      </div>

      {/* Right panel: Chat Area (Messages lists and inputs) */}
      <div className={`h-full flex-1 ${activeChat ? 'flex' : 'hidden md:flex'}`}>
        <ChatArea />
      </div>
    </div>
  );
}

function AppContent() {
  const { currentUser } = useAuth();
  const [authView, setAuthView] = useState('login'); // 'login' | 'signup'

  if (!currentUser) {
    if (authView === 'signup') {
      return <SignUp onViewChange={setAuthView} />;
    }
    return <Login onViewChange={setAuthView} />;
  }

  return (
    <ChatProvider>
      <Dashboard />
    </ChatProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}
