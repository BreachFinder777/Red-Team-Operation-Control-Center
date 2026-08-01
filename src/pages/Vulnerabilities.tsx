import React from 'react';
import { useApp } from '../store/AppContext';
import { SeverityBadge } from '../components/SeverityBadge';
import { ShieldAlert } from 'lucide-react';

const HTB = '#7dd33b';
const BORDER = '#1f2937';
const DARK_BG = '#0a0e14';

export const Vulnerabilities: React.FC = () => {
  const { activeFindings } = useApp();

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex items-center justify-between glass-panel p-5">
        <div>
          <h1 className="text-xl font-bold font-mono text-slate-100 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5" style={{ color: '#f47070' }} />
            Vulnerability Database & CVSS Matrix
          </h1>
          <p className="text-xs text-slate-400">
            Catalog of identified vulnerabilities, CVSS 3.1 scores, and MITRE technique correlation.
          </p>
        </div>
      </div>

      {/* Vulnerabilities Table */}
      <div className="glass-panel overflow-hidden" style={{ border: `1px solid ${BORDER}` }}>
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr
              style={{
                background: DARK_BG,
                borderBottom: `1px solid ${BORDER}`,
                color: '#64748b',
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                fontFamily: 'monospace',
              }}
            >
              <th className="p-4">Severity</th>
              <th className="p-4">Vulnerability Title</th>
              <th className="p-4">CVSS</th>
              <th className="p-4">CVE Reference</th>
              <th className="p-4">MITRE Mapping</th>
              <th className="p-4">Status</th>
              <th className="p-4">Found</th>
            </tr>
          </thead>
          <tbody className="text-slate-300">
            {activeFindings.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-slate-500">
                  No vulnerabilities recorded in active engagement. Run scans in Reconnaissance to populate findings.
                </td>
              </tr>
            ) : (
              activeFindings.map((finding) => (
                <tr
                  key={finding.id}
                  className="transition-colors"
                  style={{ borderBottom: `1px solid ${BORDER}` }}
                  onMouseOver={(e) => (e.currentTarget.style.background = 'rgba(125,211,59,0.03)')}
                  onMouseOut={(e) => (e.currentTarget.style.background = '')}
                >
                  <td className="p-4">
                    <SeverityBadge severity={finding.severity} />
                  </td>
                  <td className="p-4">
                    <div className="font-semibold text-slate-100">{finding.title}</div>
                    <div className="text-slate-400 text-[11px] line-clamp-1 mt-0.5">{finding.description}</div>
                  </td>
                  <td className="p-4 font-mono font-bold text-slate-200">{String(finding.cvssScore ?? 'N/A')}</td>
                  <td className="p-4 font-mono" style={{ color: HTB }}>
                    {finding.cveIds.length ? finding.cveIds.join(', ') : 'N/A'}
                  </td>
                  <td className="p-4 font-mono" style={{ color: '#a78bfa' }}>
                    {finding.mitretechniqueIds.length ? finding.mitretechniqueIds.join(', ') : 'T1595'}
                  </td>
                  <td className="p-4">
                    <span
                      className="px-2 py-0.5 rounded uppercase text-[10px] font-mono"
                      style={{
                        background: 'rgba(125,211,59,0.08)',
                        color: HTB,
                        border: `1px solid rgba(125,211,59,0.35)`,
                      }}
                    >
                      {finding.status}
                    </span>
                  </td>
                  <td className="p-4 text-slate-400 text-[11px] font-mono whitespace-nowrap">
                    {finding.createdAt ? new Date(finding.createdAt).toLocaleString() : '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
