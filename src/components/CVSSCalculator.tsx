import React, { useMemo, useState } from 'react';

const HTB = '#7dd33b';
const RED = '#f47070';
const AMBER = '#f0a65a';
const BLUE = '#5da7ff';
const BORDER = '#1f2937';
const DARK_BG = '#0a0e14';

export interface CVSSMetrics {
  AV: 'N' | 'A' | 'L' | 'P';
  AC: 'L' | 'H';
  PR: 'N' | 'L' | 'H';
  UI: 'N' | 'R';
  S: 'U' | 'C';
  C: 'H' | 'L' | 'N';
  I: 'H' | 'L' | 'N';
  A: 'H' | 'L' | 'N';
}

const DEFAULT_METRICS: CVSSMetrics = {
  AV: 'N',
  AC: 'L',
  PR: 'N',
  UI: 'N',
  S: 'U',
  C: 'H',
  I: 'H',
  A: 'H',
};

export function calculateCVSS(metrics: CVSSMetrics): { score: number; vector: string; rating: string } {
  const AV: Record<string, number> = { N: 0.85, A: 0.62, L: 0.55, P: 0.2 };
  const AC: Record<string, number> = { L: 0.77, H: 0.44 };
  const UI: Record<string, number> = { N: 0.85, R: 0.62 };
  const PR: Record<string, Record<string, number>> = {
    U: { N: 0.85, L: 0.62, H: 0.27 },
    C: { N: 0.85, L: 0.68, H: 0.5 },
  };
  const IA: Record<string, number> = { H: 0.56, L: 0.22, N: 0 };

  const ISS = 1 - (1 - IA[metrics.C]) * (1 - IA[metrics.I]) * (1 - IA[metrics.A]);
  const Impact = metrics.S === 'C'
    ? 7.52 * (ISS - 0.029) - 3.25 * Math.pow(ISS - 0.02, 15)
    : 6.42 * ISS;
  const Exploitability = 8.22 * AV[metrics.AV] * AC[metrics.AC] * PR[metrics.S][metrics.PR] * UI[metrics.UI];

  let baseScore: number;
  if (metrics.S === 'U') {
    baseScore = Math.min(Impact + Exploitability, 10);
  } else {
    baseScore = Math.min(1.08 * (Impact + Exploitability), 10);
  }
  baseScore = Math.max(0, Math.min(10, baseScore));
  const score = Math.round(baseScore * 10) / 10;

  let rating: string;
  if (score === 0) rating = 'None';
  else if (score < 4) rating = 'Low';
  else if (score < 7) rating = 'Medium';
  else if (score < 9) rating = 'High';
  else rating = 'Critical';

  const vector = `CVSS:3.1/AV:${metrics.AV}/AC:${metrics.AC}/PR:${metrics.PR}/UI:${metrics.UI}/S:${metrics.S}/C:${metrics.C}/I:${metrics.I}/A:${metrics.A}`;
  return { score, vector, rating };
}

export function ratingColor(rating: string): string {
  switch (rating) {
    case 'Critical': return RED;
    case 'High': return AMBER;
    case 'Medium': return BLUE;
    case 'Low': return HTB;
    default: return '#64748b';
  }
}

const GROUP_DEFS: { key: keyof CVSSMetrics; label: string; options: { value: string; label: string }[] }[] = [
  { key: 'AV', label: 'Attack Vector', options: [{ value: 'N', label: 'Network (N)' }, { value: 'A', label: 'Adjacent (A)' }, { value: 'L', label: 'Local (L)' }, { value: 'P', label: 'Physical (P)' }] },
  { key: 'AC', label: 'Attack Complexity', options: [{ value: 'L', label: 'Low (L)' }, { value: 'H', label: 'High (H)' }] },
  { key: 'PR', label: 'Privileges Required', options: [{ value: 'N', label: 'None (N)' }, { value: 'L', label: 'Low (L)' }, { value: 'H', label: 'High (H)' }] },
  { key: 'UI', label: 'User Interaction', options: [{ value: 'N', label: 'None (N)' }, { value: 'R', label: 'Required (R)' }] },
  { key: 'S', label: 'Scope', options: [{ value: 'U', label: 'Unchanged (U)' }, { value: 'C', label: 'Changed (C)' }] },
  { key: 'C', label: 'Confidentiality', options: [{ value: 'H', label: 'High (H)' }, { value: 'L', label: 'Low (L)' }, { value: 'N', label: 'None (N)' }] },
  { key: 'I', label: 'Integrity', options: [{ value: 'H', label: 'High (H)' }, { value: 'L', label: 'Low (L)' }, { value: 'N', label: 'None (N)' }] },
  { key: 'A', label: 'Availability', options: [{ value: 'H', label: 'High (H)' }, { value: 'L', label: 'Low (L)' }, { value: 'N', label: 'None (N)' }] },
];

interface Props {
  initial?: CVSSMetrics;
  onChange: (metrics: CVSSMetrics, result: { score: number; vector: string; rating: string }) => void;
}

export const CVSSCalculator: React.FC<Props> = ({ initial, onChange }) => {
  const [metrics, setMetrics] = useState<CVSSMetrics>(initial || DEFAULT_METRICS);

  const result = useMemo(() => calculateCVSS(metrics), [metrics]);

  const update = (key: keyof CVSSMetrics, value: string) => {
    const next = { ...metrics, [key]: value };
    setMetrics(next);
    onChange(next, calculateCVSS(next));
  };

  return (
    <div className="space-y-4" style={{ background: DARK_BG, border: `1px solid ${BORDER}`, borderRadius: '12px', padding: '16px' }}>
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs font-mono font-bold" style={{ color: HTB }}>CVSS 3.1 BASE SCORE CALCULATOR</span>
          <p className="text-[10px] text-slate-500 font-mono mt-0.5">Adjust metrics to derive severity score</p>
        </div>
        <div className="text-right">
          <div className="text-3xl font-bold font-mono" style={{ color: ratingColor(result.rating) }}>{result.score.toFixed(1)}</div>
          <div className="text-[10px] font-mono uppercase" style={{ color: ratingColor(result.rating) }}>{result.rating}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {GROUP_DEFS.map((g) => (
          <div key={g.key} className="p-2 rounded-lg" style={{ background: '#11161f', border: `1px solid ${BORDER}` }}>
            <label className="block text-[9px] font-mono uppercase tracking-widest text-slate-500 mb-1">{g.label}</label>
            <select
              className="input-field !py-1 text-[11px]"
              value={metrics[g.key]}
              onChange={(e) => update(g.key, e.target.value)}
            >
              {g.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        ))}
      </div>

      <div className="p-2 rounded font-mono text-[11px] break-all" style={{ background: '#0a0e14', border: `1px dashed ${BORDER}`, color: '#8b98a9' }}>
        <span className="text-slate-500">VECTOR: </span>{result.vector}
      </div>
    </div>
  );
};

export default CVSSCalculator;