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

const PURPLE = '#a78bfa';
const HTB = '#7dd33b';
const BORDER = '#1f2937';
const DARK_BG = '#0a0e14';
const PANEL2 = '#11161f';
const RED = '#f47070';
const AMBER = '#f0a65a';
const BLUE = '#5da7ff';

const SEVERITIES: Severity[] = ['critical', 'high', 'medium', 'low', 'info'];
const STATUSES: FindingStatus[] = ['draft', 'confirmed', 'reported', 'remediated', 'accepted-risk'];
const EVIDENCE_TYPES: Evidence['type'][] = ['command-output', 'screenshot', 'log', 'request-response', 'note', 'file', 'pcap'];

const CategoryBadge: React.FC<{ category: FindingStatus }> = ({ category }) => {
  const map: Record<FindingStatus, { bg: string; color: string }> = {
    draft:           { bg: 'rgba(74,85,104,0.15)',  color: '#8b98a9' },
    confirmed:       { bg: 'rgba(240,166,90,0.12)',  color: AMBER },
    reported:        { bg: 'rgba(93,167,255,0.12)', color: BLUE },
    remediated:      { bg: 'rgba(125,211,59,0.12)',  color: HTB },
    'accepted-risk': { bg: 'rgba(167,139,250,0.12)', color: '#a78bfa' },
  };
  const s = map[category] || map.draft;
  return (
    <span className="badge text-[10px] px-2 py-0.5 rounded-full font-bold" style={{ background: s.bg, color: s.color, border: `1px solid ${s.color}40` }}>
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between glass-panel p-5">
        <div>
          <h1 className="text-xl font-bold font-mono text-slate-100 flex items-center gap-2">
            <FileText className="w-5 h-5" style={{ color: HTB }} />
            Findings & Evidence
          </h1>
          <p className="text-xs text-slate-400">Document, score with CVSS 3.1, classify, and attach forensic evidence per finding.</p>
        </div>
        <button onClick={openAdd} className="btn btn-primary">
          <Plus className="w-4 h-4" /> Add Finding
        </button>
      </div>

      {/* Severity Summary Bar */}
      <div className="glass-panel p-4 grid grid-cols-5 gap-3">
        {SEVERITIES.map((s) => {
          const colors: Record<Severity, string> = { critical: RED, high: AMBER, medium: BLUE, low: HTB, info: PURPLE };
          return (
            <div
              key={s}
              className="rounded-xl p-3 text-center cursor-pointer transition-all"
              style={{
                background: severityFilter === s ? `rgba(${s === 'critical' ? '255,62,62' : s === 'high' ? '255,183,3' : s === 'medium' ? '78,161,255' : '159,239,0'},0.10)` : DARK_BG,
                border: `1px solid ${severityFilter === s ? colors[s] : BORDER}`,
              }}
              onClick={() => setSeverityFilter(severityFilter === s ? 'all' : s)}
            >
              <div className="text-2xl font-bold font-mono" style={{ color: colors[s] }}>{sevCounts[s]}</div>
              <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400">{s}</div>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="glass-panel p-4 flex flex-wrap items-center gap-3">
        <input type="text" className="input-field flex-1 min-w-[200px]" placeholder="Search findings, CVEs..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input-field w-44" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All Statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace('-', ' ')}</option>)}
        </select>
        <select className="input-field w-40" value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
          <option value="all">All Severities</option>
          {SEVERITIES.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
        </select>
        <span className="text-xs font-mono text-slate-500 ml-auto">{filtered.length} / {activeFindings.length} findings</span>
      </div>

      {/* Findings List */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="glass-panel p-10 text-center text-slate-500">
            <FileText className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No findings match your filters. Run scans in <Link className="underline" to="/recon" style={{ color: HTB }}>Recon</Link> or add manually.</p>
          </div>
        ) : (
          filtered.map((finding) => {
            const target = activeTargets.find((t) => t.id === finding.targetId);
            return (
              <div key={finding.id} className="glass-panel p-6 space-y-4" style={{ border: `1px solid ${BORDER}` }}>
                {/* Top row */}
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <SeverityBadge severity={finding.severity} />
                      <CategoryBadge category={finding.status} />
                      <span className="text-xs font-mono font-bold" style={{ color: ratingColor(finding.severity) }}>
                        CVSS {finding.cvssScore.toFixed(1)}
                      </span>
                      {finding.assignedTo && (
                        <span className="flex items-center gap-1 text-[10px] font-mono text-slate-500">
                          <UserCheck className="w-3 h-3" /> {finding.assignedTo}
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-slate-100 text-base">{finding.title}</h3>
                    <div className="flex flex-wrap gap-3 text-xs font-mono text-slate-500">
                      {finding.cveIds.map((c) => <span key={c} style={{ color: HTB }}>{c}</span>)}
                      {finding.mitretechniqueIds.map((t) => <span key={t} style={{ color: '#a78bfa' }}>{t}</span>)}
                    </div>
                    {finding.affectedAsset && (
                      <div className="text-[11px] font-mono text-slate-400">
                        <Link2 className="w-3 h-3 inline mr-1" style={{ color: HTB }} />Affected: <span style={{ color: HTB }}>{finding.affectedAsset}</span>
                        {target && <span className="text-slate-500"> — {target.hostname || target.ip}</span>}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {finding.status !== 'remediated' && (
                      <button
                        onClick={() => markRemediated(finding)}
                        className="p-1.5 rounded flex items-center gap-1 text-[10px] font-mono font-semibold transition-colors"
                        style={{ color: HTB, background: 'rgba(125,211,59,0.08)', border: `1px solid rgba(125,211,59,0.3)` }}
                        title="Mark as remediated"
                      >
                        <Check className="w-3.5 h-3.5" /> Remediate
                      </button>
                    )}
                    <button onClick={() => openEdit(finding)} className="p-1.5 text-slate-500 hover:text-slate-200 rounded transition-colors" title="Edit">
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button onClick={() => dispatch({ type: 'DELETE_FINDING', payload: finding.id })} className="p-1.5 text-slate-500 hover:text-red-400 rounded transition-colors" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">{finding.description}</p>

                {/* Impact + Remediation */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg" style={{ background: DARK_BG, border: `1px solid ${BORDER}` }}>
                    <span className="font-bold block mb-1 font-mono text-slate-500">IMPACT</span>
                    <span className="text-slate-300">{finding.impact || finding.businessImpact || 'Not documented'}</span>
                  </div>
                  <div className="p-3 rounded-lg" style={{ background: DARK_BG, border: `1px solid rgba(125,211,59,0.15)` }}>
                    <span className="font-bold block mb-1 font-mono text-slate-500">REMEDIATION</span>
                    <span style={{ color: HTB }}>{finding.remediation || 'Not documented'}</span>
                  </div>
                </div>

                {/* Evidence */}
                {finding.evidence.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-slate-600 flex items-center gap-1">
                      <Paperclip className="w-3 h-3" /> Evidence ({finding.evidence.length})
                    </span>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {finding.evidence.map((ev) => (
                        <div key={ev.id} className="p-3 rounded-lg text-xs font-mono overflow-x-auto" style={{ background: DARK_BG, border: `1px solid ${BORDER}`, color: '#8b98a9' }}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-slate-500 flex items-center gap-1">
                              <TerminalSquare className="w-3 h-3" /> {ev.type.replace('-', ' ')} — {ev.title}
                            </span>
                            <span className="text-[9px] text-slate-600">{new Date(ev.timestamp).toLocaleDateString()}</span>
                          </div>
                          <pre className="whitespace-pre-wrap">{ev.content.substring(0, 250)}{ev.content.length > 250 ? '...' : ''}</pre>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {finding.verifiedAt && (
                  <div className="flex items-center gap-1 text-[10px] font-mono text-slate-500">
                    <Clock className="w-3 h-3" /> Verified {new Date(finding.verifiedAt).toLocaleString()}
                  </div>
                )}

                {/* Timestamps */}
                <div className="flex flex-wrap items-center gap-4 pt-2 text-[10px] font-mono text-slate-500 border-t" style={{ borderColor: BORDER }}>
                  {finding.createdAt ? (
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Created {new Date(finding.createdAt).toLocaleString()}
                    </span>
                  ) : (
                    <span className="text-slate-600">No timestamp recorded</span>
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
            <label className="block text-slate-300 font-medium mb-1">Finding Title *</label>
            <input type="text" required className="input-field" placeholder="e.g. Unauthenticated RCE via Apache Struts" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>

          <CVSSCalculator initial={form.metrics} onChange={handleMetricsChange} />

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Severity</label>
              <select className="input-field" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as Severity })}>
                {SEVERITIES.map((s) => <option key={s} value={s} className="capitalize">{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">Status</label>
              <select className="input-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as FindingStatus })}>
                {STATUSES.map((s) => <option key={s} value={s}>{s.replace('-', ' ')}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">Target</label>
              <select className="input-field" value={form.targetId} onChange={(e) => setForm({ ...form, targetId: e.target.value })}>
                <option value="">— Select target —</option>
                {activeTargets.map((t) => <option key={t.id} value={t.id}>{t.ip} {t.hostname && `(${t.hostname})`}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">Assigned To</label>
              <input type="text" className="input-field" placeholder="Operator name" value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Affected Asset / Endpoint</label>
            <input type="text" className="input-field font-mono" placeholder="https://app.example.com/login" value={form.affectedAsset} onChange={(e) => setForm({ ...form, affectedAsset: e.target.value })} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-medium mb-1">CVE IDs (comma separated)</label>
              <input type="text" className="input-field font-mono" placeholder="CVE-2021-44228, CVE-2023-1234" value={form.cveInput} onChange={(e) => setForm({ ...form, cveInput: e.target.value })} />
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">MITRE Technique IDs (comma separated)</label>
              <input type="text" className="input-field font-mono" placeholder="T1190, T1059" value={form.mitretechniqueIds} onChange={(e) => setForm({ ...form, mitretechniqueIds: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Description *</label>
            <textarea required className="input-field h-20" placeholder="Explain the vulnerability mechanism and root cause..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Technical Details</label>
            <textarea className="input-field h-20" placeholder="Exploitation details, PoC notes, affected versions" value={form.technicalDetails} onChange={(e) => setForm({ ...form, technicalDetails: e.target.value })} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Business / Technical Impact</label>
              <input type="text" className="input-field" placeholder="e.g. Full domain controller compromise" value={form.impact} onChange={(e) => setForm({ ...form, impact: e.target.value })} />
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">Remediation Guidance</label>
              <input type="text" className="input-field" placeholder="e.g. Upgrade to patched version ..." value={form.remediation} onChange={(e) => setForm({ ...form, remediation: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Steps to Reproduce</label>
            <textarea className="input-field h-16" placeholder="Step-by-step reproduction instructions" value={form.stepsToReproduce} onChange={(e) => setForm({ ...form, stepsToReproduce: e.target.value })} />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">References (one per line)</label>
            <textarea className="input-field h-16" placeholder="https://cve.mitre.org/..." value={form.references} onChange={(e) => setForm({ ...form, references: e.target.value })} />
          </div>

          {/* Evidence Builder */}
          <div className="p-3 rounded-lg" style={{ background: PANEL2, border: `1px solid ${BORDER}` }}>
            <span className="font-bold text-slate-300 flex items-center gap-1.5 mb-2">
              <Paperclip className="w-3.5 h-3.5" style={{ color: HTB }} /> Evidence Attachments ({form.evidence.length})
            </span>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <select className="input-field w-44" value={evidenceDraft.type} onChange={(e) => setEvidenceDraft({ ...evidenceDraft, type: e.target.value as Evidence['type'] })}>
                {EVIDENCE_TYPES.map((t) => <option key={t} value={t}>{t.replace('-', ' ')}</option>)}
              </select>
              <input type="text" className="input-field flex-1 min-w-[180px]" placeholder="Evidence title (e.g. nikto output)" value={evidenceDraft.title} onChange={(e) => setEvidenceDraft({ ...evidenceDraft, title: e.target.value })} />
            </div>
            <textarea className="input-field h-16 mb-2" placeholder="Paste tool output / command / log excerpt..." value={evidenceDraft.content} onChange={(e) => setEvidenceDraft({ ...evidenceDraft, content: e.target.value })} />
            <button type="button" onClick={addEvidence} className="btn btn-outline text-[11px]">
              <Plus className="w-3 h-3" /> Attach Evidence
            </button>
            {form.evidence.length > 0 && (
              <div className="mt-3 space-y-1.5">
                {form.evidence.map((ev) => (
                  <div key={ev.id} className="flex items-center justify-between p-2 rounded text-[11px] font-mono" style={{ background: DARK_BG, border: `1px solid ${BORDER}` }}>
                    <span className="text-slate-300 truncate">
                      <span className="text-slate-500">{ev.type.replace('-', ' ')}</span> — {ev.title}
                    </span>
                    <button type="button" onClick={() => removeEvidence(ev.id)} className="text-slate-500 hover:text-red-400">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4" style={{ borderTop: `1px solid ${BORDER}` }}>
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