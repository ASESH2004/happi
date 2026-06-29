import React from 'react';

export default function Logo({ className = '' }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className={className}>
      <defs>
        <linearGradient id="bubbleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#00d29d" />
          <stop offset="100%" stopColor="#00a884" />
        </linearGradient>
        <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#000000" floodOpacity="0.1" />
        </filter>
      </defs>
      <circle cx="12" cy="12" r="11" fill="#ffffff" filter="url(#shadow)" />
      <path d="M12 2C6.48 2 2 6.48 2 12c0 2.09.64 4.03 1.74 5.64L2.5 21.5l3.99-1.21c1.62.99 3.52 1.71 5.51 1.71 5.52 0 10-4.48 10-10S17.52 2 12 2zm1 14h-2v-2h2v2zm0-4h-2V7h2v5z" fill="url(#bubbleGrad)" transform="translate(1, 1) scale(0.9)" />
    </svg>
  );
}
