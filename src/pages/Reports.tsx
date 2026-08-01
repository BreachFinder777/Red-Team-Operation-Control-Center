import React, { useState } from 'react';
import { useApp } from '../store/AppContext';
import { useSessionState } from '../hooks/useSessionState';
import { FileText, Download, Printer, CheckCircle, GitMerge } from 'lucide-react';
import { colors, sev, rating } from '../theme';

type ReportType = 'executive' | 'technical' | 'full';

const REPORT_TYPES: { type: ReportType; label: string }[] = [
  { type: 'executive', label: 'Executive Summary' },
  { type: 'technical', label: 'Technical Report' },
  { type: 'full', label: 'Full Engagement Report' },
];

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function ratingColor(severity: string): string {
  return rating[severity as keyof typeof rating] || colors.mute;
}

export const Reports: React.FC = () => {
  const { activeEngagement, activeTargets, activeFindings, activeAttackPaths, activeToolResults } = useApp();
  const [reportType, setReportType] = useSessionState<ReportType>('reports.reportType', 'full');
  const [lastGenerated, setLastGenerated] = useState<string | null>(null);

  const sevCount = (sevName: string) => activeFindings.filter((f) => f.severity === sevName).length;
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
      ['Scoped Targets', String(activeTargets.length), colors.signal],
      ['Open Ports', String(openPorts), colors.signal],
      ['Total Findings', String(activeFindings.length), colors.signal],
      ['Critical', String(sevCount('critical')), sev.critical],
      ['High', String(sevCount('high')), sev.high],
      ['Medium', String(sevCount('medium')), sev.medium],
      ['Low', String(sevCount('low')), sev.low],
      ['Attack Paths', String(activeAttackPaths.length), colors.mute],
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
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600;700&display=swap" rel="stylesheet" />
<style>
  :root {
    --ink: #101214;
    --panel: #16181b;
    --panel2: #1d2126;
    --raised: #1d2126;
    --border: #2b2f34;
    --edge: #2b2f34;
    --text: #e6e4df;
    --paper: #e6e4df;
    --muted: #8b8a85;
    --faint: #55524d;
    --accent: #e6b800;
    --signal: #e6b800;
    --red: #e04a3a;
    --amber: #e0832d;
    --yellow: #c9a227;
    --green: #4d8f6a;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--ink);
    color: var(--text);
    font-family: 'IBM Plex Sans', system-ui, -apple-system, sans-serif;
    font-size: 13px;
    line-height: 1.6;
  }
  .page { max-width: 900px; margin: 0 auto; padding: 40px 24px 60px; }
  .cover {
    border: 1px solid var(--edge);
    border-radius: 4px;
    background: var(--panel);
    padding: 48px 40px;
    margin-bottom: 32px;
    text-align: center;
  }
  .cover .eyebrow { color: var(--accent); font-family: 'IBM Plex Mono', ui-monospace, monospace; font-size: 11px; letter-spacing: 0.25em; font-weight: 700; margin-bottom: 16px; }
  .cover h1 { color: var(--paper); font-size: 30px; margin: 0 0 8px; text-transform: uppercase; letter-spacing: 0.02em; }
  .cover .line { height: 1px; width: 80px; background: var(--accent); margin: 20px auto; border: none; }
  .cover .meta { color: var(--muted); font-size: 12px; margin: 4px 0; }
  .cover .meta b { color: var(--text); font-weight: 600; }
  section { background: var(--panel); border: 1px solid var(--edge); border-radius: 4px; padding: 24px; margin-bottom: 24px; }
  h2 { color: var(--accent); font-family: ui-monospace, monospace; font-size: 15px; text-transform: uppercase; letter-spacing: 0.08em; margin: 0 0 14px; padding-bottom: 10px; border-bottom: 1px solid var(--edge); }
  p { margin: 6px 0; }
  .muted { color: var(--muted); }
  .mono, code { font-family: 'IBM Plex Mono', ui-monospace, Consolas, monospace; }
  .metrics { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 14px 0; }
  .metric { background: var(--ink); border: 1px solid var(--edge); border-radius: 4px; text-align: center; padding: 12px 8px; }
  .metric-value { font-size: 22px; font-weight: 700; font-family: ui-monospace, monospace; }
  .metric-label { color: var(--muted); font-size: 9px; letter-spacing: 0.1em; text-transform: uppercase; margin-top: 2px; }
  .scope-pill { display: inline-block; padding: 3px 10px; border-radius: 4px; font-size: 10px; font-family: ui-monospace, monospace; margin: 2px 4px 2px 0; }
  .scope-pill.in { background: rgba(230,184,0,0.08); color: var(--accent); border: 1px solid rgba(230,184,0,0.3); }
  .scope-pill.out { background: rgba(224,74,58,0.08); color: var(--red); border: 1px solid rgba(224,74,58,0.3); }
  .finding { background: var(--raised); border: 1px solid var(--edge); border-radius: 4px; padding: 16px; margin-bottom: 14px; }
  .finding-head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; flex-wrap: wrap; margin-bottom: 6px; }
  .finding-title { font-weight: 700; color: var(--paper); font-size: 13px; }
  .finding-score { font-family: ui-monospace, monospace; font-weight: 700; font-size: 12px; }
  .vec { font-size: 11px; color: var(--muted); }
  .vec code { color: var(--accent); background: var(--ink); padding: 2px 6px; border-radius: 4px; border: 1px solid var(--edge); }
  .meta { font-size: 11px; color: var(--muted); margin: 4px 0 8px; }
  .cve { color: var(--accent); }
  .mitre { color: var(--green); }
  .desc { font-size: 12px; margin: 6px 0; }
  .rem { color: var(--accent); font-size: 12px; margin-top: 8px; }
  .evidence-list { margin-top: 10px; font-size: 11px; }
  .tag { display: inline-block; background: var(--ink); border: 1px solid var(--edge); border-radius: 4px; padding: 2px 8px; margin: 2px 4px 2px 0; font-family: ui-monospace, monospace; font-size: 10px; color: var(--muted); }
  .path { background: var(--raised); border: 1px solid var(--edge); border-radius: 4px; padding: 16px; margin-bottom: 14px; }
  .path-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; color: var(--paper); }
  .risk { padding: 2px 8px; border-radius: 4px; font-size: 9px; text-transform: uppercase; font-weight: 700; font-family: ui-monospace, monospace; }
  .risk.critical { background: rgba(224,74,58,0.12); color: var(--red); border: 1px solid rgba(224,74,58,0.4); }
  .risk.high { background: rgba(224,131,45,0.12); color: var(--amber); border: 1px solid rgba(224,131,45,0.4); }
  .risk.medium { background: rgba(201,162,39,0.12); color: var(--yellow); border: 1px solid rgba(201,162,39,0.4); }
  .risk.low { background: rgba(77,143,106,0.12); color: var(--green); border: 1px solid rgba(77,143,106,0.4); }
  .chain { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
  .chain-node { background: var(--ink); border: 1px solid var(--edge); color: var(--accent); padding: 4px 10px; border-radius: 4px; font-family: ui-monospace, monospace; font-size: 11px; }
  .chain-node.objective { color: var(--red); border-color: rgba(224,74,58,0.4); }
  .chain-arrow { color: var(--muted); }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th { text-align: left; color: var(--muted); text-transform: uppercase; font-size: 10px; letter-spacing: 0.08em; padding: 10px; background: var(--raised); border-bottom: 1px solid var(--edge); }
  td { padding: 10px; border-top: 1px solid var(--edge); }
  ul { padding-left: 20px; }
  li { margin: 6px 0; }
  .status { padding: 1px 6px; border-radius: 4px; font-family: ui-monospace, monospace; font-size: 10px; text-transform: uppercase; }
  .status.success { color: var(--green); }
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
    <h2>3. Attack Paths &amp; Kill Chains</h2>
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
    <div className="space-y-8">
      {/* Structural page header — not a card */}
      <div className="flex items-end justify-between gap-4 pb-6 border-b border-edge">
        <div>
          <h1 className="text-2xl font-semibold flex items-center gap-2" style={{ color: colors.paper }}>
            <FileText className="w-5 h-5" style={{ color: colors.signal }} />
            Executive & Technical Report Generator
          </h1>
          <p className="text-sm text-mute mt-1">
            Export HTML and Markdown deliverables with CVSS, MITRE, and attack-path details.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {lastGenerated && (
            <span className="flex items-center gap-1 text-[10px] font-mono" style={{ color: colors.signal }}>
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
      <div className="px-4 py-3 bg-panel border border-edge flex items-center gap-2">
        <span className="text-[10px] font-mono uppercase tracking-widest text-mute mr-2">Template</span>
        {REPORT_TYPES.map(({ type, label }) => (
          <button
            key={type}
            onClick={() => setReportType(type)}
            className="px-3 py-1.5 text-[11px] font-mono transition-colors duration-100"
            style={reportType === type
              ? { background: `${colors.signal}14`, color: colors.signal, border: `1px solid ${colors.signal}55` }
              : { color: colors.mute, border: '1px solid transparent' }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Dark-mode Report Preview */}
      <div className="px-8 py-8 space-y-6 bg-ink border border-edge">
        {/* Document Header */}
        <div className="pb-6 border-b border-edge">
          <span className="text-[10px] font-mono font-semibold tracking-widest uppercase block mb-1" style={{ color: colors.signal }}>
            Confidential // Red Team Assessment Report
          </span>
          <h1 className="text-3xl font-semibold font-mono" style={{ color: colors.paper }}>
            {activeEngagement?.name || 'Red Team Operation'}
          </h1>
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs mt-2 font-mono text-mute">
            <div>ORGANIZATION: <span className="text-paper">{activeEngagement?.client}</span></div>
            <div>PERIOD: <span className="text-paper">{activeEngagement?.startDate} → {activeEngagement?.endDate}</span></div>
            <div>PHASE: <span className="text-paper">{activeEngagement?.phase.toUpperCase()}</span></div>
            <div>STATUS: <span className="text-paper">{activeEngagement?.status.toUpperCase()}</span></div>
          </div>
        </div>

        {/* Executive Summary */}
        <div className="space-y-3">
          <h2 className="text-lg font-semibold font-mono pb-1 border-b border-edge" style={{ color: colors.signal }}>
            1. Executive Summary
          </h2>
          <p className="text-xs leading-relaxed text-mute">
            During the authorized engagement for {activeEngagement?.client}, Red Team operators evaluated perimeter defenses, target services, and attack paths to crown-jewel objectives. Findings were validated, scored using the CVSS 3.1 standard, and correlated against MITRE ATT&CK techniques.
          </p>

          <div className="grid grid-cols-4 gap-4 px-4 py-4 text-center font-mono bg-panel border border-edge">
            <div>
              <div className="text-[10px] uppercase tracking-widest text-faint">Scoped Targets</div>
              <div className="text-xl font-semibold" style={{ color: colors.paper }}>{activeTargets.length}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-widest text-faint">Total Findings</div>
              <div className="text-xl font-semibold" style={{ color: colors.paper }}>{activeFindings.length}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-widest text-faint">Critical</div>
              <div className="text-xl font-semibold" style={{ color: sev.critical }}>{sevCount('critical')}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-widest text-faint">High</div>
              <div className="text-xl font-semibold" style={{ color: sev.high }}>{sevCount('high')}</div>
            </div>
          </div>

          {activeEngagement && (activeEngagement.scopeItems?.length > 0) && (
            <div className="text-xs space-y-1">
              <span className="font-mono font-semibold text-mute">Assessment Scope:</span>
              <div className="flex flex-wrap gap-1.5">
                {activeEngagement.scopeItems.map((s) => (
                  <span key={s.id} className="badge text-[10px]" style={{ color: s.inScope ? colors.signal : sev.critical, borderColor: s.inScope ? colors.signal : sev.critical, background: `${s.inScope ? colors.signal : sev.critical}14` }}>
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
            <h2 className="text-lg font-semibold font-mono pb-1 border-b border-edge" style={{ color: colors.signal }}>
              2. Detailed Technical Findings & Remediation
            </h2>

            {activeFindings.length === 0 ? (
              <p className="text-xs text-faint">No findings logged in active engagement.</p>
            ) : (
              activeFindings.map((finding, idx) => {
                const target = targetFor(finding.targetId);
                return (
                  <div key={finding.id} className="px-4 py-4 space-y-2 text-xs bg-panel border border-edge">
                    <div className="flex items-center justify-between gap-4">
                      <span className="font-semibold" style={{ color: colors.paper }}>2.{idx + 1} {finding.title}</span>
                      <span className="font-mono font-semibold" style={{ color: ratingColor(finding.severity) }}>CVSS {finding.cvssScore.toFixed(1)} · {finding.severity.toUpperCase()}</span>
                    </div>
                    {finding.cvssVector && <div className="font-mono text-[10px] text-faint">Vector: {finding.cvssVector.vectorString}</div>}
                    <div className="font-mono text-[10px] text-mute">
                      Affected: {finding.affectedAsset || target?.hostname || target?.ip || 'N/A'} | CVE: {finding.cveIds.join(', ') || 'None'} | MITRE: {finding.mitretechniqueIds.join(', ') || 'N/A'}
                    </div>
                    <p className="text-mute">{finding.description}</p>
                    {finding.technicalDetails && <p className="text-mute"><span className="font-semibold text-paper">Technical Details:</span> {finding.technicalDetails}</p>}
                    {finding.impact && <p className="text-mute"><span className="font-semibold text-paper">Impact:</span> {finding.impact}</p>}
                    {finding.stepsToReproduce && <p className="text-mute"><span className="font-semibold text-paper">Reproduction:</span> {finding.stepsToReproduce}</p>}
                    <div className="font-mono pt-1" style={{ color: colors.signal }}>Remediation: {finding.remediation}</div>
                    {finding.evidence.length > 0 && (
                      <div className="font-mono text-[10px] text-faint">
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
            <h2 className="text-lg font-semibold font-mono pb-1 border-b border-edge" style={{ color: colors.signal }}>
              3. Attack Paths & Kill Chains
            </h2>
            {activeAttackPaths.map((p, i) => (
              <div key={p.id} className="px-4 py-4 bg-panel border border-edge">
                <div className="flex items-center gap-2 mb-1">
                  <GitMerge className="w-4 h-4" style={{ color: colors.signal }} />
                  <span className="font-semibold text-sm" style={{ color: colors.paper }}>3.{i + 1} {p.name}</span>
                  <span className="badge text-[9px] font-mono" style={{ color: rating[p.riskLevel], borderColor: rating[p.riskLevel], background: `${rating[p.riskLevel]}14` }}>{p.riskLevel}</span>
                </div>
                <p className="text-xs text-mute">{p.description}</p>
                <div className="flex flex-wrap items-center gap-2 mt-2 font-mono text-[11px]">
                  {p.nodes.map((n, idx) => (
                    <React.Fragment key={n.id}>
                      <span className="px-2 py-1 bg-ink border border-edge" style={{ color: n.type === 'objective' ? sev.critical : colors.signal }}>{n.label}</span>
                      {idx < p.nodes.length - 1 && <span className="text-faint">→</span>}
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
            <h2 className="text-lg font-semibold font-mono pb-1 border-b border-edge" style={{ color: colors.signal }}>
              4. MITRE ATT&CK Technique Coverage
            </h2>
            <div className="text-xs bg-panel border border-edge overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="text-mute uppercase text-[10px] font-mono" style={{ background: colors.raised }}>
                    <th className="p-3 text-left">Technique</th>
                    <th className="p-3 text-left">Associated Findings</th>
                  </tr>
                </thead>
                <tbody>
                  {[...new Set(activeFindings.flatMap((f) => f.mitretechniqueIds))].map((t) => (
                    <tr key={t} className="border-t border-edge">
                      <td className="p-3 font-mono" style={{ color: sev.info }}>{t}</td>
                      <td className="p-3 text-mute">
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
            <h2 className="text-lg font-semibold font-mono pb-1 border-b border-edge" style={{ color: colors.signal }}>
              5. Methodology & Tooling
            </h2>
            <p className="text-xs leading-relaxed text-mute">
              Reconnaissance and vulnerability scanning were executed with real security tooling (Nmap, Nikto, Gobuster, Subfinder, SQLMap, Hydra). Findings were triaged, scored with CVSS 3.1, and mapped to MITRE ATT&CK techniques. All activity was conducted within the documented scope and rules of engagement.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Reports;
