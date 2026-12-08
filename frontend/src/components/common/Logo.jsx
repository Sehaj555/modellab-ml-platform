import React from 'react';

// Cosmic ModelLab emblem: luminous four-point star with electric lime core
export const Logo = ({ size = 28 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    role="img"
    aria-label="ModelLab logo"
    style={{ flexShrink: 0, verticalAlign: 'middle' }}
  >
    <defs>
      <linearGradient id="ml-star-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#C4B5FD" />
        <stop offset="55%" stopColor="#A78BFA" />
        <stop offset="100%" stopColor="#6EE7E0" />
      </linearGradient>
    </defs>
    <rect
      width="32"
      height="32"
      rx="9"
      fill="#11131E"
      stroke="rgba(167,139,250,0.32)"
      strokeWidth="1"
    />
    <path
      d="M16 5.2L18.9 13.1L26.8 16L18.9 18.9L16 26.8L13.1 18.9L5.2 16L13.1 13.1Z"
      fill="url(#ml-star-grad)"
    />
    <circle cx="16" cy="16" r="2.2" fill="#B7FF4A" />
  </svg>
);
