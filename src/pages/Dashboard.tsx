import React, { lazy, Suspense } from 'react';
import { useApp } from '../store/AppContext';
import { StatCard } from '../components/StatCard';
import { SeverityBadge } from '../components/SeverityBadge';
import { Finding } from '../types/index';
import { Target, ShieldAlert, GitMerge, Activity, Terminal as TermIcon, Crosshair, Users, CalendarClock, TrendingUp, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { colors, sev } from '../theme';

const SeverityCharts = lazy(() => import('../components/SeverityCharts'));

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
    { label: 'CRITICAL', count: criticalFindings, color: sev.critical },
    { label: 'HIGH', count: highFindings, color: sev.high },
    { label: 'MEDIUM', count: mediumFindings, color: sev.medium },
    { label: 'LOW', count: lowFindings, color: sev.low },
    { label: 'INFO', count: activeFindings.filter((f) => f.severity === 'info').length, color: sev.info },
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
    <div className="space-y-8">
      {/* Structural page header — not a card */}
      <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-4 pb-6 border-b border-edge">
        <div>
          <h1 className="text-2xl font-semibold" style={{ color: colors.paper }}>
            Red Team Operation Control Center
          </h1>
          <p className="text-sm text-mute mt-1">
            {activeEngagement
              ? `Active: ${activeEngagement.name} — Client: ${activeEngagement.client} — Phase: ${activeEngagement.phase.replace('-', ' ').toUpperCase()}`
              : 'No engagement selected. Create one to begin operations.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/recon" className="btn btn-primary">
            <Crosshair className="w-4 h-4" /> Launch Scan
          </Link>
          <Link to="/reports" className="btn btn-outline">Generate Report</Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Active Engagement" value={activeEngagement ? activeEngagement.name.slice(0, 16) : 'None'} subtitle={`${activeEngagement?.teamMembers?.length || 0} operators · ${activeEngagement?.status || 'N/A'}`} icon={CalendarClock} />
        <StatCard title="Targets Scoped" value={activeTargets.length} subtitle={`${totalOpenPorts} open ports discovered`} icon={Target} />
        <StatCard title="Critical / High Vulns" value={criticalFindings + highFindings} subtitle={`${criticalFindings} Critical · ${highFindings} High`} icon={ShieldAlert} />
        <StatCard title="Attack Chains" value={activeAttackPaths.length} subtitle="Multi-stage paths mapped" icon={GitMerge} />
      </div>

      {/* Engagement Health Strip */}
      {activeEngagement && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="panel px-5 py-4 flex items-center gap-4">
            <div className="w-9 h-9 flex items-center justify-center border border-signal shrink-0">
              <Crosshair className="w-4 h-4" style={{ color: colors.signal }} />
            </div>
            <div className="flex-1">
              <div className="section-label mb-1">Scope Validation</div>
              <div className="text-lg font-semibold font-mono" style={{ color: colors.paper }}>{scopePct}%</div>
              <div className="w-full h-1.5 mt-2 bg-ink border border-edge">
                <div className="h-full" style={{ width: `${scopePct}%`, background: scopePct > 80 ? sev.low : scopePct > 50 ? sev.medium : sev.critical }} />
              </div>
              <div className="text-[10px] text-mute font-mono mt-2">{inScope} in-scope · {outScope} out-of-scope items</div>
            </div>
          </div>
          <div className="panel px-5 py-4 flex items-center gap-4">
            <div className="w-9 h-9 flex items-center justify-center border border-signal shrink-0">
              <TrendingUp className="w-4 h-4" style={{ color: colors.signal }} />
            </div>
            <div className="flex-1">
              <div className="section-label mb-1">Remediation Progress</div>
              <div className="text-lg font-semibold font-mono" style={{ color: colors.paper }}>{remediationPct}%</div>
              <div className="w-full h-1.5 mt-2 bg-ink border border-edge">
                <div className="h-full" style={{ width: `${remediationPct}%`, background: colors.signal }} />
              </div>
              <div className="text-[10px] text-mute font-mono mt-2">{remediated} remediated · {confirmed} confirmed</div>
            </div>
          </div>
          <div className="panel px-5 py-4 flex items-center gap-4">
            <div className="w-9 h-9 flex items-center justify-center border border-signal shrink-0">
              <Users className="w-4 h-4" style={{ color: colors.signal }} />
            </div>
            <div className="flex-1">
              <div className="section-label mb-1">Operations Team</div>
              <div className="flex flex-wrap gap-2 mt-1">
                {activeEngagement.teamMembers.length === 0 ? (
                  <span className="text-sm text-mute">No team assigned</span>
                ) : (
                  activeEngagement.teamMembers.map((m) => (
                    <span key={m.id} className="px-2 h-5 leading-5 text-[10px] font-mono border" style={{ color: colors.paper, borderColor: colors.edge }}>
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
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* ── Findings Overview ── */}
        <div className="lg:col-span-2 space-y-8">
          {/* Severity Analytics */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold flex items-center gap-2" style={{ color: colors.paper }}>
                <ShieldAlert className="w-4 h-4" style={{ color: colors.signal }} />
                Severity Distribution
              </h2>
              <span className="text-xs font-mono text-mute">{totalFindings} total findings</span>
            </div>

            {totalFindings === 0 ? (
              <div className="panel px-6 py-10 text-center text-mute text-sm">
                <p>No findings yet. Launch a tool in the <Link to="/recon" style={{ color: colors.signal }}>Recon Workbench</Link>.</p>
              </div>
            ) : (
              <Suspense fallback={<div className="grid grid-cols-1 md:grid-cols-5 gap-8 items-center"><div className="md:col-span-3" style={{ height: 220 }} /></div>}>
                <div className="panel px-5 py-6">
                  <SeverityCharts sevData={sevData} totalFindings={totalFindings} />
                </div>
              </Suspense>
            )}
          </section>

          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold flex items-center gap-2" style={{ color: colors.paper }}>
                <ShieldAlert className="w-4 h-4" style={{ color: colors.signal }} />
                Active Findings ({activeFindings.length})
              </h2>
              <Link to="/findings" className="text-xs hover:underline" style={{ color: colors.signal }}>View All →</Link>
            </div>

            {activeFindings.length === 0 ? (
              <div className="panel px-6 py-8 text-center text-mute text-sm">
                <p>No findings yet. Launch a tool in the <Link to="/recon" style={{ color: colors.signal }}>Recon Workbench</Link>.</p>
              </div>
            ) : (
              <div className="divide-y divide-edge border border-edge bg-panel">
                {activeFindings.slice(0, 5).map((finding) => (
                  <div key={finding.id} className="px-4 py-4 flex items-start justify-between gap-4 hover:bg-raised transition-colors">
                    <div className="min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        <SeverityBadge severity={finding.severity} />
                        <span className="font-medium text-sm" style={{ color: colors.paper }}>{finding.title}</span>
                      </div>
                      <p className="text-xs text-mute line-clamp-1">{finding.description}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      {finding.status !== 'remediated' && (
                        <button
                          onClick={() => markRemediated(finding)}
                          className="btn btn-ghost !h-6 !px-2 text-[10px] font-mono"
                          title="Mark as remediated"
                        >
                          <Check className="w-3 h-3" /> Remediate
                        </button>
                      )}
                      <span className="text-xs font-mono text-mute">CVSS {finding.cvssScore}</span>
                      {finding.cveIds.length > 0 && <div className="text-[10px] font-mono" style={{ color: colors.signal }}>{finding.cveIds.join(', ')}</div>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* ── Recent Tool Executions ── */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold flex items-center gap-2" style={{ color: colors.paper }}>
                <TermIcon className="w-4 h-4" style={{ color: colors.signal }} />
                Recent Tool Executions
              </h2>
              <Link to="/recon" className="text-xs hover:underline" style={{ color: colors.signal }}>Workbench →</Link>
            </div>

            {recentResults.length === 0 ? (
              <p className="text-xs text-mute text-center py-4">No tools executed yet. Run a scan in the Recon Workbench.</p>
            ) : (
              <div className="divide-y divide-edge border border-edge bg-panel">
                {recentResults.map((r) => {
                  const target = activeTargets.find((t) => t.id === r.targetId);
                  return (
                    <div key={r.id} className="flex items-center justify-between px-4 py-3 text-xs hover:bg-raised transition-colors">
                      <div className="flex items-center gap-3">
                        <span className="w-2 h-2 flex-shrink-0" style={{ background: r.status === 'success' ? sev.low : r.status === 'error' ? sev.critical : sev.medium }} />
                        <div>
                          <span className="font-medium" style={{ color: colors.paper }}>{r.toolName}</span>
                          <span className="text-mute ml-2">on {target?.hostname || target?.ip || r.targetId}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-6 text-mute font-mono">
                        <span>{r.findings?.length || 0} findings</span>
                        <span style={{ color: r.status === 'success' ? sev.low : r.status === 'error' ? sev.critical : sev.medium }}>{r.status}</span>
                        <span>{new Date(r.endTime).toLocaleTimeString()}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* ── Right Column: Targets + Activity ── */}
        <div className="space-y-8">
          {/* Targets Summary */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold flex items-center gap-2" style={{ color: colors.paper }}>
                <Target className="w-4 h-4" style={{ color: colors.signal }} />
                Scoped Targets
              </h2>
              <Link to="/recon" className="text-xs hover:underline" style={{ color: colors.signal }}>+ Add</Link>
            </div>
            {activeTargets.length === 0 ? (
              <p className="text-xs text-mute">No targets in scope.</p>
            ) : (
              <div className="divide-y divide-edge border border-edge bg-panel">
                {activeTargets.slice(0, 6).map((t) => (
                  <div key={t.id} className="px-4 py-3 text-xs hover:bg-raised transition-colors">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-medium" style={{ color: colors.paper }}>{t.ip}</span>
                      <span className="text-[10px] font-mono px-2 border" style={{ color: colors.signal, borderColor: colors.edge }}>
                        {t.ports.filter(p => p.state === 'open').length} open
                      </span>
                    </div>
                    {t.hostname && <p className="text-mute font-mono mt-1 truncate">{t.hostname}</p>}
                    {t.services.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {t.services.slice(0, 4).map((s) => (
                          <span key={s} className="px-2 h-5 leading-5 text-[9px] font-mono border border-edge text-mute">
                            {s}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Activity Log */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold flex items-center gap-2" style={{ color: colors.paper }}>
                <Activity className="w-4 h-4" style={{ color: colors.signal }} />
                Activity Log
              </h2>
            </div>
            <div className="panel px-5 py-4 space-y-4 max-h-[320px] overflow-y-auto">
              {state.activityLog.slice(0, 15).map((act) => (
                <div key={act.id} className="text-xs pl-3 border-l-2" style={{ borderColor: colors.edge }}>
                  <div className="font-medium" style={{ color: colors.paper }}>{act.action}</div>
                  <div className="text-mute mt-1">{act.details}</div>
                  <div className="text-faint font-mono text-[10px] mt-1">{new Date(act.timestamp).toLocaleString()}</div>
                </div>
              ))}
              {state.activityLog.length === 0 && (
                <p className="text-xs text-mute">No activity yet.</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
