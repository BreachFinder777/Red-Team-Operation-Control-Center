import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Target, Radar, ShieldAlert,
  GitMerge, Flame, FileText, Grid, Wrench, Terminal as TerminalIcon, Activity,
  Globe, KeyRound, Zap, Crosshair,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { checkBackendHealth } from '../services/api';
import { colors, sev } from '../theme';

const navItems = [
  { path: '/',              label: 'Dashboard',         icon: LayoutDashboard },
  { path: '/engagements',   label: 'Engagements',       icon: Target },
  { path: '/recon',         label: 'Reconnaissance',    icon: Radar },
  { path: '/vuln-scan',     label: 'Vuln Scanning',     icon: ShieldAlert },
  { path: '/web-app',       label: 'Web App Testing',   icon: Globe },
  { path: '/brute-force',   label: 'Brute Force',       icon: KeyRound },
  { path: '/exploitation',  label: 'Exploitation',      icon: Zap },
  { path: '/post-exploitation', label: 'Post-Exploit',  icon: Crosshair },
  { path: '/vulnerabilities', label: 'Vulnerabilities', icon: ShieldAlert },
  { path: '/attack-paths',  label: 'Attack Paths',      icon: GitMerge },
  { path: '/simulation',    label: 'Simulation',        icon: Flame },
  { path: '/findings',      label: 'Findings',          icon: FileText },
  { path: '/mitre',         label: 'MITRE ATT&CK',      icon: Grid },
  { path: '/reports',       label: 'Reports',           icon: Activity },
  { path: '/tools',         label: 'Tool Manager',      icon: Wrench },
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
    <aside className="w-60 flex-shrink-0 flex flex-col h-screen overflow-hidden bg-ink border-r border-edge">
      {/* ── Brand ─────────────────────────────── */}
      <div className="px-6 py-6 flex items-center gap-3 border-b border-edge">
        <div className="w-8 h-8 flex items-center justify-center border border-signal">
          <TerminalIcon className="w-4 h-4" style={{ color: colors.signal }} />
        </div>
        <div>
          <span className="block font-mono font-semibold text-sm tracking-widest leading-none" style={{ color: colors.paper }}>
            GHOSTSEC
          </span>
          <span className="block text-[10px] text-mute mt-1 tracking-wider font-mono">
            offensive security platform
          </span>
        </div>
      </div>

      {/* ── Active Engagement Banner ───────────── */}
      {activeEngagement && (
        <div className="mx-4 mt-4 px-4 py-3 bg-panel border border-edge">
          <p className="section-label mb-1">Active Op</p>
          <p className="text-xs font-medium truncate leading-tight" style={{ color: colors.paper }}>
            {activeEngagement.name}
          </p>
          <span
            className="inline-block mt-2 px-2 h-5 leading-5 text-[9px] font-mono font-semibold uppercase tracking-widest border border-signal"
            style={{ color: colors.signal }}
          >
            {activeEngagement.phase}
          </span>
        </div>
      )}

      {/* ── Navigation ────────────────────────── */}
      <nav className="flex-1 overflow-y-auto px-4 py-4">
        <p className="section-label px-2">Navigate</p>

        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 h-8 text-[13px] font-medium border-l-2 transition-colors duration-100 ${
                  isActive
                    ? 'text-paper border-signal bg-raised'
                    : 'text-mute border-transparent hover:text-paper hover:bg-raised'
                }`
              }
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* ── Footer Status ─────────────────────── */}
      <div className="px-6 py-5 border-t border-edge space-y-2">
        <div className="flex items-center justify-between text-[11px] font-mono">
          <span className="text-mute">Database</span>
          <span className="flex items-center gap-2">
            <span
              className="status-dot"
              style={{
                background:
                  dbStatus === 'synced'
                    ? sev.low
                    : dbStatus === 'loading'
                    ? sev.medium
                    : sev.critical,
              }}
            />
            <span
              style={{
                color:
                  dbStatus === 'synced'
                    ? colors.paper
                    : dbStatus === 'loading'
                    ? colors.mute
                    : colors.mute,
              }}
            >
              {dbStatus === 'synced' ? 'Synced' : dbStatus === 'loading' ? 'Syncing…' : 'Offline'}
            </span>
          </span>
        </div>
        <div className="flex items-center justify-between text-[11px] font-mono">
          <span className="text-mute">API Server</span>
          <span className="flex items-center gap-2">
            <span
              className="status-dot"
              style={{
                background:
                  backendOnline === null
                    ? sev.medium
                    : backendOnline
                    ? sev.low
                    : sev.critical,
              }}
            />
            <span
              style={{
                color:
                  backendOnline === null
                    ? colors.mute
                    : backendOnline
                    ? colors.paper
                    : colors.mute,
              }}
            >
              {backendOnline === null ? 'Checking…' : backendOnline ? 'Online' : 'Offline'}
            </span>
          </span>
        </div>
        <div className="text-[10px] text-faint font-mono pt-1 border-t border-edge">
          :3001 · SQLite
        </div>
      </div>
    </aside>
  );
};
