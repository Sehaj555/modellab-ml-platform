import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Logo } from './Logo';

export const PublicNav = ({ activeLink, onSignIn, onGetStarted }) => {
  const navItems = [
    { label: 'Explore', path: '/login#explore', key: 'explore', isHash: true },
    { label: 'Features', path: '/features', key: 'features' },
    { label: 'Universe', path: '/benchmarking', key: 'benchmarking' },
    { label: 'Docs', path: '/docs', key: 'docs' },
  ];

  return (
    <header
      style={{
        width: '100%',
        maxWidth: '1280px',
        margin: '0 auto',
        padding: '18px clamp(16px, 3vw, 32px)',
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
          display: 'inline-flex',
          alignItems: 'center',
          gap: '10px',
          textDecoration: 'none',
        }}
        aria-label="ModelLab Home"
      >
        <Logo size={30} />
        <span
          className="font-display"
          style={{
            fontSize: '1.22rem',
            fontWeight: 700,
            color: 'var(--off-white)',
            letterSpacing: '-0.025em',
          }}
        >
          ModelLab
        </span>
      </Link>

      {/* Center Nav */}
      <nav
        className="hide-on-mobile"
        aria-label="Primary"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '32px',
          fontSize: '0.88rem',
        }}
      >
        {navItems.map((item) => {
          const isActive = activeLink === item.key;
          if (item.isHash && window.location.pathname === '/login') {
            return (
              <a
                key={item.key}
                href="#explore"
                style={{
                  textDecoration: 'none',
                  color: isActive ? 'var(--off-white)' : 'var(--text-secondary)',
                  fontWeight: isActive ? 600 : 500,
                  transition: 'color var(--transition-fast)',
                }}
              >
                {item.label}
              </a>
            );
          }
          return (
            <Link
              key={item.key}
              to={item.isHash ? '/login' : item.path}
              style={{
                textDecoration: 'none',
                color: isActive ? 'var(--off-white)' : 'var(--text-secondary)',
                fontWeight: isActive ? 600 : 500,
                position: 'relative',
                padding: '4px 0',
                transition: 'color var(--transition-fast)',
              }}
            >
              {item.label}
              {isActive && (
                <span
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: -4,
                    height: 2,
                    borderRadius: 999,
                    background: 'var(--grad-aurora)',
                  }}
                />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Right Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        {onSignIn ? (
          <button type="button" onClick={onSignIn} className="btn btn-secondary btn-sm">
            Sign in
          </button>
        ) : (
          <Link to="/login" className="btn btn-secondary btn-sm">
            Sign in
          </Link>
        )}

        {onGetStarted ? (
          <button type="button" onClick={onGetStarted} className="btn btn-primary btn-sm">
            <span>Get Started</span>
            <ArrowRight size={14} />
          </button>
        ) : (
          <Link to="/login?auth=register" className="btn btn-primary btn-sm">
            <span>Get Started</span>
            <ArrowRight size={14} />
          </Link>
        )}
      </div>
    </header>
  );
};
