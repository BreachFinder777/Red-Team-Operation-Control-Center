import React, { lazy, Suspense } from 'react';
import { useApp } from '../store/AppContext';
import { StatCard } from '../components/StatCard';
import { SeverityBadge } from '../components/SeverityBadge';
import { Finding } from '../types/index';
import { Target, ShieldAlert, GitMerge, Flame, Activity, Terminal as TermIcon, Crosshair, Users, CalendarClock, TrendingUp, Check } from 'lucide-react';
import { Link } from 'react-router-dom';

const SeverityCharts = lazy(() => import('../components/SeverityCharts'));

const HTB = '#7dd33b';
const RED = '#f47070';
const AMBER = '#f0a65a';
const PURPLE = '#a78bfa';
const BLUE = '#5da7ff';
const BORDER = '#1f2937';
const DARK_BG = '#0a0e14';
const PANEL2 = '#11161f';

export const Dashboard: React.FC = () => {
  const { activeEngagement, activeTargets, activeFindings, activeAttackPaths, state, activeToolResults, dispatch } = useApp();

  const criticalFindings = activeFindings.filter((f) => f.severity === 'critical').length;
  const highFindings = activeFindings.filter((f) => f.severity === 'high').length;
  const mediumFindings = activeFindings.filter((f) => f.severity === 'medium').length;
  const lowFindings = activeFindings.filter((f) => f.severity === 'low').length;
  const totalOpenPorts = activeTargets.reduce((acc, t) => acc + t.ports.filter((p) => p.state === 'open').length, 0);
  const recentResults = activeToolResults.slice(0, 5);
  const inScope = (activeEngagement?.scopeItems || []).filter((s) => s.inScope).length;
  const outScope = (activeEngagement?.scopeItems || []).filter((s) => !s.inScope).length;
  const confirmed = activeFindings.filter((f) => f.status === 'confirmed').length;
  const remediated = activeFindings.filter((f) => f.status === 'remediated').length;

  const sevData = [
    { label: 'CRITICAL', count: criticalFindings, color: RED },
    { label: 'HIGH', count: highFindings, color: AMBER },
    { label: 'MEDIUM', count: mediumFindings, color: BLUE },
    { label: 'LOW', count: lowFindings, color: HTB },
    { label: 'INFO', count: activeFindings.filter((f) => f.severity === 'info').length, color: PURPLE },
  ];
  const totalFindings = sevData.reduce((a, s) => a + s.count, 0);

  const scopePct = inScope + outScope > 0 ? Math.round((inScope / (inScope + outScope)) * 100) : 0;
  const remediationPct = activeFindings.length > 0 ? Math.round((remediated / activeFindings.length) * 100) : 0;

  const markRemediated = (f: Finding) => {
    if (!activeEngagement) return;
    const now = new Date().toISOString();
    dispatch({ type: 'UPDATE_FINDING', payload: { ...f, status: 'remediated', updatedAt: now } });
    dispatch({ type: 'ADD_ACTIVITY', payload: { engagementId: activeEngagement.id, action: 'Marked Finding Remediated', details: f.title, user: 'Operator', category: 'finding' } });
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 glass-panel p-6" style={{ borderColor: 'rgba(125,211,59,0.15)' }}>
        <div>
          <h1 className="text-2xl font-bold text-slate-100 font-mono flex items-center gap-2">
            <span style={{ color: HTB }}>#</span> Red Team Operation Control Center
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {activeEngagement
              ? `Active: ${activeEngagement.name} — Client: ${activeEngagement.client} — Phase: ${activeEngagement.phase.replace('-', ' ').toUpperCase()}`
              : 'No engagement selected. Create one to begin operations.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/recon" className="btn btn-primary">
            <Flame className="w-4 h-4" /> Launch Scan
          </Link>
          <Link to="/reports" className="btn btn-outline">Generate Report</Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Active Engagement" value={activeEngagement ? activeEngagement.name.slice(0, 16) : 'None'} subtitle={`${activeEngagement?.teamMembers?.length || 0} operators · ${activeEngagement?.status || 'N/A'}`} icon={CalendarClock} color="cyan" />
        <StatCard title="Targets Scoped" value={activeTargets.length} subtitle={`${totalOpenPorts} open ports discovered`} icon={Target} color="emerald" />
        <StatCard title="Critical / High Vulns" value={criticalFindings + highFindings} subtitle={`${criticalFindings} Critical · ${highFindings} High`} icon={ShieldAlert} color="red" />
        <StatCard title="Attack Chains" value={activeAttackPaths.length} subtitle="Multi-stage paths mapped" icon={GitMerge} color="purple" />
      </div>

      {/* Engagement Health Strip */}
      {activeEngagement && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="glass-panel p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-lg" style={{ background: 'rgba(125,211,59,0.08)', border: `1px solid rgba(125,211,59,0.25)` }}>
              <Crosshair className="w-4 h-4" style={{ color: HTB }} />
            </div>
            <div className="flex-1">
              <div className="text-xs text-slate-400 font-mono">SCOPE VALIDATION</div>
              <div className="text-lg font-bold font-mono text-slate-100">{scopePct}%</div>
              <div className="w-full h-1.5 mt-1 rounded-full" style={{ background: PANEL2 }}>
                <div className="h-full rounded-full" style={{ width: `${scopePct}%`, background: scopePct > 80 ? HTB : scopePct > 50 ? AMBER : RED }} />
              </div>
              <div className="text-[10px] text-slate-500 font-mono mt-1">{inScope} in-scope · {outScope} out-of-scope items</div>
            </div>
          </div>
          <div className="glass-panel p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-lg" style={{ background: 'rgba(240,166,90,0.08)', border: `1px solid rgba(240,166,90,0.25)` }}>
              <TrendingUp className="w-4 h-4" style={{ color: AMBER }} />
            </div>
            <div className="flex-1">
              <div className="text-xs text-slate-400 font-mono">REMEDIATION PROGRESS</div>
              <div className="text-lg font-bold font-mono text-slate-100">{remediationPct}%</div>
              <div className="w-full h-1.5 mt-1 rounded-full" style={{ background: PANEL2 }}>
                <div className="h-full rounded-full" style={{ width: `${remediationPct}%`, background: HTB }} />
              </div>
              <div className="text-[10px] text-slate-500 font-mono mt-1">{remediated} remediated · {confirmed} confirmed</div>
            </div>
          </div>
          <div className="glass-panel p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-lg" style={{ background: 'rgba(167,139,250,0.08)', border: `1px solid rgba(167,139,250,0.25)` }}>
              <Users className="w-4 h-4" style={{ color: PURPLE }} />
            </div>
            <div className="flex-1">
              <div className="text-xs text-slate-400 font-mono">OPERATIONS TEAM</div>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {activeEngagement.teamMembers.length === 0 ? (
                  <span className="text-sm text-slate-500">No team assigned</span>
                ) : (
                  activeEngagement.teamMembers.map((m) => (
                    <span key={m.id} className="px-2 py-0.5 rounded text-[10px] font-mono" style={{ background: `${m.role === 'lead' ? HTB : m.role === 'operator' ? BLUE : PURPLE}15`, color: m.role === 'lead' ? HTB : m.role === 'operator' ? BLUE : PURPLE, border: '1px solid currentColor' }}>
                      {m.name} · {m.role}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main 3-col Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Findings Overview ── */}
        <div className="lg:col-span-2 space-y-6">
          {/* Severity Analytics */}
          <div className="glass-panel p-5">
            <div className="flex items-center justify-between mb-4 pb-3" style={{ borderBottom: `1px solid ${BORDER}` }}>
              <h2 className="text-md font-bold font-mono text-slate-100 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4" style={{ color: HTB }} />
                Severity Distribution
              </h2>
              <span className="text-xs font-mono text-slate-500">{totalFindings} total findings</span>
            </div>

            {totalFindings === 0 ? (
              <div className="text-center py-10 text-slate-500 text-sm">
                <p>No findings yet. Launch a tool in the <Link to="/recon" style={{ color: HTB }}>Recon Workbench</Link>.</p>
              </div>
            ) : (
              <Suspense fallback={<div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-center"><div className="md:col-span-3" style={{ height: 220 }} /></div>}>
                <SeverityCharts sevData={sevData} totalFindings={totalFindings} />
              </Suspense>
            )}
          </div>

          <div className="glass-panel p-5">
            <div className="flex items-center justify-between mb-4 pb-3" style={{ borderBottom: `1px solid ${BORDER}` }}>
              <h2 className="text-md font-bold font-mono text-slate-100 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4" style={{ color: HTB }} />
                Active Findings ({activeFindings.length})
              </h2>
              <Link to="/findings" className="text-xs hover:underline" style={{ color: HTB }}>View All →</Link>
            </div>

            {activeFindings.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-sm">
                <p>No findings yet. Launch a tool in the <Link to="/recon" style={{ color: HTB }}>Recon Workbench</Link>.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {activeFindings.slice(0, 5).map((finding) => (
                  <div key={finding.id} className="p-4 rounded-lg flex items-start justify-between gap-4 transition-all" style={{ background: DARK_BG, border: `1px solid ${BORDER}` }}>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <SeverityBadge severity={finding.severity} />
                        <span className="font-semibold text-sm text-slate-200 truncate">{finding.title}</span>
                      </div>
                      <p className="text-xs text-slate-400 line-clamp-1">{finding.description}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      {finding.status !== 'remediated' && (
                        <button
                          onClick={() => markRemediated(finding)}
                          className="px-2 py-1 rounded flex items-center gap-1 text-[10px] font-mono font-semibold transition-colors"
                          style={{ color: HTB, background: 'rgba(125,211,59,0.08)', border: `1px solid rgba(125,211,59,0.3)` }}
                          title="Mark as remediated"
                        >
                          <Check className="w-3 h-3" /> Remediate
                        </button>
                      )}
                      <span className="text-xs font-mono text-slate-500">CVSS {finding.cvssScore}</span>
                      {finding.cveIds.length > 0 && <div className="text-[10px] font-mono" style={{ color: HTB }}>{finding.cveIds.join(', ')}</div>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── Recent Tool Executions ── */}
          <div className="glass-panel p-5">
            <div className="flex items-center justify-between mb-4 pb-3" style={{ borderBottom: `1px solid ${BORDER}` }}>
              <h2 className="text-md font-bold font-mono text-slate-100 flex items-center gap-2">
                <TermIcon className="w-4 h-4" style={{ color: HTB }} />
                Recent Tool Executions
              </h2>
              <Link to="/recon" className="text-xs hover:underline" style={{ color: HTB }}>Workbench →</Link>
            </div>

            {recentResults.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">
                No tools executed yet. Run a scan in the Recon Workbench.
              </p>
            ) : (
              <div className="space-y-2">
                {recentResults.map((r) => {
                  const target = activeTargets.find((t) => t.id === r.targetId);
                  return (
                    <div key={r.id} className="flex items-center justify-between p-3 rounded-lg text-xs" style={{ background: PANEL2, border: `1px solid ${BORDER}` }}>
                      <div className="flex items-center gap-3">
                        <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: r.status === 'success' ? HTB : r.status === 'error' ? RED : AMBER }} />
                        <div>
                          <span className="font-semibold text-slate-200">{r.toolName}</span>
                          <span className="text-slate-500 ml-2">on {target?.hostname || target?.ip || r.targetId}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-slate-500 font-mono">
                        <span>{r.findings?.length || 0} findings</span>
                        <span className={r.status === 'success' ? 'text-htb-green' : 'text-cyber-red'}>{r.status}</span>
                        <span>{new Date(r.endTime).toLocaleTimeString()}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ── Right Column: Targets + Activity ── */}
        <div className="space-y-6">
          {/* Targets Summary */}
          <div className="glass-panel p-5">
            <div className="flex items-center justify-between mb-4 pb-3" style={{ borderBottom: `1px solid ${BORDER}` }}>
              <h2 className="text-md font-bold font-mono text-slate-100 flex items-center gap-2">
                <Target className="w-4 h-4" style={{ color: HTB }} />
                Scoped Targets
              </h2>
              <Link to="/recon" className="text-xs hover:underline" style={{ color: HTB }}>+ Add</Link>
            </div>
            {activeTargets.length === 0 ? (
              <p className="text-xs text-slate-500">No targets in scope.</p>
            ) : (
              <div className="space-y-2">
                {activeTargets.slice(0, 6).map((t) => (
                  <div key={t.id} className="p-3 rounded-lg text-xs" style={{ background: PANEL2, border: `1px solid ${BORDER}` }}>
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold text-slate-200">{t.ip}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded" style={{ background: 'rgba(125,211,59,0.08)', color: HTB }}>
                        {t.ports.filter(p => p.state === 'open').length} open
                      </span>
                    </div>
                    {t.hostname && <p className="text-slate-500 font-mono mt-0.5 truncate">{t.hostname}</p>}
                    {t.services.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {t.services.slice(0, 4).map((s) => (
                          <span key={s} className="px-1.5 py-0.5 rounded text-[9px] font-mono" style={{ background: 'rgba(125,211,59,0.06)', color: HTB, border: '1px solid rgba(125,211,59,0.2)' }}>
                            {s}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Activity Log */}
          <div className="glass-panel p-5">
            <div className="flex items-center justify-between mb-4 pb-3" style={{ borderBottom: `1px solid ${BORDER}` }}>
              <h2 className="text-md font-bold font-mono text-slate-100 flex items-center gap-2">
                <Activity className="w-4 h-4" style={{ color: PURPLE }} />
                Activity Log
              </h2>
            </div>
            <div className="space-y-3 max-h-[320px] overflow-y-auto">
              {state.activityLog.slice(0, 15).map((act) => (
                <div key={act.id} className="text-xs pl-3" style={{ borderLeft: `2px solid ${BORDER}` }}>
                  <div className="font-medium text-slate-300">{act.action}</div>
                  <div className="text-slate-400 mt-0.5">{act.details}</div>
                  <div className="text-slate-600 font-mono text-[10px] mt-0.5">{new Date(act.timestamp).toLocaleString()}</div>
                </div>
              ))}
              {state.activityLog.length === 0 && (
                <p className="text-xs text-slate-500">No activity yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};