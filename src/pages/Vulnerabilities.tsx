import React from 'react';
import { useApp } from '../store/AppContext';
import { SeverityBadge } from '../components/SeverityBadge';
import { ShieldAlert } from 'lucide-react';
import { colors } from '../theme';

export const Vulnerabilities: React.FC = () => {
  const { activeFindings } = useApp();

  return (
    <div className="space-y-8">
      {/* Structural page header — not a card */}
      <div className="pb-6 border-b border-edge">
        <h1 className="text-2xl font-semibold flex items-center gap-2" style={{ color: colors.paper }}>
          <ShieldAlert className="w-5 h-5" style={{ color: colors.signal }} />
          Vulnerability Database & CVSS Matrix
        </h1>
        <p className="text-sm text-mute mt-1">
          Catalog of identified vulnerabilities, CVSS 3.1 scores, and MITRE technique correlation.
        </p>
      </div>

      {/* Vulnerabilities Table */}
      <div className="border border-edge bg-panel overflow-hidden">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-edge bg-ink">
              <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-mute">Severity</th>
              <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-mute">Vulnerability Title</th>
              <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-mute">CVSS</th>
              <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-mute">CVE Reference</th>
              <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-mute">MITRE Mapping</th>
              <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-mute">Status</th>
              <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-mute">Found</th>
            </tr>
          </thead>
          <tbody style={{ color: colors.paper }}>
            {activeFindings.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-8 py-8 text-center text-mute">
                  No vulnerabilities recorded in active engagement. Run scans in Reconnaissance to populate findings.
                </td>
              </tr>
            ) : (
              activeFindings.map((finding) => (
                <tr
                  key={finding.id}
                  className="border-b border-edge last:border-b-0 hover:bg-raised transition-colors"
                >
                  <td className="px-4 py-4">
                    <SeverityBadge severity={finding.severity} />
                  </td>
                  <td className="px-4 py-4">
                    <div className="font-medium" style={{ color: colors.paper }}>{finding.title}</div>
                    <div className="text-mute text-[11px] line-clamp-1 mt-1">{finding.description}</div>
                  </td>
                  <td className="px-4 py-4 font-mono font-semibold">{String(finding.cvssScore ?? 'N/A')}</td>
                  <td className="px-4 py-4 font-mono" style={{ color: colors.signal }}>
                    {finding.cveIds.length ? finding.cveIds.join(', ') : 'N/A'}
                  </td>
                  <td className="px-4 py-4 font-mono text-sev-info">
                    {finding.mitretechniqueIds.length ? finding.mitretechniqueIds.join(', ') : 'T1595'}
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className="px-2 h-5 leading-5 uppercase text-[10px] font-mono border"
                      style={{ color: colors.signal, borderColor: colors.edge }}
                    >
                      {finding.status}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-mute text-[11px] font-mono whitespace-nowrap">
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
