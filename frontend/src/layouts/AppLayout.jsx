import React, { useMemo, useState } from 'react';
import { NavLink, Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  Layers,
  Database,
  BookOpen,
  Sparkles,
  LogOut,
  RefreshCw,
  Menu,
  X,
  ChevronRight,
  Search,
  Settings,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMilo } from '../context/MiloContext';
import { Logo } from '../components/common/Logo';
import { CosmicBackdrop } from '../components/common/CosmicBackdrop';
import { MiloCompanion, SidebarMiloStage } from '../components/milo/MiloCompanion';

// Clean, focused sidebar matching References #3 & #4 (Experiments & Compare live inside Projects!)
const SIDEBAR_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/projects', label: 'Projects', icon: Layers },
  { to: '/datasets', label: 'Datasets', icon: Database },
  { to: '/research-library', label: 'Research Library', icon: BookOpen },
  { to: '/intelligence', label: 'Intelligence', icon: Sparkles },
];

const ROUTE_TITLES = {
  '/': 'Home',
  '/projects': 'Project Universe',
  '/datasets': 'Datasets',
  '/experiments': 'Experiments',
  '/runs': 'Runs',
  '/compare': 'Compare',
  '/model-versions': 'Model Artifacts',
  '/research-library': 'Research Library',
  '/intelligence': 'Intelligence',
  '/settings': 'Settings & API Keys',
};

export const AppLayout = () => {
  const { user, logout } = useAuth();
  const { contextState, openMilo } = useMilo();
  const navigate = useNavigate();
  const location = useLocation();
  const [refreshIndex, setRefreshIndex] = useState(0);
  const [spin, setSpin] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');

  const triggerRefresh = () => {
    setSpin(true);
    setRefreshIndex((n) => n + 1);
    setTimeout(() => setSpin(false), 650);
  };

  const breadcrumbs = useMemo(() => {
    const path = location.pathname;
    if (path === '/projects' || path.startsWith('/projects/')) {
      return [
        { label: 'Projects', to: '/projects' },
        { label: contextState.label || 'Project Universe', to: null },
      ];
    }
    const title = ROUTE_TITLES[path] || 'Workspace';
    return [{ label: title, to: null }];
  }, [location.pathname, contextState.label]);

  const handleQuickSearch = (e) => {
    e.preventDefault();
    if (!quickQuery.trim()) return;
    const q = quickQuery.trim();
    setQuickQuery('');
    openMilo({ mode: 'investigate', prompt: q });
  };

  const initials = (user?.username || user?.email || 'R').slice(0, 1).toUpperCase();

  return (
    <>
      {/* Full-Viewport Galactic Nebula + Twinkling Starfield Backdrop */}
      <CosmicBackdrop />

      <div className="app-shell">
        <div
          className={`sidebar-mobile-overlay ${mobileMenuOpen ? 'open' : ''}`}
          onClick={() => setMobileMenuOpen(false)}
        />

        {/* ================= LEFT SIDEBAR WITH LIVE 3D MILO ================= */}
        <aside className={`app-sidebar ${mobileMenuOpen ? 'open' : ''}`} aria-label="Main navigation">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Link to="/" className="sidebar-brand" onClick={() => setMobileMenuOpen(false)}>
              <Logo size={28} />
              <span>ModelLab</span>
            </Link>
            <button
              type="button"
              className="btn-icon mobile-only-close"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              style={{ display: 'none', marginBottom: 18 }}
            >
              <X size={15} />
            </button>
          </div>

          <nav className="sidebar-nav">
            {SIDEBAR_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={17} className="sidebar-link-icon" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          {/* Prominent Expressive 3D Milo + Glowing Speech Bubble (Matching Reference #3) */}
          <SidebarMiloStage onNavigateClick={() => setMobileMenuOpen(false)} />

          {/* User Footer */}
          <div
            style={{
              paddingTop: '10px',
              borderTop: '1px solid rgba(167, 139, 250, 0.14)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #7C5CFC 0%, #A78BFA 100%)',
                  color: '#F5F7FF',
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: '0 0 12px rgba(167, 139, 250, 0.45)',
                }}
              >
                {initials}
              </div>
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: 'var(--off-white)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {user?.username || 'Researcher'}
                </div>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                  {user?.email || 'Researcher'}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
              <Link
                to="/settings"
                className="btn-icon"
                style={{ width: 30, height: 30, textDecoration: 'none' }}
                onClick={() => setMobileMenuOpen(false)}
                title="Settings & API Keys"
                aria-label="Settings and API keys"
              >
                <Settings size={13} />
              </Link>
              <button
                type="button"
                className="btn-icon"
                style={{ width: 30, height: 30 }}
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut size={13} />
              </button>
            </div>
          </div>
        </aside>

        {/* ================= MAIN WORKSPACE COLUMN ================= */}
        <div className="app-main">
          <header className="app-topbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
              <button
                type="button"
                className="btn-icon mobile-menu-trigger"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                style={{ display: 'none' }}
              >
                <Menu size={16} />
              </button>

              <nav aria-label="Breadcrumb" style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                {breadcrumbs.map((crumb, index) => (
                  <React.Fragment key={`${crumb.label}-${index}`}>
                    {index > 0 && <ChevronRight size={14} color="var(--text-dim)" />}
                    {crumb.to ? (
                      <Link
                        to={crumb.to}
                        style={{
                          fontSize: '0.85rem',
                          color: 'var(--text-muted)',
                          textDecoration: 'none',
                          fontWeight: 500,
                        }}
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span
                        className="font-display"
                        style={{
                          fontSize: '0.9rem',
                          color: 'var(--off-white)',
                          fontWeight: 600,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {crumb.label}
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </nav>
            </div>

            {/* Right Utility Search + Refresh (Matching Reference #3) */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <form
                onSubmit={handleQuickSearch}
                className="hide-on-mobile"
                style={{ position: 'relative', width: '250px' }}
              >
                <Search
                  size={14}
                  color="var(--text-muted)"
                  style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)' }}
                />
                <input
                  type="text"
                  className="input-base"
                  style={{
                    height: 36,
                    paddingLeft: 35,
                    borderRadius: '9999px',
                    fontSize: '0.78rem',
                    background: 'rgba(17, 19, 34, 0.72)',
                  }}
                  placeholder="Search experiments, runs, or ask Milo…"
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                />
              </form>

              <button
                type="button"
                className="btn-icon"
                onClick={triggerRefresh}
                title="Refresh data"
                aria-label="Refresh workspace data"
              >
                <RefreshCw
                  size={14}
                  style={{ animation: spin ? 'spin 0.65s linear infinite' : 'none' }}
                />
              </button>
            </div>
          </header>

          <main className="page">
            <Outlet context={{ refreshIndex, triggerRefresh }} />
          </main>
        </div>

        {/* Slide-Over Milo Conversation Drawer */}
        <MiloCompanion />

        <style>{`
          @media (max-width: 960px) {
            .mobile-menu-trigger,
            .mobile-only-close {
              display: inline-flex !important;
            }
          }
        `}</style>
      </div>
    </>
  );
};
