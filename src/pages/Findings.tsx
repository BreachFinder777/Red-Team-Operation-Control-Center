import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../store/AppContext';
import { SeverityBadge } from '../components/SeverityBadge';
import { FileText, Plus, Trash2, Edit3, Check, X, Paperclip, TerminalSquare, Link2, UserCheck, Clock } from 'lucide-react';
import { Modal } from '../components/Modal';
import { CVSSCalculator, calculateCVSS, CVSSMetrics, ratingColor } from '../components/CVSSCalculator';
import { Finding, Severity, FindingStatus, Evidence } from '../types/index';
import { useSessionState } from '../hooks/useSessionState';
import { v4 as uuidv4 } from 'uuid';
import { colors, sev, rating } from '../theme';

const SEVERITIES: Severity[] = ['critical', 'high', 'medium', 'low', 'info'];
const STATUSES: FindingStatus[] = ['draft', 'confirmed', 'reported', 'remediated', 'accepted-risk'];
const EVIDENCE_TYPES: Evidence['type'][] = ['command-output', 'screenshot', 'log', 'request-response', 'note', 'file', 'pcap'];

const statusColor: Record<FindingStatus, string> = {
  draft: colors.faint,
  confirmed: sev.high,
  reported: sev.medium,
  remediated: sev.low,
  'accepted-risk': sev.critical,
};

const CategoryBadge: React.FC<{ category: FindingStatus }> = ({ category }) => {
  const c = statusColor[category];
  return (
    <span className="badge text-[10px]" style={{ color: c, borderColor: c, background: `${c}14` }}>
      {category.replace('-', ' ')}
    </span>
  );
};

interface FindingForm {
  title: string;
  description: string;
  severity: Severity;
  cvssScore: number;
  metrics: CVSSMetrics;
  remediation: string;
  impact: string;
  targetId: string;
  status: FindingStatus;
  cveInput: string;
  mitretechniqueIds: string;
  affectedAsset: string;
  businessImpact: string;
  technicalDetails: string;
  references: string;
  assignedTo: string;
  stepsToReproduce: string;
  evidence: Evidence[];
}

const defaultMetrics: CVSSMetrics = { AV: 'N', AC: 'L', PR: 'N', UI: 'N', S: 'U', C: 'H', I: 'H', A: 'H' };

const emptyForm = (targetId: string): FindingForm => ({
  title: '', description: '', severity: 'high', cvssScore: 7.5, metrics: defaultMetrics,
  remediation: '', impact: '', targetId,
  status: 'confirmed', cveInput: '', mitretechniqueIds: '',
  affectedAsset: '', businessImpact: '', technicalDetails: '', references: '',
  assignedTo: '', stepsToReproduce: '', evidence: [],
});

export const Findings: React.FC = () => {
  const { activeEngagement, activeTargets, activeFindings, dispatch } = useApp();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useSessionState<string>('findings.statusFilter', 'all');
  const [severityFilter, setSeverityFilter] = useSessionState<string>('findings.severityFilter', 'all');
  const [search, setSearch] = useSessionState<string>('findings.search', '');
  const [form, setForm] = useState<FindingForm>(emptyForm(activeTargets[0]?.id || ''));
  const [evidenceDraft, setEvidenceDraft] = useState({ type: 'command-output' as Evidence['type'], title: '', content: '' });

  const openAdd = () => {
    setForm(emptyForm(activeTargets[0]?.id || ''));
    setEditingId(null);
    setIsModalOpen(true);
  };

  const openEdit = (f: Finding) => {
    setForm({
      title: f.title,
      description: f.description,
      severity: f.severity,
      cvssScore: f.cvssScore,
      metrics: f.cvssVector ? parseVector(f.cvssVector.vectorString) : defaultMetrics,
      remediation: f.remediation,
      impact: f.impact,
      targetId: f.targetId,
      status: f.status,
      cveInput: f.cveIds.join(', '),
      mitretechniqueIds: f.mitretechniqueIds.join(', '),
      affectedAsset: f.affectedAsset || '',
      businessImpact: f.businessImpact || '',
      technicalDetails: f.technicalDetails || '',
      references: (f.references || []).join('\n'),
      assignedTo: f.assignedTo || '',
      stepsToReproduce: f.stepsToReproduce,
      evidence: f.evidence,
    });
    setEditingId(f.id);
    setIsModalOpen(true);
  };

  const handleMetricsChange = (_m: CVSSMetrics, r: { score: number; vector: string; rating: string }) => {
    setForm((prev) => ({ ...prev, cvssScore: r.score }));
  };

  const addEvidence = () => {
    if (!evidenceDraft.title.trim()) return;
    const item: Evidence = {
      id: uuidv4(),
      type: evidenceDraft.type,
      title: evidenceDraft.title,
      content: evidenceDraft.content,
      timestamp: new Date().toISOString(),
    };
    setForm((prev) => ({ ...prev, evidence: [...prev.evidence, item] }));
    setEvidenceDraft({ type: 'command-output', title: '', content: '' });
  };

  const removeEvidence = (id: string) => {
    setForm((prev) => ({ ...prev, evidence: prev.evidence.filter((e) => e.id !== id) }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEngagement) return;

    const cveIds = form.cveInput.split(',').map((s) => s.trim()).filter(Boolean);
    const mitreIds = form.mitretechniqueIds.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);
    const references = form.references.split('\n').map((s) => s.trim()).filter(Boolean);
    const now = new Date().toISOString();
    const { vector } = calculateCVSS(form.metrics);

    if (editingId) {
      const existing = activeFindings.find((f) => f.id === editingId);
      if (!existing) return;
      const updated: Finding = {
        ...existing,
        title: form.title,
        description: form.description,
        severity: form.severity,
        status: form.status,
        cvssScore: Number(form.cvssScore),
        cvssVector: { vectorString: vector, version: '3.1', attackVector: form.metrics.AV, attackComplexity: form.metrics.AC, privilegesRequired: form.metrics.PR, userInteraction: form.metrics.UI, scope: form.metrics.S, confidentiality: form.metrics.C, integrity: form.metrics.I, availability: form.metrics.A },
        cveIds,
        mitretechniqueIds: mitreIds.length > 0 ? mitreIds : existing.mitretechniqueIds,
        remediation: form.remediation,
        impact: form.impact,
        affectedAsset: form.affectedAsset,
        businessImpact: form.businessImpact,
        technicalDetails: form.technicalDetails,
        references,
        assignedTo: form.assignedTo,
        stepsToReproduce: form.stepsToReproduce,
        evidence: form.evidence,
        updatedAt: now,
      };
      dispatch({ type: 'UPDATE_FINDING', payload: updated });
      dispatch({ type: 'ADD_ACTIVITY', payload: { engagementId: activeEngagement.id, action: 'Updated Finding', details: form.title, user: 'Operator', category: 'finding' } });
    } else {
      const newFinding: Finding = {
        id: uuidv4(),
        engagementId: activeEngagement.id,
        targetId: form.targetId || activeTargets[0]?.id || '',
        title: form.title,
        description: form.description,
        severity: form.severity,
        status: form.status,
        cvssScore: Number(form.cvssScore),
        cvssVector: { vectorString: vector, version: '3.1', attackVector: form.metrics.AV, attackComplexity: form.metrics.AC, privilegesRequired: form.metrics.PR, userInteraction: form.metrics.UI, scope: form.metrics.S, confidentiality: form.metrics.C, integrity: form.metrics.I, availability: form.metrics.A },
        cveIds,
        mitretechniqueIds: mitreIds,
        evidence: form.evidence,
        remediation: form.remediation,
        impact: form.impact,
        stepsToReproduce: form.stepsToReproduce,
        affectedAsset: form.affectedAsset,
        businessImpact: form.businessImpact,
        technicalDetails: form.technicalDetails,
        references,
        assignedTo: form.assignedTo,
        createdAt: now,
        updatedAt: now,
      };
      dispatch({ type: 'ADD_FINDING', payload: newFinding });
      dispatch({ type: 'ADD_ACTIVITY', payload: { engagementId: activeEngagement.id, action: 'Added Finding', details: form.title, user: 'Operator', category: 'finding' } });
    }

    setIsModalOpen(false);
    setEditingId(null);
  };

  const markRemediated = (f: Finding) => {
    if (!activeEngagement) return;
    const now = new Date().toISOString();
    dispatch({ type: 'UPDATE_FINDING', payload: { ...f, status: 'remediated', updatedAt: now } });
    dispatch({ type: 'ADD_ACTIVITY', payload: { engagementId: activeEngagement.id, action: 'Marked Finding Remediated', details: f.title, user: 'Operator', category: 'finding' } });
  };

  const filtered = useMemo(() => {
    return activeFindings.filter((f) => {
      const matchSearch = !search || f.title.toLowerCase().includes(search.toLowerCase()) || f.cveIds.join(',').toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === 'all' || f.status === statusFilter;
      const matchSev = severityFilter === 'all' || f.severity === severityFilter;
      return matchSearch && matchStatus && matchSev;
    });
  }, [activeFindings, search, statusFilter, severityFilter]);

  const sevCounts = SEVERITIES.reduce((acc, s) => { acc[s] = activeFindings.filter((f) => f.severity === s).length; return acc; }, {} as Record<Severity, number>);

  const sevColorMap: Record<Severity, string> = {
    critical: sev.critical,
    high: sev.high,
    medium: sev.medium,
    low: sev.low,
    info: sev.info,
  };

  return (
    <div className="space-y-8">
      {/* Structural page header — not a card */}
      <div className="flex items-end justify-between gap-4 pb-6 border-b border-edge">
        <div>
          <h1 className="text-2xl font-semibold flex items-center gap-2" style={{ color: colors.paper }}>
            <FileText className="w-5 h-5" style={{ color: colors.signal }} />
            Findings & Evidence
          </h1>
          <p className="text-sm text-mute mt-1">Document, score with CVSS 3.1, classify, and attach forensic evidence per finding.</p>
        </div>
        <button onClick={openAdd} className="btn btn-primary">
          <Plus className="w-4 h-4" /> Add Finding
        </button>
      </div>

      {/* Severity Summary Bar — functional filter, not decorated cards */}
      <div className="grid grid-cols-5 gap-4 border-b border-edge pb-4">
        {SEVERITIES.map((s) => (
          <button
            key={s}
            className={`px-4 py-3 text-left border transition-colors duration-100 ${
              severityFilter === s ? 'bg-raised border-edge' : 'bg-transparent border-transparent hover:bg-raised hover:border-edge'
            }`}
            onClick={() => setSeverityFilter(severityFilter === s ? 'all' : s)}
          >
            <div className="text-2xl font-semibold font-mono" style={{ color: sevColorMap[s] }}>{sevCounts[s]}</div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-mute">{s}</div>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <input type="text" className="input-field flex-1 min-w-[200px]" placeholder="Search findings, CVEs…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input-field w-44" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All Statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace('-', ' ')}</option>)}
        </select>
        <select className="input-field w-40" value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
          <option value="all">All Severities</option>
          {SEVERITIES.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
        </select>
        <span className="text-xs font-mono text-mute ml-auto">{filtered.length} / {activeFindings.length} findings</span>
      </div>

      {/* Findings List */}
      <div className="space-y-6">
        {filtered.length === 0 ? (
          <div className="panel px-6 py-10 text-center text-mute">
            <FileText className="w-8 h-8 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No findings match your filters. Run scans in <Link className="underline" to="/recon" style={{ color: colors.signal }}>Recon</Link> or add manually.</p>
          </div>
        ) : (
          filtered.map((finding) => {
            const target = activeTargets.find((t) => t.id === finding.targetId);
            return (
              <div key={finding.id} className="border border-edge bg-panel p-6 space-y-4">
                {/* Top row */}
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-3">
                      <SeverityBadge severity={finding.severity} />
                      <CategoryBadge category={finding.status} />
                      <span className="text-xs font-mono font-semibold" style={{ color: ratingColor(finding.severity) }}>
                        CVSS {finding.cvssScore.toFixed(1)}
                      </span>
                      {finding.assignedTo && (
                        <span className="flex items-center gap-1 text-[10px] font-mono text-mute">
                          <UserCheck className="w-3 h-3" /> {finding.assignedTo}
                        </span>
                      )}
                    </div>
                    <h3 className="font-semibold text-base" style={{ color: colors.paper }}>{finding.title}</h3>
                    <div className="flex flex-wrap gap-3 text-xs font-mono text-mute">
                      {finding.cveIds.map((c) => <span key={c} style={{ color: colors.signal }}>{c}</span>)}
                      {finding.mitretechniqueIds.map((t) => <span key={t} style={{ color: sev.info }}>{t}</span>)}
                    </div>
                    {finding.affectedAsset && (
                      <div className="text-[11px] font-mono text-mute">
                        <Link2 className="w-3 h-3 inline mr-1" style={{ color: colors.signal }} />Affected: <span style={{ color: colors.signal }}>{finding.affectedAsset}</span>
                        {target && <span className="text-mute"> — {target.hostname || target.ip}</span>}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {finding.status !== 'remediated' && (
                      <button
                        onClick={() => markRemediated(finding)}
                        className="btn btn-ghost !h-7 !px-2 text-[10px] font-mono"
                        title="Mark as remediated"
                      >
                        <Check className="w-3.5 h-3.5" /> Remediate
                      </button>
                    )}
                    <button onClick={() => openEdit(finding)} className="btn btn-ghost !h-7 !w-7 !px-0" title="Edit">
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button onClick={() => dispatch({ type: 'DELETE_FINDING', payload: finding.id })} className="btn btn-ghost !h-7 !w-7 !px-0 text-sev-critical" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-xs leading-relaxed" style={{ color: colors.paper }}>{finding.description}</p>

                {/* Impact + Remediation */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="px-3 py-3 bg-ink border border-edge">
                    <span className="section-label block mb-1">Impact</span>
                    <span className="text-mute">{finding.impact || finding.businessImpact || 'Not documented'}</span>
                  </div>
                  <div className="px-3 py-3 bg-ink border border-edge">
                    <span className="section-label block mb-1">Remediation</span>
                    <span style={{ color: colors.signal }}>{finding.remediation || 'Not documented'}</span>
                  </div>
                </div>

                {/* Evidence */}
                {finding.evidence.length > 0 && (
                  <div className="space-y-3">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-faint flex items-center gap-1">
                      <Paperclip className="w-3 h-3" /> Evidence ({finding.evidence.length})
                    </span>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {finding.evidence.map((ev) => (
                        <div key={ev.id} className="px-3 py-3 text-xs font-mono overflow-x-auto bg-ink border border-edge" style={{ color: colors.mute }}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-mute flex items-center gap-1">
                              <TerminalSquare className="w-3 h-3" /> {ev.type.replace('-', ' ')} — {ev.title}
                            </span>
                            <span className="text-[9px] text-faint">{new Date(ev.timestamp).toLocaleDateString()}</span>
                          </div>
                          <pre className="whitespace-pre-wrap">{ev.content.substring(0, 250)}{ev.content.length > 250 ? '...' : ''}</pre>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {finding.verifiedAt && (
                  <div className="flex items-center gap-1 text-[10px] font-mono text-mute">
                    <Clock className="w-3 h-3" /> Verified {new Date(finding.verifiedAt).toLocaleString()}
                  </div>
                )}

                {/* Timestamps */}
                <div className="flex flex-wrap items-center gap-4 pt-3 text-[10px] font-mono text-mute border-t border-edge">
                  {finding.createdAt ? (
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Created {new Date(finding.createdAt).toLocaleString()}
                    </span>
                  ) : (
                    <span className="text-faint">No timestamp recorded</span>
                  )}
                  {finding.createdAt && finding.updatedAt && finding.updatedAt !== finding.createdAt && (
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Updated {new Date(finding.updatedAt).toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal */}
      <Modal isOpen={isModalOpen} onClose={() => { setIsModalOpen(false); setEditingId(null); }} title={editingId ? 'Edit Finding' : 'Log New Finding'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4 text-xs max-h-[70vh] overflow-y-auto pr-2">
          <div>
            <label className="block text-paper font-medium mb-1">Finding Title *</label>
            <input type="text" required className="input-field" placeholder="e.g. Unauthenticated RCE via Apache Struts" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>

          <CVSSCalculator initial={form.metrics} onChange={handleMetricsChange} />

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-paper font-medium mb-1">Severity</label>
              <select className="input-field" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as Severity })}>
                {SEVERITIES.map((s) => <option key={s} value={s} className="capitalize">{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-paper font-medium mb-1">Status</label>
              <select className="input-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as FindingStatus })}>
                {STATUSES.map((s) => <option key={s} value={s}>{s.replace('-', ' ')}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-paper font-medium mb-1">Target</label>
              <select className="input-field" value={form.targetId} onChange={(e) => setForm({ ...form, targetId: e.target.value })}>
                <option value="">— Select target —</option>
                {activeTargets.map((t) => <option key={t.id} value={t.id}>{t.ip} {t.hostname && `(${t.hostname})`}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-paper font-medium mb-1">Assigned To</label>
              <input type="text" className="input-field" placeholder="Operator name" value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="block text-paper font-medium mb-1">Affected Asset / Endpoint</label>
            <input type="text" className="input-field font-mono" placeholder="https://app.example.com/login" value={form.affectedAsset} onChange={(e) => setForm({ ...form, affectedAsset: e.target.value })} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-paper font-medium mb-1">CVE IDs (comma separated)</label>
              <input type="text" className="input-field font-mono" placeholder="CVE-2021-44228, CVE-2023-1234" value={form.cveInput} onChange={(e) => setForm({ ...form, cveInput: e.target.value })} />
            </div>
            <div>
              <label className="block text-paper font-medium mb-1">MITRE Technique IDs (comma separated)</label>
              <input type="text" className="input-field font-mono" placeholder="T1190, T1059" value={form.mitretechniqueIds} onChange={(e) => setForm({ ...form, mitretechniqueIds: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="block text-paper font-medium mb-1">Description *</label>
            <textarea required className="input-field" placeholder="Explain the vulnerability mechanism and root cause…" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>

          <div>
            <label className="block text-paper font-medium mb-1">Technical Details</label>
            <textarea className="input-field" placeholder="Exploitation details, PoC notes, affected versions" value={form.technicalDetails} onChange={(e) => setForm({ ...form, technicalDetails: e.target.value })} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-paper font-medium mb-1">Business / Technical Impact</label>
              <input type="text" className="input-field" placeholder="e.g. Full domain controller compromise" value={form.impact} onChange={(e) => setForm({ ...form, impact: e.target.value })} />
            </div>
            <div>
              <label className="block text-paper font-medium mb-1">Remediation Guidance</label>
              <input type="text" className="input-field" placeholder="e.g. Upgrade to patched version …" value={form.remediation} onChange={(e) => setForm({ ...form, remediation: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="block text-paper font-medium mb-1">Steps to Reproduce</label>
            <textarea className="input-field" placeholder="Step-by-step reproduction instructions" value={form.stepsToReproduce} onChange={(e) => setForm({ ...form, stepsToReproduce: e.target.value })} />
          </div>

          <div>
            <label className="block text-paper font-medium mb-1">References (one per line)</label>
            <textarea className="input-field" placeholder="https://cve.mitre.org/…" value={form.references} onChange={(e) => setForm({ ...form, references: e.target.value })} />
          </div>

          {/* Evidence Builder */}
          <div className="px-3 py-4 bg-panel border border-edge">
            <span className="font-medium text-paper flex items-center gap-2 mb-3">
              <Paperclip className="w-3.5 h-3.5" style={{ color: colors.signal }} /> Evidence Attachments ({form.evidence.length})
            </span>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <select className="input-field w-44" value={evidenceDraft.type} onChange={(e) => setEvidenceDraft({ ...evidenceDraft, type: e.target.value as Evidence['type'] })}>
                {EVIDENCE_TYPES.map((t) => <option key={t} value={t}>{t.replace('-', ' ')}</option>)}
              </select>
              <input type="text" className="input-field flex-1 min-w-[180px]" placeholder="Evidence title (e.g. nikto output)" value={evidenceDraft.title} onChange={(e) => setEvidenceDraft({ ...evidenceDraft, title: e.target.value })} />
            </div>
            <textarea className="input-field mb-3" placeholder="Paste tool output / command / log excerpt…" value={evidenceDraft.content} onChange={(e) => setEvidenceDraft({ ...evidenceDraft, content: e.target.value })} />
            <button type="button" onClick={addEvidence} className="btn btn-outline text-[11px]">
              <Plus className="w-3 h-3" /> Attach Evidence
            </button>
            {form.evidence.length > 0 && (
              <div className="mt-4 space-y-2">
                {form.evidence.map((ev) => (
                  <div key={ev.id} className="flex items-center justify-between px-3 py-2 text-[11px] font-mono bg-ink border border-edge">
                    <span className="text-mute truncate">
                      <span className="text-faint">{ev.type.replace('-', ' ')}</span> — {ev.title}
                    </span>
                    <button type="button" onClick={() => removeEvidence(ev.id)} className="text-mute hover:text-sev-critical">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-edge">
            <button type="button" onClick={() => { setIsModalOpen(false); setEditingId(null); }} className="btn btn-outline"><X className="w-4 h-4" /> Cancel</button>
            <button type="submit" className="btn btn-primary"><Check className="w-4 h-4" /> {editingId ? 'Update Finding' : 'Log Finding'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

function parseVector(vector: string): CVSSMetrics {
  const fallback: CVSSMetrics = defaultMetrics;
  const get = (key: string, valid: string[]) => {
    const match = vector.match(new RegExp(`${key}:([A-Z])`));
    return match && valid.includes(match[1]) ? (match[1] as any) : undefined;
  };
  return {
    AV: get('AV', ['N', 'A', 'L', 'P']) || fallback.AV,
    AC: get('AC', ['L', 'H']) || fallback.AC,
    PR: get('PR', ['N', 'L', 'H']) || fallback.PR,
    UI: get('UI', ['N', 'R']) || fallback.UI,
    S: get('S', ['U', 'C']) || fallback.S,
    C: get('C', ['H', 'L', 'N']) || fallback.C,
    I: get('I', ['H', 'L', 'N']) || fallback.I,
    A: get('A', ['H', 'L', 'N']) || fallback.A,
  };
}

export default Findings;
