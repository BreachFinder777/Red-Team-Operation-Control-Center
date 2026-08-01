import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Cell, Tooltip, ResponsiveContainer, PieChart, Pie } from 'recharts';
import { colors } from '../theme';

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
        background: colors.panel,
        border: `1px solid ${colors.edge}`,
        padding: '8px 12px',
        fontSize: '11px',
        fontFamily: '"IBM Plex Mono", monospace',
        color: colors.paper,
      }}
    >
      <div style={{ color: colors.mute, marginBottom: 4 }}>
        {String(label ?? item.name ?? '').toUpperCase()}
      </div>
      <div style={{ color: colors.paper, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ width: 8, height: 8, background: item.payload?.color || item.color, display: 'inline-block' }} />
        {item.value} finding(s)
      </div>
    </div>
  );
};

export const SeverityCharts: React.FC<{ sevData: SevDataItem[]; totalFindings: number }> = ({ sevData, totalFindings }) => {
  const visible = sevData.filter((s) => s.count > 0);

  return (
    <div className="grid grid-cols-1 md:grid-cols-5 gap-8 items-center">
      {/* Bar chart */}
      <div className="md:col-span-3" style={{ height: 220 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={sevData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <XAxis dataKey="label" tick={{ fill: colors.mute, fontSize: 10, fontFamily: '"IBM Plex Mono", monospace' }} axisLine={{ stroke: colors.edge }} tickLine={false} />
            <YAxis tick={{ fill: colors.faint, fontSize: 10, fontFamily: '"IBM Plex Mono", monospace' }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip cursor={{ fill: 'rgba(230,184,0,0.05)' }} content={<ChartTooltip />} />
            <Bar dataKey="count" maxBarSize={40}>
              {sevData.map((s) => (
                <Cell key={s.label} fill={s.color} fillOpacity={s.count > 0 ? 1 : 0.15} />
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
              <Pie data={visible} dataKey="count" nameKey="label" innerRadius={58} outerRadius={80} paddingAngle={2} stroke="none">
                {visible.map((s) => (
                  <Cell key={s.label} fill={s.color} />
                ))}
              </Pie>
              <Tooltip content={<ChartTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-2xl font-semibold font-mono" style={{ color: colors.signal }}>{totalFindings}</span>
            <span className="text-[9px] font-mono uppercase tracking-widest text-mute">Findings</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-1 mt-4">
          {visible.map((s) => (
            <span key={s.label} className="flex items-center gap-2 text-[10px] font-mono text-mute">
              <span className="w-2 h-2" style={{ background: s.color }} />
              {s.label} · {Math.round((s.count / totalFindings) * 100)}%
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SeverityCharts;
