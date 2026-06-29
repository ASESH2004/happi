import React from 'react';
import { useChat } from '../../context/ChatContext';
import ChatHeader from './ChatHeader';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import { Lock, MessageSquareCode, ShieldCheck } from 'lucide-react';
import Logo from '../common/Logo';

export default function ChatArea() {
  const { activeChat } = useChat();

  if (!activeChat) {
    // Empty state screen
    return (
      <div className="hidden md:flex flex-1 flex-col items-center justify-center bg-zinc-50 dark:bg-brand-dark-chat p-8 relative transition-colors duration-300">
        {/* Background graphic */}
        <div className="absolute inset-0 chat-pattern-light dark:chat-pattern-dark pointer-events-none opacity-40"></div>

        <div className="max-w-md text-center flex flex-col items-center relative z-10 animate-in fade-in zoom-in-95 duration-300">
          
          {/* Logo illustration */}
          <div className="w-24 h-24 bg-brand-primary/10 dark:bg-brand-primary/20 rounded-3xl flex items-center justify-center p-5 mb-6 shadow-premium hover:rotate-6 transition-transform">
            <Logo className="w-full h-full" />
          </div>

          <h2 className="text-2xl font-bold text-zinc-800 dark:text-zinc-100">Happi for Web</h2>
          
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-2.5 leading-relaxed max-w-sm">
            Send and receive messages in real time. Choose an existing conversation or search for a contact to start chatting.
          </p>

          <div className="mt-8 flex items-center gap-2.5 px-4 py-2 bg-white/70 dark:bg-zinc-900/60 border border-zinc-200/50 dark:border-zinc-800/40 rounded-2xl shadow-sm text-xs text-zinc-500 dark:text-zinc-400">
            <ShieldCheck className="w-4.5 h-4.5 text-brand-primary" />
            <span>Runs fully in Firebase or client-simulated Demo Mode.</span>
          </div>
        </div>

        {/* Lock footer */}
        <div className="absolute bottom-6 flex items-center gap-1 text-[11px] font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider select-none">
          <Lock className="w-3.5 h-3.5" />
          <span>End-to-end encrypted</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-zinc-50 dark:bg-brand-dark-chat relative transition-colors duration-300">
      <ChatHeader />
      <MessageList />
      <MessageInput />
    </div>
  );
}
