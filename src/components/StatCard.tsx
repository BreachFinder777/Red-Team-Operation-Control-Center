import React from 'react';
import { LucideIcon } from 'lucide-react';
import { colors } from '../theme';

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
}) => {
  return (
    <div className="panel px-5 py-4 flex items-center justify-between">
      <div>
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mute block mb-2">
          {title}
        </span>
        <div className="text-2xl font-semibold font-mono" style={{ color: colors.paper }}>{value}</div>
        {subtitle && <p className="text-xs text-mute mt-1">{subtitle}</p>}
      </div>
      <div className="border border-edge w-10 h-10 flex items-center justify-center shrink-0">
        <Icon className="w-5 h-5" style={{ color: colors.signal }} />
      </div>
    </div>
  );
};
