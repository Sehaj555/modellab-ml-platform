import React, { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  X,
  Send,
  Sparkles,
  BookOpen,
  Search,
  Compass,
  Link2,
  RotateCcw,
} from 'lucide-react';
import { useMilo } from '../../context/MiloContext';
import { MiloCharacter } from '../three/MiloCharacter';
import { WebGLErrorBoundary } from '../three/WebGLErrorBoundary';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { useIsInViewport } from '../../hooks/useIsInViewport';

const MILO_MODES = [
  {
    id: 'explain',
    label: 'Explain',
    icon: BookOpen,
    color: '#6EE7E0',
    prompt: 'Explain the key metrics and parameters in my current view in clear, intuitive terms.',
  },
  {
    id: 'investigate',
    label: 'Investigate',
    icon: Search,
    color: '#B7FF4A',
    prompt: 'Investigate what changed across my recent runs and highlight any dataset or parameter shifts that coincide.',
  },
  {
    id: 'recommend',
    label: 'Recommend',
    icon: Compass,
    color: '#A78BFA',
    prompt: 'Based on my recorded evidence, what is the most valuable next experiment or ablation to run?',
  },
  {
    id: 'connect',
    label: 'Connect',
    icon: Link2,
    color: '#FFB4A2',
    prompt: 'Connect my current experiments, dataset versions, and research papers—what patterns stand out?',
  },
];

export function Milo3DViewport({ mode = 'wave', size = 128, reducedMotion = false }) {
  const { ref, isActive } = useIsInViewport();

  return (
    <div
      ref={ref}
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        position: 'relative',
        filter: 'drop-shadow(0 12px 24px rgba(167, 139, 250, 0.42))',
      }}
    >
      <WebGLErrorBoundary
        fallback={
          <div
            style={{
              width: size,
              height: size,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #F5F7FF 0%, #A78BFA 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#0A0B12',
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              fontSize: size * 0.32,
            }}
          >
            M
          </div>
        }
      >
        <Canvas
          frameloop={isActive ? 'always' : 'never'}
          dpr={[1, 1.5]}
          camera={{ position: [0, 0.14, 2.85], fov: 38 }}
          gl={{ antialias: true, alpha: true }}
          style={{ width: '100%', height: '100%' }}
        >
          <ambientLight intensity={1.15} color="#F3E8FF" />
          <directionalLight position={[3, 4, 5]} intensity={1.9} color="#FFFFFF" />
          <pointLight position={[-2.4, 1.2, 2.6]} intensity={1.7} color="#A78BFA" />
          <pointLight position={[2.2, -0.8, 2.6]} intensity={1.4} color="#6EE7E0" />
          <pointLight position={[0, 2.4, 2.2]} intensity={1.1} color="#B7FF4A" />
          <MiloCharacter
            position={[0, -0.06, 0]}
            scale={0.86}
            mode={mode}
            reducedMotion={reducedMotion}
            followPointer
          />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}

/**
 * Prominent 3D Milo Widget directly in the Left Sidebar — matching Reference #3!
 * Large animated waving 3D Milo hovering right above a glowing cosmic speech bubble.
 */
export const SidebarMiloStage = ({ onNavigateClick }) => {
  const {
    setIsOpen,
    sending,
    contextState,
    activeSuggestion,
    dismissSuggestion,
    sendMessage,
  } = useMilo();
  const [hovered, setHovered] = useState(false);
  const [bubbleHidden, setBubbleHidden] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  const defaultGreeting =
    contextState.contextType === 'project' || contextState.contextType === 'run'
      ? "You're in the project universe. Click any experiment planet or run moon to explore its details."
      : contextState.contextType === 'paper'
      ? 'Ask me how this paper connects to your active experiments!'
      : 'Click me anytime to explain metrics, trace shifts, or plan your next run.';

  const speechText = activeSuggestion?.text || defaultGreeting;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        marginTop: 'auto',
        marginBottom: '12px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        position: 'relative',
      }}
    >
      {/* Glowing Radiant Aura Behind Milo */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: 10,
          width: 118,
          height: 118,
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(167, 139, 250, 0.45) 0%, rgba(183, 255, 74, 0.16) 55%, transparent 75%)',
          filter: 'blur(12px)',
          pointerEvents: 'none',
        }}
      />

      {/* Interactive Large 3D Milo Character */}
      <button
        type="button"
        onClick={() => {
          onNavigateClick?.();
          setIsOpen(true);
        }}
        aria-label="Talk to Milo"
        title="Click to chat with Milo"
        style={{
          background: 'none',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
          position: 'relative',
          zIndex: 2,
          marginBottom: '-10px',
          transition: 'transform 220ms ease',
          transform: hovered ? 'scale(1.05)' : 'scale(1)',
        }}
      >
        <Milo3DViewport
          mode={sending ? 'thinking' : 'wave'}
          size={134}
          reducedMotion={reducedMotion}
        />
      </button>

      {/* Glowing Cosmic Speech Bubble (Matching Reference #3) */}
      {!bubbleHidden ? (
        <div
          style={{
            width: '100%',
            padding: '12px 13px',
            borderRadius: '16px',
            background:
              'linear-gradient(155deg, rgba(22, 26, 46, 0.92) 0%, rgba(12, 14, 26, 0.94) 100%)',
            border: '1px solid rgba(183, 255, 74, 0.36)',
            boxShadow:
              '0 12px 28px -10px rgba(0, 0, 0, 0.78), 0 0 22px -10px rgba(183, 255, 74, 0.32)',
            position: 'relative',
            zIndex: 3,
          }}
        >
          <button
            type="button"
            onClick={() => {
              if (activeSuggestion) dismissSuggestion(activeSuggestion.id);
              else setBubbleHidden(true);
            }}
            aria-label="Dismiss tip"
            style={{
              position: 'absolute',
              top: 7,
              right: 7,
              background: 'none',
              border: 'none',
              color: 'var(--text-dim)',
              cursor: 'pointer',
              padding: 2,
            }}
          >
            <X size={11} />
          </button>

          <div
            className="font-display"
            style={{
              fontSize: '0.78rem',
              fontWeight: 700,
              color: 'var(--lime)',
              marginBottom: 4,
            }}
          >
            Hey! I&apos;m Milo
          </div>
          <p
            style={{
              fontSize: '0.72rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.48,
            }}
          >
            {speechText}
          </p>
          <button
            type="button"
            onClick={() => {
              onNavigateClick?.();
              setIsOpen(true);
              if (activeSuggestion?.prompt) {
                sendMessage(activeSuggestion.prompt, activeSuggestion.mode || 'investigate');
                dismissSuggestion(activeSuggestion.id);
              }
            }}
            style={{
              marginTop: 8,
              background: 'none',
              border: 'none',
              padding: 0,
              fontSize: '0.74rem',
              fontWeight: 700,
              color: 'var(--cyan)',
              cursor: 'pointer',
            }}
          >
            Chat with Milo →
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            setBubbleHidden(false);
            setIsOpen(true);
          }}
          className="btn btn-violet btn-sm"
          style={{ width: '100%', zIndex: 3 }}
        >
          <Sparkles size={13} />
          <span>Ask Milo</span>
        </button>
      )}
    </div>
  );
};

/**
 * Persistent Slide-Over Milo Companion Drawer
 */
export const MiloCompanion = () => {
  const {
    isOpen,
    setIsOpen,
    contextState,
    messages,
    sending,
    sendMessage,
    clearConversation,
  } = useMilo();

  const [input, setInput] = useState('');
  const reducedMotion = usePrefersReducedMotion();
  const scrollEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, sending]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, setIsOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || sending) return;
    const text = input;
    setInput('');
    sendMessage(text, 'auto');
  };

  if (!isOpen) return null;

  return (
    <aside
      role="dialog"
      aria-label="Milo research companion"
      style={{
        position: 'fixed',
        top: 14,
        right: 14,
        bottom: 14,
        width: 'min(430px, calc(100vw - 28px))',
        zIndex: 120,
        borderRadius: '24px',
        background:
          'linear-gradient(170deg, rgba(22, 24, 44, 0.96) 0%, rgba(10, 11, 20, 0.98) 100%)',
        border: '1px solid rgba(167, 139, 250, 0.38)',
        boxShadow: '0 28px 90px rgba(0, 0, 0, 0.9), 0 0 40px -14px rgba(167, 139, 250, 0.35)',
        backdropFilter: 'blur(24px)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        animation: 'modalSlide 0.2s cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      {/* Drawer Header with Live 3D Milo */}
      <div
        style={{
          padding: '12px 18px',
          borderBottom: '1px solid var(--glass-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          <Milo3DViewport
            mode={sending ? 'thinking' : 'wave'}
            size={68}
            reducedMotion={reducedMotion}
          />
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <span className="font-display" style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--off-white)' }}>
                Milo
              </span>
              <span
                style={{
                  fontSize: '0.66rem',
                  fontWeight: 600,
                  color: sending ? 'var(--cyan)' : 'var(--lime)',
                  background: sending ? 'var(--cyan-dim)' : 'var(--lime-dim)',
                  padding: '2px 8px',
                  borderRadius: '999px',
                }}
              >
                {sending ? 'Analyzing…' : 'Online'}
              </span>
            </div>
            <div
              style={{
                fontSize: '0.75rem',
                color: 'var(--text-muted)',
                marginTop: 2,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              Context: <span style={{ color: 'var(--lavender)' }}>{contextState.label}</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className="btn-icon"
            onClick={clearConversation}
            title="Reset conversation"
            aria-label="Reset conversation"
            style={{ width: 30, height: 30 }}
          >
            <RotateCcw size={13} />
          </button>
          <button
            type="button"
            className="btn-icon"
            onClick={() => setIsOpen(false)}
            aria-label="Close Milo"
            style={{ width: 30, height: 30, borderRadius: '9999px' }}
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* 4 Mode Quick-Action Chips */}
      <div
        style={{
          padding: '12px 16px',
          borderBottom: '1px solid rgba(245, 247, 255, 0.06)',
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '6px',
        }}
      >
        {MILO_MODES.map((m) => {
          const Icon = m.icon;
          return (
            <button
              key={m.id}
              type="button"
              disabled={sending}
              onClick={() => sendMessage(m.prompt, m.id)}
              style={{
                padding: '8px 6px',
                borderRadius: '12px',
                border: '1px solid rgba(167, 139, 250, 0.2)',
                background: 'rgba(17, 19, 34, 0.78)',
                color: 'var(--off-white)',
                fontSize: '0.72rem',
                fontWeight: 600,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 4,
                cursor: 'pointer',
              }}
            >
              <Icon size={14} color={m.color} />
              <span>{m.label}</span>
            </button>
          );
        })}
      </div>

      {/* Messages Feed */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px 18px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        {messages.map((msg, idx) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={idx}
              style={{
                alignSelf: isUser ? 'flex-end' : 'flex-start',
                maxWidth: '90%',
                padding: '11px 14px',
                borderRadius: isUser ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                background: isUser
                  ? 'rgba(183, 255, 74, 0.15)'
                  : 'rgba(26, 29, 48, 0.88)',
                border: isUser
                  ? '1px solid rgba(183, 255, 74, 0.36)'
                  : '1px solid rgba(167, 139, 250, 0.2)',
                color: 'var(--off-white)',
                fontSize: '0.84rem',
                lineHeight: 1.62,
                whiteSpace: 'pre-wrap',
              }}
            >
              {msg.content}
            </div>
          );
        })}
        {sending && (
          <div
            style={{
              alignSelf: 'flex-start',
              padding: '10px 14px',
              borderRadius: '14px',
              background: 'rgba(26, 29, 48, 0.78)',
              border: '1px solid rgba(110, 231, 224, 0.28)',
              fontSize: '0.78rem',
              color: 'var(--cyan)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <Sparkles size={13} />
            <span>Milo is investigating your records…</span>
          </div>
        )}
        <div ref={scrollEndRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        style={{
          padding: '12px 16px 16px',
          borderTop: '1px solid var(--glass-border)',
          display: 'flex',
          gap: '8px',
        }}
      >
        <input
          type="text"
          className="input-base"
          style={{ borderRadius: '9999px', fontSize: '0.84rem' }}
          placeholder="Ask Milo to explain, investigate, or recommend…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={sending}
          maxLength={2000}
        />
        <button
          type="submit"
          className="btn btn-primary btn-sm"
          disabled={sending || !input.trim()}
          aria-label="Send message to Milo"
          style={{ padding: '0 15px' }}
        >
          <Send size={14} />
        </button>
      </form>
    </aside>
  );
};
