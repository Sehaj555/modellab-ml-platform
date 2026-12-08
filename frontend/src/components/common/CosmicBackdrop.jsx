import React, { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

/**
 * Full-viewport galactic nebula, twinkling starfield, and planetary horizon glow.
 * Sits behind the entire application so every screen feels genuinely cosmic and luminous
 * rather than flat dark black.
 */
export const CosmicBackdrop = () => {
  const canvasRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = null;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    // Build layered starfield (distant dust, mid stars, luminous bright stars)
    const starCount = 210;
    const colors = ['#F5F7FF', '#DDD6FE', '#A78BFA', '#6EE7E0', '#B7FF4A'];
    const stars = Array.from({ length: starCount }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: i % 16 === 0 ? 1.9 + Math.random() * 0.9 : 0.6 + Math.random() * 1.15,
      baseAlpha: 0.25 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
      speed: 0.5 + Math.random() * 1.4,
      driftX: (Math.random() - 0.5) * 0.000018,
      driftY: (Math.random() - 0.5) * 0.000012,
      color: colors[i % colors.length],
      flare: i % 28 === 0,
    }));

    const render = (timeMs) => {
      const t = timeMs * 0.001;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        if (!reducedMotion) {
          s.x = (s.x + s.driftX + 1) % 1;
          s.y = (s.y + s.driftY + 1) % 1;
        }
        const px = s.x * width;
        const py = s.y * height;
        const twinkle = reducedMotion ? 1 : 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
        const alpha = s.baseAlpha * twinkle;

        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(px, py, s.r, 0, Math.PI * 2);
        ctx.fill();

        if (s.flare) {
          ctx.strokeStyle = s.color;
          ctx.globalAlpha = alpha * 0.45;
          ctx.lineWidth = 0.8;
          const len = s.r * 4.5;
          ctx.beginPath();
          ctx.moveTo(px - len, py);
          ctx.lineTo(px + len, py);
          ctx.moveTo(px, py - len);
          ctx.lineTo(px, py + len);
          ctx.stroke();
        }
      }

      ctx.globalAlpha = 1;
      if (!reducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    render(0);
    return () => {
      window.removeEventListener('resize', onResize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
        background: '#070812',
      }}
    >
      {/* Rich Multi-Layer Galactic Nebula Washes */}
      <div
        style={{
          position: 'absolute',
          inset: '-10%',
          background: [
            'radial-gradient(ellipse 58% 48% at 54% 18%, rgba(124, 58, 237, 0.34) 0%, rgba(76, 29, 149, 0.16) 40%, transparent 72%)',
            'radial-gradient(ellipse 46% 42% at 86% 24%, rgba(110, 231, 224, 0.16) 0%, rgba(56, 189, 248, 0.06) 44%, transparent 72%)',
            'radial-gradient(ellipse 52% 44% at 16% 78%, rgba(147, 51, 234, 0.28) 0%, rgba(91, 33, 182, 0.12) 45%, transparent 74%)',
            'radial-gradient(ellipse 42% 36% at 78% 82%, rgba(167, 139, 250, 0.22) 0%, transparent 68%)',
            'radial-gradient(ellipse 30% 24% at 42% 44%, rgba(183, 255, 74, 0.08) 0%, transparent 65%)',
          ].join(', '),
          filter: 'blur(18px)',
        }}
      />

      {/* Swirling Galactic Dust Band */}
      <div
        style={{
          position: 'absolute',
          top: '-18%',
          left: '-12%',
          width: '124%',
          height: '62%',
          transform: 'rotate(-11deg)',
          background:
            'linear-gradient(90deg, transparent 5%, rgba(139, 92, 246, 0.14) 28%, rgba(192, 132, 252, 0.18) 52%, rgba(110, 231, 224, 0.11) 74%, transparent 95%)',
          filter: 'blur(48px)',
        }}
      />

      {/* Twinkling Multi-Depth Starfield */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          display: 'block',
        }}
      />

      {/* Rising Luminous Planet Rim in Bottom-Left Corner (Signature Galactic Motif) */}
      <div
        style={{
          position: 'absolute',
          left: '-130px',
          bottom: '-185px',
          width: '340px',
          height: '340px',
          borderRadius: '50%',
          background:
            'radial-gradient(circle at 65% 28%, rgba(196, 181, 253, 0.42) 0%, rgba(124, 58, 237, 0.28) 38%, rgba(17, 19, 30, 0.92) 72%)',
          boxShadow:
            '0 0 80px 10px rgba(167, 139, 250, 0.24), inset 0 2px 18px rgba(245, 247, 255, 0.32)',
          opacity: 0.72,
        }}
      />
    </div>
  );
};
