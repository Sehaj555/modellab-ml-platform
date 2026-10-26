import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Sparkles, Activity, Layers, GitCompare, CheckCircle2 } from 'lucide-react';

export const ProductIntroVideo = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [progress, setProgress] = useState(0.25);
  const [activeFeature, setActiveFeature] = useState(0);
  const [useCanvasFallback, setUseCanvasFallback] = useState(false);

  // Rotating product features highlighted during the video
  const features = [
    {
      icon: Activity,
      title: 'Real-Time Experiment Tracking',
      desc: 'Automatic loss, accuracy, and telemetry logging across every distributed training epoch.',
      tag: 'Telemetry'
    },
    {
      icon: GitCompare,
      title: 'Cross-Trial Benchmark Matrix',
      desc: 'Instant comparative leaderboard ranking models and hyperparameter differentials side-by-side.',
      tag: 'Benchmarking'
    },
    {
      icon: Layers,
      title: 'Model Artifact & Checkpoint Registry',
      desc: 'Complete serialization tracking for model weights, artifacts, and production deployments.',
      tag: 'Registry'
    }
  ];

  // Rotate feature cards every 4 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveFeature((prev) => (prev + 1) % features.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [features.length]);

  // Video time progression simulation / sync
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      if (video.duration) {
        setProgress(video.currentTime / video.duration);
      }
    };

    const handleError = () => {
      // If external video cannot load (e.g. offline), switch to canvas animation fallback
      setUseCanvasFallback(true);
    };

    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('error', handleError);

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('error', handleError);
    };
  }, []);

  // Generative Canvas Simulation (high-tech neural telemetry and loss curves)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;
    let t = 0;

    const render = () => {
      t += 0.02;
      const w = (canvas.width = canvas.parentElement?.clientWidth || 600);
      const h = (canvas.height = canvas.parentElement?.clientHeight || 420);

      // Deep scientific space background
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#0F172A');
      grad.addColorStop(0.5, '#1E1B4B');
      grad.addColorStop(1, '#0B0F19');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Grid lines
      ctx.strokeStyle = 'rgba(79, 70, 229, 0.08)';
      ctx.lineWidth = 1;
      const gridSize = 40;
      for (let x = 0; x < w; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Animated Training Loss Curve (Model A)
      ctx.beginPath();
      ctx.strokeStyle = '#4F46E5';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#6366F1';
      ctx.shadowBlur = 12;
      for (let i = 0; i < w; i += 4) {
        const x = i;
        const normalizedX = i / w;
        const y = h * 0.7 - Math.sin(normalizedX * 6 + t) * 25 - (1 - normalizedX) * (h * 0.4);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Animated Validation Accuracy Curve (Model B)
      ctx.beginPath();
      ctx.strokeStyle = '#06B6D4';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#22D3EE';
      ctx.shadowBlur = 10;
      for (let i = 0; i < w; i += 4) {
        const x = i;
        const normalizedX = i / w;
        const y = h * 0.35 + Math.cos(normalizedX * 5 - t * 0.8) * 18 - normalizedX * (h * 0.15);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Moving Data Nodes
      const nodeCount = 12;
      for (let j = 0; j < nodeCount; j++) {
        const nx = ((j * 65 + t * 45) % (w + 40)) - 20;
        const ny = h * 0.5 + Math.sin(j + t * 1.5) * (h * 0.28);
        ctx.fillStyle = j % 2 === 0 ? '#818CF8' : '#38BDF8';
        ctx.beginPath();
        ctx.arc(nx, ny, 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Connect nearby nodes
        if (j > 0) {
          ctx.strokeStyle = 'rgba(129, 140, 248, 0.2)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(nx, ny);
          const prevNx = (((j - 1) * 65 + t * 45) % (w + 40)) - 20;
          const prevNy = h * 0.5 + Math.sin(j - 1 + t * 1.5) * (h * 0.28);
          ctx.lineTo(prevNx, prevNy);
          ctx.stroke();
        }
      }

      if (useCanvasFallback) {
        setProgress((t * 0.05) % 1);
      }

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [useCanvasFallback]);

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) videoRef.current.pause();
      else videoRef.current.play();
      setIsPlaying(!isPlaying);
    } else {
      setIsPlaying(!isPlaying);
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    } else {
      setIsMuted(!isMuted);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        height: '100%',
        minHeight: '580px',
        background: 'linear-gradient(145deg, #0B0F19 0%, #111827 50%, #1E1B4B 100%)',
        color: '#FFFFFF',
        borderRadius: '24px',
        padding: '36px',
        boxShadow: '0 20px 45px rgba(15, 23, 42, 0.25)',
        position: 'relative',
        overflow: 'hidden',
        border: '1px solid rgba(255, 255, 255, 0.1)',
      }}
    >
      {/* Background Decorative Glow */}
      <div
        style={{
          position: 'absolute',
          top: '-15%',
          left: '-10%',
          width: '380px',
          height: '380px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(79, 70, 229, 0.28) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: '-10%',
          right: '-10%',
          width: '320px',
          height: '320px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(37, 99, 235, 0.25) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      {/* Header Tag & Title */}
      <div style={{ position: 'relative', zIndex: 2, marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: 'rgba(79, 70, 229, 0.25)',
              border: '1px solid rgba(99, 102, 241, 0.4)',
              borderRadius: '9999px',
              padding: '4px 12px',
              fontSize: '0.75rem',
              fontWeight: 700,
              color: '#A5B4FC',
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
            }}
          >
            <Sparkles size={12} color="#818CF8" />
            Product Showcase
          </span>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: 'rgba(16, 185, 129, 0.18)',
              border: '1px solid rgba(16, 185, 129, 0.35)',
              borderRadius: '9999px',
              padding: '4px 10px',
              fontSize: '0.72rem',
              fontWeight: 600,
              color: '#34D399',
            }}
          >
            <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#10B981', display: 'inline-block' }} />
            Live Engine 2.0
          </span>
        </div>

        <h2 style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.15, color: '#FFFFFF', marginBottom: '8px' }}>
          Intelligent Machine Learning Workbench
        </h2>
        <p style={{ fontSize: '0.88rem', color: '#94A3B8', maxWidth: '480px', lineHeight: 1.5 }}>
          Watch how ModelLab tracks model weights, compares loss curves, and accelerates team collaboration from hypothesis to deployment.
        </p>
      </div>

      {/* Main Video Presentation Player Container */}
      <div
        style={{
          position: 'relative',
          borderRadius: '16px',
          overflow: 'hidden',
          backgroundColor: '#0F172A',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.4)',
          aspectRatio: '16/9',
          maxHeight: '320px',
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2,
        }}
      >
        {/* Real HTML5 Video with reliable video sample */}
        {!useCanvasFallback ? (
          <video
            ref={videoRef}
            src="https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4"
            autoPlay
            loop
            muted={isMuted}
            playsInline
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: 'brightness(0.92) contrast(1.08)',
            }}
          />
        ) : (
          <canvas
            ref={canvasRef}
            style={{
              width: '100%',
              height: '100%',
              display: 'block',
            }}
          />
        )}

        {/* Video Overlay Watermark & Telemetry Badge */}
        <div
          style={{
            position: 'absolute',
            top: 14,
            left: 14,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(8px)',
            padding: '4px 10px',
            borderRadius: '6px',
            border: '1px solid rgba(255, 255, 255, 0.15)',
            fontSize: '0.72rem',
            fontWeight: 600,
            color: '#E2E8F0',
          }}
        >
          <Activity size={13} color="#38BDF8" />
          <span>Epoch Telemetry Simulator</span>
        </div>

        {/* Floating Metrics Pill inside the Video */}
        <div
          style={{
            position: 'absolute',
            top: 14,
            right: 14,
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(8px)',
            padding: '4px 10px',
            borderRadius: '6px',
            border: '1px solid rgba(255, 255, 255, 0.15)',
            fontSize: '0.72rem',
            fontFamily: 'var(--font-mono)',
            color: '#A5B4FC',
          }}
        >
          Val Acc: <strong>96.4%</strong>
        </div>

        {/* Bottom Video Controls Bar */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            padding: '12px 16px',
            background: 'linear-gradient(to top, rgba(15, 23, 42, 0.95) 0%, transparent 100%)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          {/* Progress Timeline */}
          <div
            style={{
              width: '100%',
              height: '4px',
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              borderRadius: '2px',
              overflow: 'hidden',
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                width: `${progress * 100}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #4F46E5 0%, #22D3EE 100%)',
                boxShadow: '0 0 8px #22D3EE',
                transition: 'width 0.2s linear',
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button
                type="button"
                onClick={togglePlay}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#FFFFFF',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  padding: 4,
                }}
                title={isPlaying ? 'Pause video' : 'Play video'}
              >
                {isPlaying ? <Pause size={15} /> : <Play size={15} />}
              </button>

              <button
                type="button"
                onClick={toggleMute}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94A3B8',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  padding: 4,
                }}
                title={isMuted ? 'Unmute sound' : 'Mute sound'}
              >
                {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
              </button>

              <span style={{ fontSize: '0.72rem', color: '#94A3B8', fontFamily: 'var(--font-mono)' }}>
                {Math.floor(progress * 60)}s / 60s
              </span>
            </div>

            <span style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>
              Full HD 1080p • 60fps
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Feature Highlights Strip */}
      <div style={{ position: 'relative', zIndex: 2, marginTop: '22px' }}>
        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#818CF8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '10px' }}>
          Platform Capabilities
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
          {features.map((feat, idx) => {
            const Icon = feat.icon;
            const isActive = activeFeature === idx;
            return (
              <div
                key={feat.title}
                onClick={() => setActiveFeature(idx)}
                style={{
                  padding: '12px',
                  borderRadius: '12px',
                  backgroundColor: isActive ? 'rgba(79, 70, 229, 0.22)' : 'rgba(255, 255, 255, 0.04)',
                  border: isActive ? '1px solid rgba(129, 140, 248, 0.5)' : '1px solid rgba(255, 255, 255, 0.08)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  boxShadow: isActive ? '0 4px 16px rgba(79, 70, 229, 0.2)' : 'none',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                  <Icon size={14} color={isActive ? '#38BDF8' : '#94A3B8'} />
                  <span style={{ fontSize: '0.76rem', fontWeight: 700, color: isActive ? '#FFFFFF' : '#CBD5E1' }}>
                    {feat.tag}
                  </span>
                </div>
                <div style={{ fontSize: '0.72rem', color: '#94A3B8', lineHeight: 1.35, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {feat.title}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};