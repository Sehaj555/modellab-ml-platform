import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Logo } from './Logo';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const PublicNav = ({ activeLink, onOpenVideo }) => {
  const navigate = useNavigate();
  const { loginDemo } = useAuth();
  const toast = useToast();

  const handleDemoAccess = () => {
    loginDemo();
    toast.success('Welcome to ModelLab Demo Workspace!');
    navigate('/');
  };

  const navItems = [
    { label: 'Features', path: '/features', key: 'features' },
    { label: 'Benchmarking', path: '/benchmarking', key: 'benchmarking' },
    { label: 'Documentation', path: '/docs', key: 'docs' },
  ];

  return (
    <header
      style={{
        width: '100%',
        maxWidth: '1240px',
        margin: '0 auto 24px',
        backgroundColor: 'rgba(255, 255, 255, 0.85)',
        backdropFilter: 'blur(24px) saturate(180%)',
        WebkitBackdropFilter: 'blur(24px) saturate(180%)',
        border: '1px solid rgba(255, 255, 255, 0.9)',
        boxShadow: '0 8px 28px rgba(15, 23, 42, 0.05)',
        borderRadius: '9999px',
        padding: '10px 24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        position: 'relative',
        zIndex: 30,
      }}
    >
      {/* Brand */}
      <Link
        to="/login"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          textDecoration: 'none',
          cursor: 'pointer',
        }}
        title="ModelLab Home"
      >
        <Logo size={28} />
        <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1E1B4B', letterSpacing: '-0.03em' }}>
          modellab
        </span>
      </Link>

      {/* Center Nav Links (Registry removed, links working) */}
      <nav className="hide-on-mobile" style={{ display: 'flex', gap: '32px', fontSize: '0.86rem' }}>
        {navItems.map((item) => {
          const isActive = activeLink === item.key;
          return (
            <Link
              key={item.key}
              to={item.path}
              style={{
                textDecoration: 'none',
                color: isActive ? '#4F46E5' : '#475569',
                fontWeight: isActive ? 700 : 600,
                position: 'relative',
                transition: 'color 0.15s ease',
                padding: '4px 0',
              }}
              onMouseEnter={(e) => {
                if (!isActive) e.currentTarget.style.color = '#1E1B4B';
              }}
              onMouseLeave={(e) => {
                if (!isActive) e.currentTarget.style.color = '#475569';
              }}
            >
              {item.label}
              {isActive && (
                <span
                  style={{
                    position: 'absolute',
                    bottom: -2,
                    left: 0,
                    right: 0,
                    height: '2px',
                    borderRadius: '2px',
                    backgroundColor: '#4F46E5',
                  }}
                />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Right CTA Buttons */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {onOpenVideo ? (
          <button
            type="button"
            onClick={onOpenVideo}
            className="btn btn-ghost btn-sm"
            style={{ fontSize: '0.82rem', fontWeight: 700, color: '#4F46E5' }}
          >
            Watch Video
          </button>
        ) : (
          <Link
            to="/login"
            className="btn btn-ghost btn-sm"
            style={{ fontSize: '0.82rem', fontWeight: 700, color: '#4F46E5', textDecoration: 'none' }}
          >
            Sign In
          </Link>
        )}
        <button
          type="button"
          onClick={handleDemoAccess}
          style={{
            borderRadius: '9999px',
            padding: '8px 18px',
            fontSize: '0.82rem',
            fontWeight: 700,
            backgroundColor: '#1E1B4B',
            color: '#FFFFFF',
            border: 'none',
            cursor: 'pointer',
            boxShadow: '0 4px 14px rgba(30, 27, 75, 0.25)',
            transition: 'transform 0.15s ease, box-shadow 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-1px)';
            e.currentTarget.style.boxShadow = '0 6px 18px rgba(30, 27, 75, 0.32)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'none';
            e.currentTarget.style.boxShadow = '0 4px 14px rgba(30, 27, 75, 0.25)';
          }}
        >
          Launch Demo
        </button>
      </div>
    </header>
  );
};
