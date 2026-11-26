import React, { useState } from 'react';
import { NavLink, Link, Outlet, useNavigate } from 'react-router-dom';
import { LogOut, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Logo } from '../components/common/Logo';

const links = [
  ['/', 'Workspace', true],
  ['/projects', 'Projects'],
  ['/research-library', 'Research Library'],
];

export const AppLayout = () => {
  const { user, logout, isDemo } = useAuth();
  const navigate = useNavigate();
  const [refreshIndex, setRefreshIndex] = useState(0);
  const [spin, setSpin] = useState(false);

  const refresh = () => {
    setSpin(true);
    setRefreshIndex((n) => n + 1);
    setTimeout(() => setSpin(false), 600);
  };

  return (
    <>
      <header className="nav">
        <Link to="/" className="nav-brand" aria-label="modellab home"><Logo size={28} />modellab</Link>
        <nav className="nav-links" aria-label="Main">
          {links.map(([to, label, end]) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? 'active' : '')}>{label}</NavLink>
          ))}
        </nav>
        {isDemo && <span className="demo-pill">Demo data</span>}
        <button className="btn-icon" onClick={refresh} title="Refresh data" aria-label="Refresh data">
          <RefreshCw size={14} style={{ animation: spin ? 'spin .7s linear infinite' : 'none' }} />
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="hide-on-mobile" style={{ fontSize: '.84rem', color: '#1E1B4B', fontWeight: 600 }}>{user?.username}</span>
          <button className="btn btn-ghost btn-sm" onClick={() => { logout(); navigate('/login'); }} title="Sign out" style={{ padding: '4px 10px', fontSize: '0.78rem', color: '#64748B', gap: '6px' }}>
            <LogOut size={13} />
            <span>Sign out</span>
          </button>
        </div>
      </header>
      <main className="page">
        <Outlet context={{ refreshIndex, triggerRefresh: refresh }} />
      </main>
    </>
  );
};
