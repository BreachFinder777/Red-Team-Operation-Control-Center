import React, { useState } from 'react';
import { useApp } from '../store/AppContext';
import { useSessionState } from '../hooks/useSessionState';
import { FileText, Download, Printer, CheckCircle, GitMerge } from 'lucide-react';

const HTB = '#7dd33b';
const RED = '#f47070';
const AMBER = '#f0a65a';
const BLUE = '#5da7ff';
const PURPLE = '#a78bfa';
const BORDER = '#1f2937';
const PANEL_BG = '#161d29';
const DARK_BG = '#0a0e14';
const PANEL_BG2 = '#11161f';

type ReportType = 'executive' | 'technical' | 'full';

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function ratingColor(severity: string): string {
  switch (severity) {
    case 'critical': return RED;
    case 'high': return AMBER;
    case 'medium': return BLUE;
    case 'low': return HTB;
    default: return '#64748b';
  }
}

export const Reports: React.FC = () => {
  const { activeEngagement, activeTargets, activeFindings, activeAttackPaths, activeToolResults } = useApp();
  const [reportType, setReportType] = useSessionState<ReportType>('reports.reportType', 'full');
  const [lastGenerated, setLastGenerated] = useState<string | null>(null);

  const sevCount = (sev: string) => activeFindings.filter((f) => f.severity === sev).length;
  const targetFor = (id: string) => activeTargets.find((t) => t.id === id);
  const openPorts = activeTargets.reduce((a, t) => a + t.ports.filter((p) => p.state === 'open').length, 0);

  const buildMarkdown = (): string => {
    const eng = activeEngagement;
    if (!eng) return '# No active engagement';
    const now = new Date().toLocaleString();
    const scopeItems = (eng.scopeItems || []).map((s) => `- [${s.inScope ? 'IN' : 'OUT'}] \`${s.type}\` ${s.value}`).join('\n');

    const findingsSection = activeFindings
      .map((f, i) => {
        const target = targetFor(f.targetId);
        return `### ${i + 1}. ${f.title}
- **Severity:** ${f.severity.toUpperCase()} | **CVSS 3.1:** ${f.cvssScore.toFixed(1)}
- **Vector:** \`${f.cvssVector?.vectorString || 'N/A'}\`
- **Affected Asset:** ${f.affectedAsset || 'N/A'} ${target ? `(${target.hostname || target.ip})` : ''}
- **CVE(s):** ${f.cveIds.join(', ') || 'None'}
- **MITRE ATT&CK:** ${f.mitretechniqueIds.join(', ') || 'N/A'}
- **Status:** ${f.status}

**Description:**
${f.description}

**Technical Details:**
${f.technicalDetails || 'N/A'}

**Impact:**
${f.impact || f.businessImpact || 'N/A'}

**Reproduction Steps:**
${f.stepsToReproduce || 'N/A'}

**Remediation:**
${f.remediation || 'N/A'}

**Evidence:** ${f.evidence.length} attachment(s)
${f.evidence.map((ev) => `  - \`${ev.type}\` ${ev.title}`).join('\n')}
`;
      })
      .join('\n');

    const pathsSection = activeAttackPaths
      .map((p, i) => `### ${i + 1}. ${p.name}
- **Risk:** ${p.riskLevel.toUpperCase()}
- **Description:** ${p.description}
- **Chain:** ${p.nodes.map((n) => `\`${n.label}\``).join(' → ')}
`)
      .join('\n');

    const techFindings = activeFindings.map((f, i) => `${i + 1}. ${f.title} [${f.severity.toUpperCase()} / CVSS ${f.cvssScore.toFixed(1)}]`).join('\n');

    return `# RED TEAM OPERATION REPORT
**Engagement:** ${eng.name}
**Client:** ${eng.client}
**Generated:** ${now}
**Period:** ${eng.startDate} → ${eng.endDate}
**Status:** ${eng.status.toUpperCase()} | **Phase:** ${eng.phase.toUpperCase()}
**Team:** ${eng.teamMembers.map((m) => `${m.name} (${m.role})`).join(', ') || 'N/A'}

---

## 1. Executive Summary

During the authorized engagement for **${eng.client}**, the Red Team assessed perimeter defenses, internal services, and crown-jewel objectives. The operation mapped adversarial tactics to the MITRE ATT&CK framework to quantify security posture.

### Key Metrics
| Metric | Value |
|---|---|
| Scoped Targets | ${activeTargets.length} |
| Open Ports Discovered | ${openPorts} |
| Total Findings | ${activeFindings.length} |
| Critical | ${sevCount('critical')} |
| High | ${sevCount('high')} |
| Medium | ${sevCount('medium')} |
| Low | ${sevCount('low')} |
| Attack Paths Mapped | ${activeAttackPaths.length} |

### Scope
${eng.scope || 'No narrative scope defined.'}

${scopeItems || ''}

### Rules of Engagement
${eng.rulesOfEngagement || 'No RoE documented.'}

---

## 2. Technical Findings Summary
${techFindings || 'No findings recorded.'}

---

## 3. Detailed Findings
${activeFindings.length === 0 ? 'No findings recorded in this engagement.' : findingsSection}

---

## 4. Attack Paths & Kill Chains
${activeAttackPaths.length === 0 ? 'No attack paths mapped.' : pathsSection}

---

## 5. MITRE ATT&CK Coverage
| Technique | Tactic | Count |
|---|---|---|
${[...new Set(activeFindings.flatMap((f) => f.mitretechniqueIds))].map((t) => `| ${t} | TBD | ${activeFindings.filter((f) => f.mitretechniqueIds.includes(t)).length} |`).join('\n')}

---

## 6. Tool Execution Log
${activeToolResults.slice(0, 20).map((r) => `- [${r.status.toUpperCase()}] ${r.toolName} on ${r.targetId} — ${r.endTime}`).join('\n') || 'No tool executions recorded.'}

---

*Report generated by Red Team Assessment Platform*
`;
  };

  const handleDownloadMarkdown = () => {
    if (!activeEngagement) return;
    const content = buildMarkdown();
    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RedTeam_Report_${activeEngagement.name.replace(/\s+/g, '_')}.md`;
    a.click();
    URL.revokeObjectURL(url);
    setLastGenerated(new Date().toLocaleTimeString());
  };

  const buildHTML = (): string => {
    const eng = activeEngagement;
    if (!eng) return '<!doctype html><html><body><h1>No active engagement</h1></body></html>';
    const now = new Date().toLocaleString();

    const scopeItemsHtml = (eng.scopeItems || []).map((s) => `
      <span class="scope-pill ${s.inScope ? 'in' : 'out'}">${s.inScope ? 'IN' : 'OUT'} · ${esc(s.type)}: ${esc(s.value)}</span>`).join('');

    const metrics = [
      ['Scoped Targets', String(activeTargets.length), HTB],
      ['Open Ports', String(openPorts), HTB],
      ['Total Findings', String(activeFindings.length), HTB],
      ['Critical', String(sevCount('critical')), RED],
      ['High', String(sevCount('high')), AMBER],
      ['Medium', String(sevCount('medium')), BLUE],
      ['Low', String(sevCount('low')), HTB],
      ['Attack Paths', String(activeAttackPaths.length), PURPLE],
    ].map(([label, value, color]) => `
      <div class="metric">
        <div class="metric-value" style="color:${color}">${value}</div>
        <div class="metric-label">${label.toUpperCase()}</div>
      </div>`).join('');

    const findingsHtml = activeFindings.length === 0
      ? '<p class="muted">No findings recorded in this engagement.</p>'
      : activeFindings.map((f, i) => {
          const target = targetFor(f.targetId);
          const color = ratingColor(f.severity);
          const evidenceHtml = f.evidence.length > 0
            ? `<div class="evidence-list"><strong>Evidence:</strong> ${f.evidence.map((ev) => `<span class="tag">${esc(ev.type)} — ${esc(ev.title)}</span>`).join('')}</div>`
            : '';
          return `
        <div class="finding">
          <div class="finding-head">
            <div class="finding-title">${i + 1}. ${esc(f.title)}</div>
            <div class="finding-score" style="color:${color}">CVSS ${f.cvssScore.toFixed(1)} · ${f.severity.toUpperCase()}</div>
          </div>
          ${f.cvssVector ? `<div class="vec">Vector: <code>${esc(f.cvssVector.vectorString)}</code></div>` : ''}
          <div class="meta">
            Affected: <span class="mono">${esc(f.affectedAsset || target?.hostname || target?.ip || 'N/A')}</span>
            &nbsp;|&nbsp; CVE: <span class="mono cve">${f.cveIds.map((c) => esc(c)).join(', ') || 'None'}</span>
            &nbsp;|&nbsp; MITRE: <span class="mono mitre">${f.mitretechniqueIds.map((t) => esc(t)).join(', ') || 'N/A'}</span>
            &nbsp;|&nbsp; Status: <span class="mono">${esc(f.status)}</span>
          </div>
          <p class="desc">${esc(f.description)}</p>
          ${f.technicalDetails ? `<p class="desc"><strong>Technical Details:</strong> ${esc(f.technicalDetails)}</p>` : ''}
          ${f.impact ? `<p class="desc"><strong>Impact:</strong> ${esc(f.impact)}</p>` : ''}
          ${f.stepsToReproduce ? `<p class="desc"><strong>Reproduction:</strong> ${esc(f.stepsToReproduce)}</p>` : ''}
          <p class="rem">Remediation: ${esc(f.remediation || 'N/A')}</p>
          ${evidenceHtml}
        </div>`;
        }).join('');

    const pathsHtml = activeAttackPaths.length === 0
      ? '<p class="muted">No attack paths mapped in this engagement.</p>'
      : activeAttackPaths.map((p, i) => `
        <div class="path">
          <div class="path-head">
            <strong>${i + 1}. ${esc(p.name)}</strong>
            <span class="risk ${p.riskLevel}">${esc(p.riskLevel)}</span>
          </div>
          <p class="desc">${esc(p.description)}</p>
          <div class="chain">${p.nodes.map((n, idx) => `
            <span class="chain-node ${n.type}">${esc(n.label)}</span>
            ${idx < p.nodes.length - 1 ? '<span class="chain-arrow">→</span>' : ''}`).join('')}</div>
        </div>`).join('');

    const mitreRows = [...new Set(activeFindings.flatMap((f) => f.mitretechniqueIds))]
      .map((t) => `<tr><td class="mono mitre">${esc(t)}</td><td>${activeFindings.filter((f) => f.mitretechniqueIds.includes(t)).map((f) => esc(f.title)).join('; ') || '—'}</td></tr>`)
      .join('');

    const toolLogHtml = activeToolResults.slice(0, 20)
      .map((r) => `<li><span class="status ${r.status}">${esc(r.status)}</span> ${esc(r.toolName)} on <span class="mono">${esc(r.targetId)}</span> — ${esc(new Date(r.endTime).toLocaleString())}</li>`)
      .join('') || '<p class="muted">No tool executions recorded.</p>';

    const teamHtml = eng.teamMembers.map((m) => `${esc(m.name)} (${esc(m.role)})`).join(', ') || 'N/A';

    const showFindings = reportType !== 'executive';
    const showPaths = reportType !== 'executive';
    const showMitre = reportType === 'full';

    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(eng.name)} — Red Team Assessment Report</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600;700&display=swap" rel="stylesheet" />
<style>
  :root {
    --bg: #0a0e14;
    --panel: #161d29;
    --panel2: #11161f;
    --border: #1f2937;
    --text: #e6edf3;
    --muted: #8b98a9;
    --accent: #7dd33b;
    --red: #f47070;
    --amber: #f0a65a;
    --blue: #5da7ff;
    --purple: #a78bfa;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--bg);
    color: var(--text);
    font-family: 'Space Grotesk', system-ui, -apple-system, sans-serif;
    font-size: 13px;
    line-height: 1.6;
  }
  .page { max-width: 900px; margin: 0 auto; padding: 40px 24px 60px; }
  .cover {
    border: 1px solid var(--border);
    border-radius: 14px;
    background: linear-gradient(180deg, #10182a 0%, var(--bg) 100%);
    padding: 48px 40px;
    margin-bottom: 32px;
    text-align: center;
  }
  .cover .eyebrow { color: var(--accent); font-family: 'IBM Plex Mono', ui-monospace, monospace; font-size: 11px; letter-spacing: 0.25em; font-weight: 700; margin-bottom: 16px; }
  .cover h1 { color: #fff; font-size: 30px; margin: 0 0 8px; text-transform: uppercase; letter-spacing: 0.02em; }
  .cover .line { height: 3px; width: 80px; background: var(--accent); margin: 20px auto; border: none; border-radius: 2px; }
  .cover .meta { color: var(--muted); font-size: 12px; margin: 4px 0; }
  .cover .meta b { color: var(--text); font-weight: 600; }
  section { background: var(--panel); border: 1px solid var(--border); border-radius: 12px; padding: 24px; margin-bottom: 24px; }
  h2 { color: var(--accent); font-family: ui-monospace, monospace; font-size: 15px; text-transform: uppercase; letter-spacing: 0.08em; margin: 0 0 14px; padding-bottom: 10px; border-bottom: 1px solid var(--border); }
  h2.purple { color: var(--purple); }
  p { margin: 6px 0; }
  .muted { color: var(--muted); }
  .mono, code { font-family: 'IBM Plex Mono', ui-monospace, Consolas, monospace; }
  .metrics { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 14px 0; }
  .metric { background: var(--bg); border: 1px solid var(--border); border-radius: 10px; text-align: center; padding: 12px 8px; }
  .metric-value { font-size: 22px; font-weight: 700; font-family: ui-monospace, monospace; }
  .metric-label { color: var(--muted); font-size: 9px; letter-spacing: 0.1em; text-transform: uppercase; margin-top: 2px; }
  .scope-pill { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 10px; font-family: ui-monospace, monospace; margin: 2px 4px 2px 0; }
  .scope-pill.in { background: rgba(125,211,59,0.08); color: var(--accent); border: 1px solid rgba(125,211,59,0.3); }
  .scope-pill.out { background: rgba(244,112,112,0.08); color: var(--red); border: 1px solid rgba(244,112,112,0.3); }
  .finding { background: var(--panel2); border: 1px solid var(--border); border-radius: 10px; padding: 16px; margin-bottom: 14px; }
  .finding-head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; flex-wrap: wrap; margin-bottom: 6px; }
  .finding-title { font-weight: 700; color: #fff; font-size: 13px; }
  .finding-score { font-family: ui-monospace, monospace; font-weight: 700; font-size: 12px; }
  .vec { font-size: 11px; color: var(--muted); }
  .vec code { color: var(--accent); background: var(--bg); padding: 2px 6px; border-radius: 4px; border: 1px solid var(--border); }
  .meta { font-size: 11px; color: var(--muted); margin: 4px 0 8px; }
  .cve { color: var(--accent); }
  .mitre { color: var(--purple); }
  .desc { font-size: 12px; margin: 6px 0; }
  .rem { color: var(--accent); font-size: 12px; margin-top: 8px; }
  .evidence-list { margin-top: 10px; font-size: 11px; }
  .tag { display: inline-block; background: var(--bg); border: 1px solid var(--border); border-radius: 6px; padding: 2px 8px; margin: 2px 4px 2px 0; font-family: ui-monospace, monospace; font-size: 10px; color: var(--muted); }
  .path { background: var(--panel2); border: 1px solid var(--border); border-radius: 10px; padding: 16px; margin-bottom: 14px; }
  .path-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; color: #fff; }
  .risk { padding: 2px 8px; border-radius: 999px; font-size: 9px; text-transform: uppercase; font-weight: 700; font-family: ui-monospace, monospace; }
  .risk.critical { background: rgba(244,112,112,0.12); color: var(--red); border: 1px solid rgba(244,112,112,0.4); }
  .risk.high { background: rgba(240,166,90,0.12); color: var(--amber); border: 1px solid rgba(240,166,90,0.4); }
  .risk.medium { background: rgba(93,167,255,0.12); color: var(--blue); border: 1px solid rgba(93,167,255,0.4); }
  .risk.low { background: rgba(125,211,59,0.12); color: var(--accent); border: 1px solid rgba(125,211,59,0.4); }
  .chain { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
  .chain-node { background: var(--bg); border: 1px solid var(--border); color: var(--accent); padding: 4px 10px; border-radius: 6px; font-family: ui-monospace, monospace; font-size: 11px; }
  .chain-node.objective { color: var(--red); border-color: rgba(244,112,112,0.4); }
  .chain-arrow { color: var(--muted); }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th { text-align: left; color: var(--muted); text-transform: uppercase; font-size: 10px; letter-spacing: 0.08em; padding: 10px; background: var(--panel2); border-bottom: 1px solid var(--border); }
  td { padding: 10px; border-top: 1px solid var(--border); }
  ul { padding-left: 20px; }
  li { margin: 6px 0; }
  .status { padding: 1px 6px; border-radius: 4px; font-family: ui-monospace, monospace; font-size: 10px; text-transform: uppercase; }
  .status.success { color: var(--accent); }
  .status.error { color: var(--red); }
  .status.timeout { color: var(--amber); }
  .footer { text-align: center; color: var(--muted); font-size: 11px; padding: 16px 0 8px; }
  @media print {
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
  @media (max-width: 640px) {
    .metrics { grid-template-columns: repeat(2, 1fr); }
  }
</style>
</head>
<body>
<div class="page">

  <div class="cover">
    <div class="eyebrow">CONFIDENTIAL // RED TEAM ASSESSMENT REPORT</div>
    <h1>${esc(eng.name)}</h1>
    <hr class="line" />
    <div class="meta"><b>Client:</b> ${esc(eng.client)}</div>
    <div class="meta"><b>Assessment Period:</b> ${esc(eng.startDate)} → ${esc(eng.endDate)}</div>
    <div class="meta"><b>Status:</b> ${esc(eng.status.toUpperCase())} &nbsp;|&nbsp; <b>Phase:</b> ${esc(eng.phase.toUpperCase())}</div>
    <div class="meta"><b>Team:</b> ${teamHtml}</div>
    <div class="meta"><b>Generated:</b> ${esc(now)}</div>
  </div>

  <section>
    <h2>1. Executive Summary</h2>
    <p>During the authorized engagement for <b>${esc(eng.client)}</b>, the Red Team assessed perimeter defenses, internal services, and attack paths to crown-jewel objectives. Findings were validated, scored using the CVSS 3.1 standard, and correlated against MITRE ATT&CK techniques.</p>
    <div class="metrics">${metrics}</div>
    <p><b>Rules of Engagement:</b> ${esc(eng.rulesOfEngagement || 'No RoE documented.')}</p>
    ${eng.scope ? `<p><b>Scope:</b> ${esc(eng.scope)}</p>` : ''}
    ${scopeItemsHtml ? `<div>${scopeItemsHtml}</div>` : ''}
  </section>

  ${showFindings ? `
  <section>
    <h2>2. Detailed Technical Findings &amp; Remediation</h2>
    ${findingsHtml}
  </section>` : ''}

  ${showPaths ? `
  <section>
    <h2 class="purple">3. Attack Paths &amp; Kill Chains</h2>
    ${pathsHtml}
  </section>` : ''}

  ${showMitre && activeFindings.length > 0 ? `
  <section>
    <h2>4. MITRE ATT&amp;CK Technique Coverage</h2>
    <table>
      <thead><tr><th>Technique</th><th>Associated Findings</th></tr></thead>
      <tbody>${mitreRows}</tbody>
    </table>
  </section>` : ''}

  ${reportType !== 'executive' ? `
  <section>
    <h2>5. Methodology &amp; Tooling</h2>
    <p>Reconnaissance and vulnerability scanning were executed with real security tooling (Nmap, Nikto, Gobuster, Subfinder, SQLMap, Hydra). Findings were triaged, scored with CVSS 3.1, and mapped to MITRE ATT&CK techniques. All activity was conducted within the documented scope and rules of engagement.</p>
    <p><b>Tool Execution Log:</b></p>
    <ul>${toolLogHtml}</ul>
  </section>` : ''}

  <div class="footer">Report generated by Red Team Assessment Platform</div>
</div>
</body>
</html>`;
  };

  const handleDownloadHTML = () => {
    if (!activeEngagement) return;
    const content = buildHTML();
    const blob = new Blob([content], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RedTeam_Report_${activeEngagement.name.replace(/\s+/g, '_')}.html`;
    a.click();
    URL.revokeObjectURL(url);
    setLastGenerated(new Date().toLocaleTimeString());
  };

  const handlePrint = () => window.print();

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex items-center justify-between glass-panel p-5">
        <div>
          <h1 className="text-xl font-bold font-mono text-slate-100 flex items-center gap-2">
            <FileText className="w-5 h-5" style={{ color: HTB }} />
            Executive & Technical Report Generator
          </h1>
          <p className="text-xs text-slate-400">
            Export dark-mode HTML and Markdown deliverables with CVSS, MITRE, and attack-path details.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {lastGenerated && (
            <span className="flex items-center gap-1 text-[10px] font-mono" style={{ color: HTB }}>
              <CheckCircle className="w-3.5 h-3.5" /> Generated {lastGenerated}
            </span>
          )}
          <button onClick={handleDownloadMarkdown} className="btn btn-outline">
            <Download className="w-4 h-4" /> Markdown
          </button>
          <button onClick={handleDownloadHTML} className="btn btn-primary">
            <Download className="w-4 h-4" /> Export HTML
          </button>
          <button onClick={handlePrint} className="btn btn-outline">
            <Printer className="w-4 h-4" /> Print
          </button>
        </div>
      </div>

      {/* Template Selector */}
      <div className="glass-panel p-4 flex items-center gap-3">
        <span className="text-xs font-mono text-slate-400 font-bold">TEMPLATE:</span>
        {(['executive', 'technical', 'full'] as ReportType[]).map((type) => (
          <button
            key={type}
            onClick={() => setReportType(type)}
            className="px-3 py-1.5 rounded-lg text-xs font-mono transition-all"
            style={reportType === type
              ? { background: 'rgba(125,211,59,0.12)', color: HTB, border: `1px solid rgba(125,211,59,0.35)` }
              : { color: '#64748b', border: '1px solid transparent' }}
          >
            {type === 'executive' ? 'Executive Summary' : type === 'technical' ? 'Technical Report' : 'Full Engagement Report'}
          </button>
        ))}
      </div>

      {/* Dark-mode Report Preview */}
      <div className="glass-panel p-8 space-y-6" style={{ background: PANEL_BG, border: `1px solid ${BORDER}` }}>
        {/* Document Header */}
        <div className="pb-6" style={{ borderBottom: `1px solid ${BORDER}` }}>
          <span className="text-xs font-mono font-bold tracking-widest uppercase block mb-1" style={{ color: HTB }}>
            CONFIDENTIAL // RED TEAM ASSESSMENT REPORT
          </span>
          <h1 className="text-3xl font-bold font-mono text-slate-100">
            {activeEngagement?.name || 'Red Team Operation'}
          </h1>
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs mt-2 font-mono" style={{ color: '#8b98a9' }}>
            <div>ORGANIZATION: <span className="text-slate-200">{activeEngagement?.client}</span></div>
            <div>PERIOD: <span className="text-slate-200">{activeEngagement?.startDate} → {activeEngagement?.endDate}</span></div>
            <div>PHASE: <span className="text-slate-200">{activeEngagement?.phase.toUpperCase()}</span></div>
            <div>STATUS: <span className="text-slate-200">{activeEngagement?.status.toUpperCase()}</span></div>
          </div>
        </div>

        {/* Executive Summary */}
        <div className="space-y-3">
          <h2 className="text-lg font-bold font-mono pb-1" style={{ color: HTB, borderBottom: `1px solid ${BORDER}` }}>
            1. Executive Summary
          </h2>
          <p className="text-xs leading-relaxed" style={{ color: '#8b98a9' }}>
            During the authorized engagement for {activeEngagement?.client}, Red Team operators evaluated perimeter defenses, target services, and attack paths to crown-jewel objectives. Findings were validated, scored using the CVSS 3.1 standard, and correlated against MITRE ATT&CK techniques.
          </p>

          <div className="grid grid-cols-4 gap-4 p-4 rounded-xl text-center font-mono" style={{ background: DARK_BG, border: `1px solid ${BORDER}` }}>
            <div>
              <div className="text-[10px]" style={{ color: '#8b98a9' }}>SCOPED TARGETS</div>
              <div className="text-xl font-bold text-slate-100">{activeTargets.length}</div>
            </div>
            <div>
              <div className="text-[10px]" style={{ color: '#8b98a9' }}>TOTAL FINDINGS</div>
              <div className="text-xl font-bold text-slate-100">{activeFindings.length}</div>
            </div>
            <div>
              <div className="text-[10px]" style={{ color: '#8b98a9' }}>CRITICAL</div>
              <div className="text-xl font-bold" style={{ color: RED }}>{sevCount('critical')}</div>
            </div>
            <div>
              <div className="text-[10px]" style={{ color: '#8b98a9' }}>HIGH</div>
              <div className="text-xl font-bold" style={{ color: AMBER }}>{sevCount('high')}</div>
            </div>
          </div>

          {activeEngagement && (activeEngagement.scopeItems?.length > 0) && (
            <div className="text-xs space-y-1">
              <span className="font-mono font-bold text-slate-300">ASSESSMENT SCOPE:</span>
              <div className="flex flex-wrap gap-1.5">
                {activeEngagement.scopeItems.map((s) => (
                  <span key={s.id} className="px-2 py-0.5 rounded font-mono text-[10px]" style={{ background: s.inScope ? 'rgba(125,211,59,0.08)' : 'rgba(244,112,112,0.08)', color: s.inScope ? HTB : RED, border: `1px solid ${s.inScope ? 'rgba(125,211,59,0.3)' : 'rgba(244,112,112,0.3)'}` }}>
                    {s.inScope ? 'IN' : 'OUT'} · {s.type}: {s.value}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Detailed Findings */}
        {reportType !== 'executive' && (
          <div className="space-y-4 pt-4">
            <h2 className="text-lg font-bold font-mono pb-1" style={{ color: HTB, borderBottom: `1px solid ${BORDER}` }}>
              2. Detailed Technical Findings & Remediation
            </h2>

            {activeFindings.length === 0 ? (
              <p className="text-xs" style={{ color: '#4a5568' }}>No findings logged in active engagement.</p>
            ) : (
              activeFindings.map((finding, idx) => {
                const target = targetFor(finding.targetId);
                return (
                  <div key={finding.id} className="p-4 rounded-xl space-y-2 text-xs" style={{ background: PANEL_BG2, border: `1px solid ${BORDER}` }}>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-200">2.{idx + 1} {finding.title}</span>
                      <span className="font-mono font-bold" style={{ color: ratingColor(finding.severity) }}>CVSS {finding.cvssScore.toFixed(1)} · {finding.severity.toUpperCase()}</span>
                    </div>
                    {finding.cvssVector && <div className="font-mono text-[10px]" style={{ color: '#4a5568' }}>Vector: {finding.cvssVector.vectorString}</div>}
                    <div className="font-mono text-[10px]" style={{ color: '#64748b' }}>
                      Affected: {finding.affectedAsset || target?.hostname || target?.ip || 'N/A'} | CVE: {finding.cveIds.join(', ') || 'None'} | MITRE: {finding.mitretechniqueIds.join(', ') || 'N/A'}
                    </div>
                    <p style={{ color: '#8b98a9' }}>{finding.description}</p>
                    {finding.technicalDetails && <p style={{ color: '#8b98a9' }}><span className="font-bold">Technical Details:</span> {finding.technicalDetails}</p>}
                    {finding.impact && <p style={{ color: '#8b98a9' }}><span className="font-bold">Impact:</span> {finding.impact}</p>}
                    {finding.stepsToReproduce && <p style={{ color: '#8b98a9' }}><span className="font-bold">Reproduction:</span> {finding.stepsToReproduce}</p>}
                    <div className="font-mono pt-1" style={{ color: HTB }}>Remediation: {finding.remediation}</div>
                    {finding.evidence.length > 0 && (
                      <div className="font-mono text-[10px] text-slate-500">
                        Evidence: {finding.evidence.map((ev) => `${ev.type} (${ev.title})`).join(', ')}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Attack Paths */}
        {reportType !== 'executive' && activeAttackPaths.length > 0 && (
          <div className="space-y-4 pt-4">
            <h2 className="text-lg font-bold font-mono pb-1" style={{ color: PURPLE, borderBottom: `1px solid ${BORDER}` }}>
              3. Attack Paths & Kill Chains
            </h2>
            {activeAttackPaths.map((p, i) => (
              <div key={p.id} className="p-4 rounded-xl" style={{ background: PANEL_BG2, border: `1px solid ${BORDER}` }}>
                <div className="flex items-center gap-2 mb-1">
                  <GitMerge className="w-4 h-4" style={{ color: PURPLE }} />
                  <span className="font-bold text-sm text-slate-200">3.{i + 1} {p.name}</span>
                  <span className="badge badge-critical font-mono text-[9px]">{p.riskLevel}</span>
                </div>
                <p className="text-xs" style={{ color: '#8b98a9' }}>{p.description}</p>
                <div className="flex flex-wrap items-center gap-2 mt-2 font-mono text-[11px]">
                  {p.nodes.map((n, idx) => (
                    <React.Fragment key={n.id}>
                      <span className="px-2 py-1 rounded" style={{ background: DARK_BG, border: `1px solid ${BORDER}`, color: n.type === 'objective' ? RED : HTB }}>{n.label}</span>
                      {idx < p.nodes.length - 1 && <span className="text-slate-500">→</span>}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* MITRE Coverage */}
        {reportType === 'full' && activeFindings.length > 0 && (
          <div className="space-y-4 pt-4">
            <h2 className="text-lg font-bold font-mono pb-1" style={{ color: HTB, borderBottom: `1px solid ${BORDER}` }}>
              4. MITRE ATT&CK Technique Coverage
            </h2>
            <div className="text-xs" style={{ background: DARK_BG, border: `1px solid ${BORDER}`, borderRadius: '12px', overflow: 'hidden' }}>
              <table className="w-full">
                <thead>
                  <tr style={{ background: '#11161f', color: '#64748b', textTransform: 'uppercase', fontSize: '10px', fontFamily: 'monospace' }}>
                    <th className="p-3 text-left">Technique</th>
                    <th className="p-3 text-left">Associated Findings</th>
                  </tr>
                </thead>
                <tbody>
                  {[...new Set(activeFindings.flatMap((f) => f.mitretechniqueIds))].map((t) => (
                    <tr key={t} style={{ borderTop: `1px solid ${BORDER}` }}>
                      <td className="p-3 font-mono" style={{ color: PURPLE }}>{t}</td>
                      <td className="p-3" style={{ color: '#8b98a9' }}>
                        {activeFindings.filter((f) => f.mitretechniqueIds.includes(t)).map((f) => f.title).join('; ') || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Methodology */}
        {reportType !== 'executive' && (
          <div className="space-y-3 pt-4">
            <h2 className="text-lg font-bold font-mono pb-1" style={{ color: HTB, borderBottom: `1px solid ${BORDER}` }}>
              5. Methodology & Tooling
            </h2>
            <p className="text-xs leading-relaxed" style={{ color: '#8b98a9' }}>
              Reconnaissance and vulnerability scanning were executed with real security tooling (Nmap, Nikto, Gobuster, Subfinder, SQLMap, Hydra). Findings were triaged, scored with CVSS 3.1, and mapped to MITRE ATT&CK techniques. All activity was conducted within the documented scope and rules of engagement.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Reports;