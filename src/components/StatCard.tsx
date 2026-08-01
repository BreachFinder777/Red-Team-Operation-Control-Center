import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  color?: 'cyan' | 'red' | 'amber' | 'emerald' | 'purple';
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  color = 'cyan',
}) => {
  const colorMap = {
    cyan:    'text-htb-green border-htb-green/30 bg-htb-green/10',
    red:     'text-cyber-red border-cyber-red/30 bg-cyber-red/10',
    amber:   'text-cyber-amber border-cyber-amber/30 bg-cyber-amber/10',
    emerald: 'text-htb-green border-htb-green/30 bg-htb-green/10',
    purple:  'text-cyber-purple border-cyber-purple/30 bg-cyber-purple/10',
  };

  return (
    <div className="glass-panel p-5 flex items-center justify-between">
      <div>
        <span className="text-xs font-medium text-slate-400 uppercase tracking-wider block mb-1">
          {title}
        </span>
        <div className="text-2xl font-bold font-mono text-slate-100">{value}</div>
        {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
      </div>
      <div className={`p-3 rounded-xl border ${colorMap[color]}`}>
        <Icon className="w-6 h-6" />
      </div>
    </div>
  );
};
