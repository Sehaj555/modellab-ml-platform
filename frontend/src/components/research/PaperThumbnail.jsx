import React, { useId } from 'react';

/**
 * Curated dark-cosmic procedural academic cover art for Research Library papers.
 * Deterministic per paper ID so each paper feels distinctive without visual clutter.
 */
export const PaperThumbnail = ({ seed = 1, width = 76, height = 60, radius = 12 }) => {
  const uid = useId().replace(/:/g, '');
  const variant = Math.abs(Number(seed) || 0) % 4;

  return (
    <div
      style={{
        width,
        height,
        borderRadius: radius,
        overflow: 'hidden',
        flexShrink: 0,
        border: '1px solid rgba(167, 139, 250, 0.22)',
        background: '#0D1020',
        position: 'relative',
      }}
    >
      <svg
        viewBox="0 0 160 128"
        preserveAspectRatio="xMidYMid slice"
        style={{ width: '100%', height: '100%', display: 'block' }}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`bg-${uid}`} cx="30%" cy="25%" r="85%">
            <stop offset="0%" stopColor={variant === 1 ? '#201847' : variant === 2 ? '#122436' : '#26174F'} />
            <stop offset="100%" stopColor="#0A0B14" />
          </radialGradient>
          <linearGradient id={`wave-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#A78BFA" />
            <stop offset="55%" stopColor="#6EE7E0" />
            <stop offset="100%" stopColor="#B7FF4A" />
          </linearGradient>
        </defs>

        <rect width="160" height="128" fill={`url(#bg-${uid})`} />

        {variant === 0 && (
          <>
            {/* Layered translucent manifold planes */}
            <polygon points="34,26 104,16 126,90 56,104" fill="rgba(167,139,250,0.22)" stroke="rgba(196,181,253,0.45)" strokeWidth="1" />
            <polygon points="48,34 118,24 138,96 68,110" fill="rgba(110,231,224,0.16)" stroke="rgba(110,231,224,0.42)" strokeWidth="1" />
            <path d="M22 92 C 56 54, 96 108, 142 62" fill="none" stroke={`url(#wave-${uid})`} strokeWidth="3.5" strokeLinecap="round" />
            <path d="M26 100 C 60 66, 100 114, 144 72" fill="none" stroke="#B7FF4A" strokeOpacity="0.55" strokeWidth="1.6" />
          </>
        )}

        {variant === 1 && (
          <>
            {/* Harmonic transfer learning wave */}
            <path d="M0 78 C 36 22, 74 114, 118 46 C 134 24, 148 34, 160 54" fill="none" stroke="#A78BFA" strokeWidth="3" strokeOpacity="0.85" />
            <path d="M0 88 C 40 36, 78 122, 122 58 C 138 38, 150 48, 160 66" fill="none" stroke="#6EE7E0" strokeWidth="1.8" strokeOpacity="0.65" />
            <path d="M0 68 C 34 14, 72 104, 116 36 C 134 14, 146 26, 160 44" fill="none" stroke="#B7FF4A" strokeWidth="1.4" strokeOpacity="0.55" />
            <circle cx="118" cy="46" r="4.5" fill="#B7FF4A" />
          </>
        )}

        {variant === 2 && (
          <>
            {/* Neural interpretability graph */}
            <line x1="36" y1="74" x2="82" y2="44" stroke="rgba(167,139,250,0.55)" strokeWidth="1.6" />
            <line x1="36" y1="74" x2="96" y2="86" stroke="rgba(110,231,224,0.5)" strokeWidth="1.6" />
            <line x1="82" y1="44" x2="128" y2="62" stroke="rgba(183,255,74,0.55)" strokeWidth="1.6" />
            <line x1="96" y1="86" x2="128" y2="62" stroke="rgba(196,181,253,0.45)" strokeWidth="1.4" />
            <circle cx="36" cy="74" r="10" fill="rgba(167,139,250,0.35)" stroke="#C4B5FD" strokeWidth="1.4" />
            <circle cx="82" cy="44" r="13" fill="rgba(183,255,74,0.28)" stroke="#B7FF4A" strokeWidth="1.5" />
            <circle cx="96" cy="86" r="8" fill="rgba(110,231,224,0.3)" stroke="#6EE7E0" strokeWidth="1.3" />
            <circle cx="128" cy="62" r="9" fill="rgba(167,139,250,0.4)" stroke="#A78BFA" strokeWidth="1.4" />
          </>
        )}

        {variant === 3 && (
          <>
            {/* Isometric tensor prisms */}
            <polygon points="56,34 88,20 116,34 84,48" fill="rgba(167,139,250,0.38)" stroke="#C4B5FD" strokeWidth="1" />
            <polygon points="56,34 84,48 84,84 56,70" fill="rgba(124,92,252,0.26)" stroke="rgba(167,139,250,0.4)" strokeWidth="1" />
            <polygon points="84,48 116,34 116,70 84,84" fill="rgba(110,231,224,0.22)" stroke="rgba(110,231,224,0.45)" strokeWidth="1" />
            <polygon points="36,78 66,64 94,78 64,92" fill="rgba(183,255,74,0.28)" stroke="#B7FF4A" strokeWidth="1" />
            <polygon points="36,78 64,92 64,114 36,100" fill="rgba(183,255,74,0.16)" stroke="rgba(183,255,74,0.35)" strokeWidth="1" />
          </>
        )}
      </svg>
    </div>
  );
};
