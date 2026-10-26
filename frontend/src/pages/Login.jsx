import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Logo } from '../components/common/Logo';
import { PublicNav } from '../components/common/PublicNav';
import { CuteLabDiorama } from '../components/common/CuteLabDiorama';
import { CuteVideoModal } from '../components/common/CuteVideoModal';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Sparkles, Cpu } from 'lucide-react';

export const Login = () => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);

  const { login, loginDemo, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (isRegister) {
        await register(email, password);
        toast.success('Account created successfully');
      }
      await login(email, password);
      navigate('/');
    } catch (err) {
      const msg = err.status === 0
        ? 'Cannot connect to backend on port 8000. Start backend or launch the Instant Demo.'
        : err.message || 'Check your credentials and try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoAccess = () => {
    loginDemo();
    toast.success('Welcome to ModelLab Demo Workspace!');
    navigate('/');
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#EDF2F7',
        backgroundImage: 'radial-gradient(at 12% 15%, rgba(79, 70, 229, 0.08) 0px, transparent 50%), radial-gradient(at 88% 85%, rgba(37, 99, 235, 0.07) 0px, transparent 50%)',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        padding: '20px clamp(16px, 3.5vw, 48px) 32px',
        fontFamily: 'var(--font-sans)',
      }}
    >
      {/* 1. Large 3D Diorama Animation Layer (Spans full canvas and runs behind the translucent login card) */}
      <CuteLabDiorama onPlayTour={() => setIsVideoModalOpen(true)} />

      {/* 2. Top Floating Pill Navigation Bar (Scientific Blue/Indigo Style) */}
      <PublicNav onOpenVideo={() => setIsVideoModalOpen(true)} />

      {/* 3. Hero Content Container with Translucent Frosted Glass Login Box */}
      <div
        style={{
          width: '100%',
          maxWidth: '1240px',
          margin: '0 auto',
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          position: 'relative',
          zIndex: 10,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            maxWidth: '520px',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
            pointerEvents: 'auto',
          }}
        >
          {/* Headline & Subtitle */}
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '5px 14px',
                borderRadius: '9999px',
                backgroundColor: 'rgba(79, 70, 229, 0.1)',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                border: '1px solid rgba(79, 70, 229, 0.25)',
                fontSize: '0.74rem',
                fontWeight: 700,
                color: '#4338CA',
                marginBottom: '16px',
              }}
            >
              <Cpu size={13} color="#4F46E5" />
              <span>The Intelligent ML Workbench</span>
            </div>

            <h1
              style={{
                fontSize: 'clamp(2.6rem, 5vw, 4.1rem)',
                fontWeight: 800,
                color: '#1E1B4B',
                lineHeight: 1.05,
                letterSpacing: '-0.035em',
                marginBottom: '14px',
                textShadow: '0 2px 10px rgba(255, 255, 255, 0.8)',
              }}
            >
              Train, compare & ship your models.
            </h1>

            <p
              style={{
                fontSize: '1.02rem',
                color: '#475569',
                lineHeight: 1.55,
                maxWidth: '460px',
                margin: 0,
                fontWeight: 500,
                textShadow: '0 1px 8px rgba(255, 255, 255, 0.8)',
              }}
            >
              With ModelLab, any researcher can track training runs, benchmark accuracy, and organize checkpoints. Just connect your pipeline. It’s that easy.
            </p>
          </div>

          {/* Frosted Translucent Glassmorphism Login Card */}
          <div
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.72)',
              backdropFilter: 'blur(28px) saturate(190%)',
              WebkitBackdropFilter: 'blur(28px) saturate(190%)',
              borderRadius: '26px',
              padding: '26px 30px',
              border: '1px solid rgba(255, 255, 255, 0.9)',
              boxShadow: '0 24px 60px rgba(30, 27, 75, 0.08), 0 2px 6px rgba(255, 255, 255, 0.9)',
              maxWidth: '460px',
            }}
          >
            {/* Segmented Pill Switcher */}
            <div
              style={{
                display: 'flex',
                backgroundColor: 'rgba(241, 245, 249, 0.8)',
                backdropFilter: 'blur(10px)',
                borderRadius: '9999px',
                padding: '4px',
                marginBottom: '18px',
                border: '1px solid rgba(226, 232, 240, 0.7)',
              }}
            >
              <button
                type="button"
                onClick={() => { setIsRegister(false); setError(null); }}
                style={{
                  flex: 1,
                  padding: '7px 16px',
                  borderRadius: '9999px',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: !isRegister ? '#FFFFFF' : 'transparent',
                  color: !isRegister ? '#1E1B4B' : '#64748B',
                  boxShadow: !isRegister ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setIsRegister(true); setError(null); }}
                style={{
                  flex: 1,
                  padding: '7px 16px',
                  borderRadius: '9999px',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: isRegister ? '#FFFFFF' : 'transparent',
                  color: isRegister ? '#1E1B4B' : '#64748B',
                  boxShadow: isRegister ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                Create Account
              </button>
            </div>

            {/* Input Form with Translucent Pills */}
            <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} color="#94A3B8" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="email"
                    required
                    placeholder="Enter your email address"
                    className="input-base"
                    style={{
                      paddingLeft: '40px',
                      borderRadius: '9999px',
                      backgroundColor: 'rgba(255, 255, 255, 0.88)',
                      backdropFilter: 'blur(10px)',
                      border: '1px solid rgba(203, 213, 225, 0.85)',
                      fontSize: '0.85rem',
                      height: '42px',
                    }}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                  />
                </div>
              </div>

              <div>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} color="#94A3B8" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder={isRegister ? 'Create a secure password' : 'Enter your password'}
                    className="input-base"
                    style={{
                      paddingLeft: '40px',
                      paddingRight: '40px',
                      borderRadius: '9999px',
                      backgroundColor: 'rgba(255, 255, 255, 0.88)',
                      backdropFilter: 'blur(10px)',
                      border: '1px solid rgba(203, 213, 225, 0.85)',
                      fontSize: '0.85rem',
                      height: '42px',
                    }}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '14px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: '#94A3B8',
                      padding: 2,
                    }}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {error && (
                <div style={{ fontSize: '0.8rem', color: '#DC2626', backgroundColor: 'rgba(254, 242, 242, 0.9)', padding: '8px 14px', borderRadius: '8px' }}>
                  {error}
                </div>
              )}

              {/* Pill Submit Button (Scientific Indigo-Blue Gradient) */}
              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  height: '44px',
                  borderRadius: '9999px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #4F46E5 0%, #2563EB 50%, #7C3AED 100%)',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  boxShadow: '0 8px 22px rgba(79, 70, 229, 0.38)',
                  transition: 'all 0.15s ease',
                  marginTop: '4px',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-1px)';
                  e.currentTarget.style.boxShadow = '0 10px 28px rgba(79, 70, 229, 0.48)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'none';
                  e.currentTarget.style.boxShadow = '0 8px 22px rgba(79, 70, 229, 0.38)';
                }}
              >
                <span>{loading ? 'Connecting…' : isRegister ? 'Create Free Account' : 'Sign In to Workspace'}</span>
                <ArrowRight size={15} />
              </button>
            </form>

            {/* Instant Demo Quick Pill */}
            <div style={{ marginTop: '16px', textAlign: 'center' }}>
              <button
                type="button"
                onClick={handleDemoAccess}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#475569',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Sparkles size={13} color="#4F46E5" />
                <span>Want to test without signing up? <strong style={{ color: '#4F46E5' }}>Explore Demo →</strong></span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Video Modal */}
      <CuteVideoModal
        isOpen={isVideoModalOpen}
        onClose={() => setIsVideoModalOpen(false)}
        onEnterDemo={handleDemoAccess}
      />
    </div>
  );
};