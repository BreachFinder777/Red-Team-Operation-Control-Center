import React from 'react';
import { EngagementPhase } from '../types/index';
import { CheckCircle2, Circle } from 'lucide-react';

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

const HTB = '#7dd33b';

export const PhaseTracker: React.FC<PhaseTrackerProps> = ({ currentPhase, onPhaseChange }) => {
  const currentIndex = PHASES.findIndex((p) => p.id === currentPhase);

  return (
    <div
      className="w-full p-4 overflow-x-auto rounded-xl"
      style={{ background: '#161d29', border: '1px solid #1f2937' }}
    >
      <div className="flex items-center justify-between min-w-[700px]">
        {PHASES.map((phase, idx) => {
          const isDone = idx < currentIndex;
          const isCurrent = idx === currentIndex;

          return (
            <div
              key={phase.id}
              onClick={() => onPhaseChange?.(phase.id)}
              className={`flex items-center gap-2 cursor-pointer transition-all ${
                isCurrent
                  ? 'font-bold scale-105'
                  : isDone
                  ? 'font-medium text-slate-400'
                  : 'text-slate-600 hover:text-slate-500'
              }`}
              style={isCurrent ? { color: HTB } : {}}
            >
              {isDone ? (
                <CheckCircle2 className="w-5 h-5 text-slate-500" />
              ) : isCurrent ? (
                <div
                  className="w-5 h-5 rounded-full border-2 flex items-center justify-center"
                  style={{ borderColor: HTB }}
                >
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{ background: HTB }}
                  />
                </div>
              ) : (
                <Circle className="w-5 h-5 text-slate-700" />
              )}
              <span className="text-xs uppercase tracking-wider font-mono">{phase.label}</span>
              {idx < PHASES.length - 1 && (
                <div
                  className={`h-0.5 w-8 mx-2 ${idx < currentIndex ? '' : 'bg-slate-800'}`}
                  style={idx < currentIndex ? { background: 'rgba(125,211,59,0.4)' } : {}}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
