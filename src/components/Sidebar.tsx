import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Target, Radar, ShieldAlert,
  GitMerge, Flame, FileText, Grid, Wrench, Shield,
  Activity, ChevronRight, Terminal as TerminalIcon,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { checkBackendHealth } from '../services/api';

const navItems = [
  { path: '/',              label: 'Dashboard',         icon: LayoutDashboard, color: 'text-htb-green' },
  { path: '/engagements',   label: 'Engagements',       icon: Target,          color: 'text-cyber-amber' },
  { path: '/recon',         label: 'Reconnaissance',    icon: Radar,           color: 'text-htb-green' },
  { path: '/vulnerabilities', label: 'Vulnerabilities', icon: ShieldAlert,     color: 'text-cyber-red' },
  { path: '/attack-paths',  label: 'Attack Paths',      icon: GitMerge,        color: 'text-cyber-purple' },
  { path: '/simulation',    label: 'Simulation',        icon: Flame,           color: 'text-cyber-amber' },
  { path: '/findings',      label: 'Findings',          icon: FileText,        color: 'text-cyber-blue' },
  { path: '/mitre',         label: 'MITRE ATT&CK',      icon: Grid,            color: 'text-htb-green' },
  { path: '/reports',       label: 'Reports',           icon: Activity,        color: 'text-cyber-amber' },
  { path: '/tools',         label: 'Tool Manager',      icon: Wrench,          color: 'text-htb-green' },
];

export const Sidebar: React.FC = () => {
  const { activeEngagement, dbStatus } = useApp();
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);

  useEffect(() => {
    checkBackendHealth().then((h) => setBackendOnline(h !== null));
    const interval = setInterval(() => {
      checkBackendHealth().then((h) => setBackendOnline(h !== null));
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  return (
    <aside
      className="w-60 flex-shrink-0 flex flex-col h-screen overflow-hidden"
      style={{
        background: 'rgba(13, 17, 23, 0.98)',
        borderRight: '1px solid rgba(255,255,255,0.06)',
        boxShadow: '2px 0 12px rgba(0,0,0,0.5)',
      }}
    >
      {/* ── Brand ─────────────────────────────── */}
      <div
        className="px-5 py-4 flex items-center gap-3"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
      >
        {/* HTB-style cube icon */}
        <div
          className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{
            background: 'linear-gradient(135deg, #161d29 0%, #11161f 100%)',
            border: '1px solid rgba(125,211,59,0.35)',
          }}
        >
          <TerminalIcon className="w-4.5 h-4.5" style={{ color: '#7dd33b', width: 18, height: 18 }} />
        </div>
        <div>
          <span
            className="block font-bold text-base tracking-widest font-mono leading-none"
            style={{ color: '#7dd33b' }}
          >
            REDOPS
          </span>
          <span className="block text-[10px] text-slate-500 mt-0.5 tracking-wider font-mono">
            red team platform
          </span>
        </div>
      </div>

      {/* ── Active Engagement Banner ───────────── */}
      {activeEngagement && (
        <div
          className="mx-3 mt-3 px-3 py-2.5 rounded-lg"
          style={{
            background: 'rgba(125,211,59,0.05)',
            border: '1px solid rgba(125,211,59,0.18)',
          }}
        >
          <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-slate-500 mb-1">
            Active Op
          </p>
          <p className="text-xs font-semibold truncate leading-tight" style={{ color: '#7dd33b' }}>
            {activeEngagement.name}
          </p>
          <span
            className="inline-block mt-1.5 px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-widest font-mono"
            style={{ background: 'rgba(125,211,59,0.12)', color: '#7dd33b' }}
          >
            {activeEngagement.phase}
          </span>
        </div>
      )}

      {/* ── Navigation ────────────────────────── */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
        <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-slate-600 px-2 mb-2 mt-1">
          Navigation
        </p>

        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 relative ${
                  isActive
                    ? 'text-slate-100'
                    : 'text-slate-500 hover:text-slate-200'
                }`
              }
              style={({ isActive }) =>
                isActive
                  ? {
                      background: 'rgba(125,211,59,0.09)',
                      border: '1px solid rgba(125,211,59,0.22)',
                      boxShadow: 'inset 2px 0 0 #7dd33b',
                    }
                  : { border: '1px solid transparent' }
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`w-4 h-4 flex-shrink-0 transition-colors`}
                    style={{ color: isActive ? '#7dd33b' : undefined }}
                  />
                  <span className="flex-1 text-[13px]">{item.label}</span>
                  {isActive && (
                    <ChevronRight className="w-3 h-3" style={{ color: 'rgba(125,211,59,0.6)' }} />
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* ── Footer Status ─────────────────────── */}
      <div
        className="px-4 py-3.5"
        style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
      >
        <div className="flex items-center justify-between text-[11px] mb-1.5">
          <span className="text-slate-500 font-mono">Database</span>
          <span className="flex items-center gap-1.5">
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{
                background:
                  dbStatus === 'synced'
                    ? '#7dd33b'
                    : dbStatus === 'loading'
                    ? '#f0a65a'
                    : '#f47070',
              }}
            />
            <span
              style={{
                color:
                  dbStatus === 'synced'
                    ? '#7dd33b'
                    : dbStatus === 'loading'
                    ? '#f0a65a'
                    : '#64748b',
              }}
            >
              {dbStatus === 'synced' ? 'Synced' : dbStatus === 'loading' ? 'Syncing...' : 'Offline'}
            </span>
          </span>
        </div>
        <div className="flex items-center justify-between text-[11px] mb-1.5">
          <span className="text-slate-500 font-mono">API Server</span>
          <span className="flex items-center gap-1.5">
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{
                background:
                  backendOnline === null
                    ? '#f0a65a'
                    : backendOnline
                    ? '#7dd33b'
                    : '#f47070',
              }}
            />
            <span
              style={{
                color:
                  backendOnline === null
                    ? '#f0a65a'
                    : backendOnline
                    ? '#7dd33b'
                    : '#64748b',
              }}
            >
              {backendOnline === null
                ? 'Checking...'
                : backendOnline
                ? 'Online'
                : 'Offline'}
            </span>
          </span>
        </div>
        <div className="text-[10px] text-slate-600 font-mono">localhost:3001 · SQLite</div>
      </div>
    </aside>
  );
};
