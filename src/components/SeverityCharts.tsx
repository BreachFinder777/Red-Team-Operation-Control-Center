import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Cell, Tooltip, ResponsiveContainer, PieChart, Pie } from 'recharts';

const HTB = '#7dd33b';
const BORDER = '#1f2937';
const PANEL2 = '#11161f';

export interface SevDataItem {
  label: string;
  count: number;
  color: string;
}

const ChartTooltip: React.FC<any> = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  return (
    <div
      style={{
        background: PANEL2,
        border: `1px solid ${BORDER}`,
        borderRadius: '10px',
        padding: '8px 12px',
        fontSize: '11px',
        fontFamily: 'IBM Plex Mono, monospace',
        color: '#e6edf3',
        boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
      }}
    >
      <div style={{ color: '#8b98a9', marginBottom: 4 }}>
        {String(label ?? item.name ?? '').toUpperCase()}
      </div>
      <div style={{ color: '#e6edf3', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ width: 8, height: 8, borderRadius: '50%', background: item.payload?.color || item.color, display: 'inline-block' }} />
        {item.value} finding(s)
      </div>
    </div>
  );
};

export const SeverityCharts: React.FC<{ sevData: SevDataItem[]; totalFindings: number }> = ({ sevData, totalFindings }) => {
  const visible = sevData.filter((s) => s.count > 0);

  return (
    <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-center">
      {/* Bar chart */}
      <div className="md:col-span-3" style={{ height: 220 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={sevData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <XAxis dataKey="label" tick={{ fill: '#8b98a9', fontSize: 10, fontFamily: 'IBM Plex Mono, monospace' }} axisLine={{ stroke: BORDER }} tickLine={false} />
            <YAxis tick={{ fill: '#566170', fontSize: 10, fontFamily: 'IBM Plex Mono, monospace' }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip cursor={{ fill: 'rgba(125,211,59,0.04)' }} content={<ChartTooltip />} />
            <Bar dataKey="count" radius={[6, 6, 2, 2]} maxBarSize={44}>
              {sevData.map((s) => (
                <Cell key={s.label} fill={s.color} fillOpacity={s.count > 0 ? 0.9 : 0.12} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Donut chart */}
      <div className="md:col-span-2 flex flex-col items-center">
        <div style={{ position: 'relative', width: 180, height: 180 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={visible} dataKey="count" nameKey="label" innerRadius={58} outerRadius={80} paddingAngle={3} stroke="none">
                {visible.map((s) => (
                  <Cell key={s.label} fill={s.color} />
                ))}
              </Pie>
              <Tooltip content={<ChartTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-2xl font-bold font-mono" style={{ color: HTB }}>{totalFindings}</span>
            <span className="text-[9px] font-mono uppercase tracking-widest text-slate-500">Findings</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-3">
          {visible.map((s) => (
            <span key={s.label} className="flex items-center gap-1.5 text-[10px] font-mono text-slate-400">
              <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
              {s.label} · {Math.round((s.count / totalFindings) * 100)}%
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SeverityCharts;
