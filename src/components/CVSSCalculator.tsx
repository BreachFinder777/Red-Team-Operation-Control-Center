import React, { useMemo, useState } from 'react';
import { colors, rating } from '../theme';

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

  let ratingName: string;
  if (score === 0) ratingName = 'None';
  else if (score < 4) ratingName = 'Low';
  else if (score < 7) ratingName = 'Medium';
  else if (score < 9) ratingName = 'High';
  else ratingName = 'Critical';

  const vector = `CVSS:3.1/AV:${metrics.AV}/AC:${metrics.AC}/PR:${metrics.PR}/UI:${metrics.UI}/S:${metrics.S}/C:${metrics.C}/I:${metrics.I}/A:${metrics.A}`;
  return { score, vector, rating: ratingName };
}

export function ratingColor(ratingName: string): string {
  return rating[ratingName as keyof typeof rating] || colors.faint;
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
    <div className="border border-edge bg-panel p-6 space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <span className="block text-xs font-mono font-semibold tracking-wider" style={{ color: colors.signal }}>
            CVSS 3.1 BASE SCORE CALCULATOR
          </span>
          <p className="text-[11px] text-mute font-mono mt-1">Adjust metrics to derive severity score</p>
        </div>
        <div className="text-right">
          <div className="text-3xl font-semibold font-mono" style={{ color: ratingColor(result.rating) }}>{result.score.toFixed(1)}</div>
          <div className="text-[10px] font-mono uppercase tracking-wider" style={{ color: ratingColor(result.rating) }}>{result.rating}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {GROUP_DEFS.map((g) => (
          <div key={g.key}>
            <label className="block text-[10px] font-mono uppercase tracking-widest text-mute mb-1">{g.label}</label>
            <select
              className="input-field !h-8 !py-0 text-[11px]"
              value={metrics[g.key]}
              onChange={(e) => update(g.key, e.target.value)}
            >
              {g.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        ))}
      </div>

      <div className="px-3 py-2 border border-dashed border-edge font-mono text-[11px] break-all text-mute">
        <span className="text-faint">VECTOR: </span>{result.vector}
      </div>
    </div>
  );
};

export default CVSSCalculator;
