import React from 'react';

// Mark: a loss curve settling into its minimum, rendered in scientific indigo and cyan.
export const Logo = ({ size = 28, animated = false }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    role="img"
    aria-label="modellab logo"
    style={{ flexShrink: 0, verticalAlign: 'middle' }}
  >
    <defs>
      <linearGradient id="ml-logo-bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#4F46E5" />
        <stop offset="100%" stopColor="#2563EB" />
      </linearGradient>
    </defs>
    <rect width="32" height="32" rx="8" fill="url(#ml-logo-bg)" />
    <path
      className={animated ? 'logo-draw' : undefined}
      d="M6 9C11 9 12 22 20 22H26"
      pathLength="1"
      fill="none"
      stroke="#FFFFFF"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <circle
      className={animated ? 'logo-dot' : undefined}
      cx="20"
      cy="22"
      r="3.2"
      fill="#38BDF8"
      stroke="#FFFFFF"
      strokeWidth="1.5"
    />
  </svg>
);
