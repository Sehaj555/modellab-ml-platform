import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import gsap from 'gsap';
import {
  ArrowRight,
  Play,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  Layers,
  FlaskConical,
  Box,
  ChevronDown,
  BookOpen,
  Orbit,
  BrainCircuit,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PublicNav } from '../components/common/PublicNav';
import { CosmicBackdrop } from '../components/common/CosmicBackdrop';
import { Modal } from '../components/common/Modal';
import { CuteVideoModal } from '../components/common/CuteVideoModal';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

const HeroCosmicScene = lazy(() =>
  import('../components/three/HeroCosmicScene').then((m) => ({ default: m.HeroCosmicScene }))
);

const ORBITAL_CHIPS = [
  {
    id: 'datasets',
    icon: Layers,
    title: 'Datasets',
    subtitle: 'Versioned & profiled',
    accent: '#6EE7E0',
    style: { top: '8%', left: '4%' },
    delay: '0s',
  },
  {
    id: 'experiments',
    icon: FlaskConical,
    title: 'Experiments',
    subtitle: 'Runs in clear orbit',
    accent: '#A78BFA',
    style: { top: '12%', right: '2%' },
    delay: '0.8s',
  },
  {
    id: 'projects',
    icon: Box,
    title: 'Projects',
    subtitle: 'Unified ML universes',
    accent: '#C4B5FD',
    style: { bottom: '20%', left: '2%' },
    delay: '1.5s',
  },
  {
    id: 'intelligence',
    icon: Sparkles,
    title: 'Intelligence',
    subtitle: 'Find why it changed',
    accent: '#B7FF4A',
    style: { top: '46%', right: '0%' },
    delay: '2.1s',
  },
];

const PILLARS = [
  {
    icon: Orbit,
    accent: '#A78BFA',
    eyebrow: '01 · PROJECT UNIVERSE',
    title: 'See every experiment in orbit',
    description:
      'Navigate projects, experiments, and individual runs spatially—or through an accessible hierarchy—backed directly by your database.',
  },
  {
    icon: BrainCircuit,
    accent: '#B7FF4A',
    eyebrow: '02 · EXPERIMENT INTELLIGENCE',
    title: 'Understand why metrics shift',
    description:
      'Trace dataset version changes, missing-value shifts, and hyperparameter edits alongside model performance with evidence-based reports.',
  },
  {
    icon: BookOpen,
    accent: '#6EE7E0',
    eyebrow: '03 · RESEARCH LIBRARY',
    title: 'Connect papers to live runs',
    description:
      'Ingest PDFs with vector embeddings, read distraction-free, ask grounded questions with page citations, and link findings to experiments.',
  },
];

export const Login = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);

  const heroCopyRef = useRef(null);
  const chipsRef = useRef([]);
  const reducedMotion = usePrefersReducedMotion();

  const { login, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  // Support deep links like /login?auth=register or /login?auth=signin
  useEffect(() => {
    const mode = searchParams.get('auth');
    if (mode === 'register' || mode === 'signin') {
      setIsRegister(mode === 'register');
      setAuthModalOpen(true);
      searchParams.delete('auth');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Subtle GSAP entrance for hero typography & floating concept chips
  useEffect(() => {
    if (reducedMotion) return undefined;
    const ctx = gsap.context(() => {
      if (heroCopyRef.current) {
        gsap.fromTo(
          heroCopyRef.current.children,
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.72,
            stagger: 0.1,
            ease: 'power3.out',
          }
        );
      }

      const validChips = chipsRef.current.filter(Boolean);
      if (validChips.length > 0) {
        gsap.fromTo(
          validChips,
          { opacity: 0, scale: 0.92, y: 14 },
          {
            opacity: 1,
            scale: 1,
            y: 0,
            duration: 0.68,
            stagger: 0.12,
            delay: 0.25,
            ease: 'power3.out',
          }
        );
      }
    });
    return () => ctx.revert();
  }, [reducedMotion]);

  const openAuth = (registerMode = false) => {
    setIsRegister(registerMode);
    setError(null);
    setAuthModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (isRegister) {
        await register(email, password);
        toast.success('Account created successfully');
      }
      await login(email, password);
      setAuthModalOpen(false);
      navigate('/');
    } catch (err) {
      const msg =
        err.status === 0
          ? 'Cannot connect to the ModelLab API server. Please ensure the backend is running and try again.'
          : err.message || 'Please check your credentials and try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--void)',
        position: 'relative',
        overflowX: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Galactic Nebula & Twinkling Starfield */}
      <CosmicBackdrop />

      {/* Top Navigation */}
      <PublicNav onSignIn={() => openAuth(false)} onGetStarted={() => openAuth(true)} />

      {/* =========================================================
          HERO STAGE
         ========================================================= */}
      <section
        style={{
          position: 'relative',
          zIndex: 10,
          width: '100%',
          maxWidth: '1280px',
          margin: '0 auto',
          padding: 'clamp(12px, 3vh, 36px) clamp(16px, 3vw, 32px) 64px',
          flex: 1,
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.15fr)',
          alignItems: 'center',
          gap: 'clamp(24px, 4vw, 48px)',
          minHeight: 'calc(100vh - 88px)',
        }}
        className="hero-grid-responsive"
      >
        {/* Left Copy Column */}
        <div
          ref={heroCopyRef}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: '22px',
            maxWidth: '540px',
          }}
        >
          <span className="cosmic-pill">
            <span>AI</span>
            <span style={{ opacity: 0.45 }}>·</span>
            <span>EXPERIMENTS</span>
            <span style={{ opacity: 0.45 }}>·</span>
            <span>RESEARCH</span>
          </span>

          <h1
            className="font-display"
            style={{
              fontSize: 'clamp(2.85rem, 5.6vw, 4.75rem)',
              fontWeight: 700,
              lineHeight: 1.02,
              letterSpacing: '-0.035em',
              color: 'var(--off-white)',
            }}
          >
            Curiosity has{' '}
            <span style={{ color: 'var(--lime)', display: 'block' }}>no boundaries.</span>
          </h1>

          <p
            style={{
              fontSize: 'clamp(1rem, 1.25vw, 1.12rem)',
              color: 'var(--text-secondary)',
              lineHeight: 1.65,
              maxWidth: '460px',
            }}
          >
            A dynamic workspace to run ML experiments, track dataset evolution, and understand{' '}
            <span style={{ color: 'var(--off-white)', fontWeight: 500 }}>why</span> model results
            change.
          </p>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '14px',
              marginTop: '6px',
            }}
          >
            <button
              type="button"
              onClick={() => openAuth(false)}
              className="btn btn-primary btn-lg"
            >
              <span>Enter ModelLab</span>
              <ArrowRight size={17} strokeWidth={2.4} />
            </button>

            <button
              type="button"
              onClick={() => setIsVideoModalOpen(true)}
              className="btn btn-ghost btn-lg"
              style={{
                paddingLeft: '14px',
                paddingRight: '18px',
                color: 'var(--off-white)',
              }}
            >
              <span
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  border: '1px solid rgba(167, 139, 250, 0.38)',
                  background: 'rgba(26, 29, 43, 0.72)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Play size={13} fill="#F5F7FF" color="#F5F7FF" style={{ marginLeft: 2 }} />
              </span>
              <span>Watch the experience</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => openAuth(true)}
            style={{
              background: 'none',
              border: 'none',
              padding: '4px 0',
              color: 'var(--text-muted)',
              fontSize: '0.84rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              transition: 'color var(--transition-fast)',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--cyan)')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
          >
            <Sparkles size={14} color="var(--violet)" />
            <span>
              New to ModelLab?{' '}
              <strong style={{ color: 'var(--off-white)', fontWeight: 600 }}>
                Create a free researcher account →
              </strong>
            </span>
          </button>
        </div>

        {/* Right 3D Cosmic Universe + Waving Milo Stage */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: 'clamp(420px, 64vh, 600px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* Interactive React Three Fiber Canvas: Spinning Planet + Waving Smiling Milo */}
          <div style={{ position: 'absolute', inset: 0 }}>
            <Suspense fallback={null}>
              <HeroCosmicScene reducedMotion={reducedMotion} />
            </Suspense>
          </div>

          {/* Floating Glassmorphic Concept Chips */}
          {ORBITAL_CHIPS.map((chip, idx) => {
            const Icon = chip.icon;
            return (
              <div
                key={chip.id}
                ref={(el) => {
                  chipsRef.current[idx] = el;
                }}
                className="cosmic-glass hide-on-mobile"
                style={{
                  position: 'absolute',
                  ...chip.style,
                  padding: '12px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  pointerEvents: 'none',
                  zIndex: 4,
                  boxShadow: '0 14px 36px -14px rgba(0, 0, 0, 0.72)',
                  animation: reducedMotion ? 'none' : `floatSlow 6s ease-in-out ${chip.delay} infinite`,
                }}
              >
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: '10px',
                    background: 'rgba(17, 19, 30, 0.85)',
                    border: `1px solid ${chip.accent}44`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={16} color={chip.accent} />
                </div>
                <div>
                  <div
                    className="font-display"
                    style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--off-white)' }}
                  >
                    {chip.title}
                  </div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: 1 }}>
                    {chip.subtitle}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Milo Friendly Wave Pill */}
          <div
            className="cosmic-glass"
            style={{
              position: 'absolute',
              bottom: '3%',
              right: '4%',
              padding: '7px 14px',
              borderRadius: '9999px',
              borderColor: 'rgba(110, 231, 224, 0.28)',
              fontSize: '0.76rem',
              color: 'var(--off-white)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              pointerEvents: 'none',
              zIndex: 5,
            }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: 'var(--lime)',
                boxShadow: '0 0 10px var(--lime)',
              }}
            />
            <span>Hi! I&apos;m Milo — your ML research companion</span>
          </div>
        </div>
      </section>

      {/* Luminous Cosmic Horizon Arc + Scroll Prompt */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          paddingBottom: '40px',
          marginTop: '-24px',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            width: 'min(1100px, 92vw)',
            height: '2px',
            background:
              'linear-gradient(90deg, transparent 0%, rgba(167,139,250,0.45) 30%, rgba(183,255,74,0.5) 50%, rgba(110,231,224,0.4) 70%, transparent 100%)',
            marginBottom: '22px',
            opacity: 0.75,
          }}
        />
        <a
          href="#explore"
          style={{
            display: 'inline-flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '6px',
            textDecoration: 'none',
            color: 'var(--text-muted)',
            fontSize: '0.78rem',
            letterSpacing: '0.04em',
          }}
        >
          <span>Scroll to explore</span>
          <span
            style={{
              width: 28,
              height: 28,
              borderRadius: '50%',
              border: '1px solid rgba(245, 247, 255, 0.14)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ChevronDown size={14} />
          </span>
        </a>
      </div>

      {/* =========================================================
          BELOW-THE-FOLD: THREE RESEARCH PILLARS
         ========================================================= */}
      <section
        id="explore"
        style={{
          position: 'relative',
          zIndex: 10,
          width: '100%',
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '56px clamp(16px, 3vw, 32px) 96px',
        }}
      >
        <div style={{ maxWidth: '620px', marginBottom: '44px' }}>
          <span className="cosmic-pill" style={{ marginBottom: '16px' }}>
            BUILT FOR ML RESEARCHERS
          </span>
          <h2
            className="font-display"
            style={{
              fontSize: 'clamp(1.85rem, 3.4vw, 2.65rem)',
              color: 'var(--off-white)',
              marginTop: '14px',
            }}
          >
            Beyond logging numbers—understand what moved the needle.
          </h2>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: '22px',
          }}
        >
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.eyebrow}
                className="cosmic-panel card-hover"
                style={{
                  padding: '30px 28px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: '13px',
                    background: 'rgba(17, 19, 30, 0.9)',
                    border: `1px solid ${pillar.accent}44`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon size={20} color={pillar.accent} />
                </div>
                <span
                  className="font-mono"
                  style={{
                    fontSize: '0.7rem',
                    letterSpacing: '0.08em',
                    color: pillar.accent,
                  }}
                >
                  {pillar.eyebrow}
                </span>
                <h3 style={{ fontSize: '1.22rem', color: 'var(--off-white)' }}>{pillar.title}</h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* =========================================================
          COSMIC AUTH MODAL (SIGN IN / CREATE ACCOUNT)
         ========================================================= */}
      <Modal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        title={isRegister ? 'Create your ModelLab workspace' : 'Welcome back to ModelLab'}
        subtitle={
          isRegister
            ? 'Start tracking experiments, dataset versions, and research papers.'
            : 'Sign in with your researcher account to access your projects.'
        }
        maxWidth="450px"
      >
        {/* Segmented Switcher */}
        <div
          style={{
            display: 'flex',
            background: 'rgba(10, 11, 18, 0.85)',
            border: '1px solid var(--glass-border)',
            borderRadius: '9999px',
            padding: '4px',
            marginBottom: '22px',
          }}
        >
          <button
            type="button"
            onClick={() => {
              setIsRegister(false);
              setError(null);
            }}
            style={{
              flex: 1,
              padding: '8px 16px',
              borderRadius: '9999px',
              fontSize: '0.84rem',
              fontWeight: 600,
              border: 'none',
              cursor: 'pointer',
              background: !isRegister ? 'var(--surface-elevated)' : 'transparent',
              color: !isRegister ? 'var(--off-white)' : 'var(--text-muted)',
              transition: 'all var(--transition-fast)',
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setIsRegister(true);
              setError(null);
            }}
            style={{
              flex: 1,
              padding: '8px 16px',
              borderRadius: '9999px',
              fontSize: '0.84rem',
              fontWeight: 600,
              border: 'none',
              cursor: 'pointer',
              background: isRegister ? 'var(--surface-elevated)' : 'transparent',
              color: isRegister ? 'var(--off-white)' : 'var(--text-muted)',
              transition: 'all var(--transition-fast)',
            }}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <div>
            <label
              htmlFor="auth-email"
              style={{
                display: 'block',
                fontSize: '0.78rem',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                marginBottom: '7px',
              }}
            >
              Email address
            </label>
            <div style={{ position: 'relative' }}>
              <Mail
                size={15}
                color="var(--text-muted)"
                style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                id="auth-email"
                type="email"
                required
                placeholder="researcher@lab.edu"
                className="input-base"
                style={{ paddingLeft: 40, height: 44 }}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                autoFocus
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="auth-password"
              style={{
                display: 'block',
                fontSize: '0.78rem',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                marginBottom: '7px',
              }}
            >
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <Lock
                size={15}
                color="var(--text-muted)"
                style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                required
                placeholder={isRegister ? 'Create a secure password' : 'Enter your password'}
                className="input-base"
                style={{ paddingLeft: 40, paddingRight: 42, height: 44 }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: 4,
                  display: 'flex',
                }}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              style={{
                fontSize: '0.82rem',
                color: 'var(--coral)',
                background: 'var(--status-failed-bg)',
                border: '1px solid var(--status-failed-border)',
                padding: '10px 14px',
                borderRadius: '10px',
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{ width: '100%', height: 46, marginTop: 4 }}
          >
            <span>
              {loading
                ? 'Connecting…'
                : isRegister
                ? 'Create Account & Enter'
                : 'Sign In to ModelLab'}
            </span>
            <ArrowRight size={15} />
          </button>
        </form>
      </Modal>

      {/* Experience Video Modal */}
      <CuteVideoModal
        isOpen={isVideoModalOpen}
        onClose={() => setIsVideoModalOpen(false)}
        onEnterDemo={() => openAuth(true)}
      />

      {/* Responsive Hero Grid Rule */}
      <style>{`
        @media (max-width: 960px) {
          .hero-grid-responsive {
            grid-template-columns: 1fr !important;
            min-height: auto !important;
            padding-top: 12px !important;
          }
        }
      `}</style>
    </div>
  );
};
