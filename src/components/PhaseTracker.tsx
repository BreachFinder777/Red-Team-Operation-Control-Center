import React from 'react';
import { EngagementPhase } from '../types/index';
import { Check } from 'lucide-react';
import { colors, sev } from '../theme';

interface PhaseTrackerProps {
  currentPhase: EngagementPhase;
  onPhaseChange?: (phase: EngagementPhase) => void;
}

const PHASES: { id: EngagementPhase; label: string }[] = [
  { id: 'planning', label: 'Planning' },
  { id: 'reconnaissance', label: 'Reconnaissance' },
  { id: 'vulnerability-analysis', label: 'Vuln Analysis' },
  { id: 'exploitation', label: 'Exploitation' },
  { id: 'post-exploitation', label: 'Post-Exploit' },
  { id: 'reporting', label: 'Reporting' },
  { id: 'complete', label: 'Complete' },
];

export const PhaseTracker: React.FC<PhaseTrackerProps> = ({ currentPhase, onPhaseChange }) => {
  const currentIndex = PHASES.findIndex((p) => p.id === currentPhase);

  return (
    <div className="w-full py-2 overflow-x-auto border border-edge bg-panel">
      <div className="flex items-center justify-between min-w-[700px] px-4">
        {PHASES.map((phase, idx) => {
          const isDone = idx < currentIndex;
          const isCurrent = idx === currentIndex;

          return (
            <div
              key={phase.id}
              onClick={() => onPhaseChange?.(phase.id)}
              className={`flex items-center gap-2 cursor-pointer h-8 ${
                isCurrent
                  ? 'font-semibold'
                  : isDone
                  ? 'font-medium text-mute'
                  : 'text-faint hover:text-mute'
              }`}
              style={isCurrent ? { color: colors.signal } : {}}
            >
              <span
                className="w-5 h-5 border flex items-center justify-center shrink-0"
                style={{
                  borderColor: isCurrent ? colors.signal : isDone ? sev.low : colors.edge,
                  color: isDone ? sev.low : undefined,
                  background: isDone ? 'rgba(77,143,106,0.12)' : 'transparent',
                }}
              >
                {isDone ? <Check className="w-3 h-3" /> : isCurrent ? <span className="w-1.5 h-1.5" style={{ background: colors.signal }} /> : null}
              </span>
              <span className="text-xs uppercase tracking-wider font-mono">{phase.label}</span>
              {idx < PHASES.length - 1 && (
                <div className="h-px w-8 mx-2" style={{ background: isDone ? sev.low : colors.edge }} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
