import React, { useState } from 'react';
import { MITRE_TACTICS, MITRE_TECHNIQUES } from '../data/mitreAttack';
import { useApp } from '../store/AppContext';
import { useSessionState } from '../hooks/useSessionState';
import { Grid, ExternalLink } from 'lucide-react';

const HTB = '#7dd33b';
const RED = '#f47070';
const BORDER = '#1f2937';
const DARK_BG = '#0a0e14';
const PANEL_BG2 = '#11161f';

export const MitreAttack: React.FC = () => {
  const { activeFindings } = useApp();
  const [selectedTacticId, setSelectedTacticId] = useSessionState<string>('mitre.selectedTacticId', MITRE_TACTICS[0].id);

  // Collect all technique IDs linked to active findings
  const activeTechniqueIds = new Set(activeFindings.flatMap((f) => f.mitretechniqueIds));

  const currentTactic = MITRE_TACTICS.find((t) => t.id === selectedTacticId) || MITRE_TACTICS[0];
  const tacticTechniques = MITRE_TECHNIQUES.filter((t) => t.tacticIds.includes(currentTactic.id));

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex items-center justify-between glass-panel p-5">
        <div>
          <h1 className="text-xl font-bold font-mono text-slate-100 flex items-center gap-2">
            <Grid className="w-5 h-5" style={{ color: HTB }} />
            MITRE ATT&CK Matrix Framework Mapping
          </h1>
          <p className="text-xs text-slate-400">
            Interactive Enterprise ATT&CK matrix visualization across 14 tactical phases.
          </p>
        </div>
      </div>

      {/* Tactic Tabs Navigation Bar */}
      <div className="glass-panel p-2 overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {MITRE_TACTICS.map((tactic) => {
            const isSelected = tactic.id === selectedTacticId;
            const techniqueCount = MITRE_TECHNIQUES.filter((t) => t.tacticIds.includes(tactic.id)).length;

            return (
              <button
                key={tactic.id}
                onClick={() => setSelectedTacticId(tactic.id)}
                className={`px-3 py-2 rounded-lg text-xs font-mono transition-all flex items-center gap-2 ${
                  isSelected
                    ? 'font-bold'
                    : 'text-slate-400'
                }`}
                style={
                  isSelected
                    ? {
                        background: 'rgba(125,211,59,0.12)',
                        color: HTB,
                        border: `1px solid rgba(125,211,59,0.35)`,
                      }
                    : {}
                }
              >
                <span>{tactic.name}</span>
                <span
                  className="px-1.5 py-0.5 rounded text-[10px]"
                  style={{
                    background: isSelected ? 'rgba(125,211,59,0.08)' : DARK_BG,
                    color: isSelected ? HTB : '#4a5568',
                  }}
                >
                  {techniqueCount}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Tactic Information Card */}
      <div className="glass-panel p-5 space-y-4">
        <div
          className="flex items-center justify-between pb-3"
          style={{ borderBottom: `1px solid ${BORDER}` }}
        >
          <div>
            <h2 className="text-lg font-bold text-slate-100 font-mono">
              {currentTactic.name}{' '}
              <span className="text-xs" style={{ color: HTB }}>
                ({currentTactic.id})
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">{currentTactic.description}</p>
          </div>
        </div>

        {/* Techniques Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tacticTechniques.map((tech) => {
            const isExecutedInEngagement = activeTechniqueIds.has(tech.id);

            return (
              <div
                key={tech.id}
                className="p-4 rounded-xl border transition-all"
                style={
                  isExecutedInEngagement
                    ? {
                        background: 'rgba(244,112,112,0.06)',
                        border: '1px solid rgba(244,112,112,0.4)',
                      }
                    : {
                        background: DARK_BG,
                        border: `1px solid ${BORDER}`,
                      }
                }
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono font-bold text-xs" style={{ color: HTB }}>
                    {tech.id}
                  </span>
                  {isExecutedInEngagement && (
                    <span
                      className="badge text-[9px] px-2 py-0.5 rounded-full font-bold uppercase"
                      style={{
                        background: 'rgba(244,112,112,0.12)',
                        color: RED,
                        border: `1px solid rgba(244,112,112,0.4)`,
                      }}
                    >
                      USED IN OPS
                    </span>
                  )}
                </div>

                <h4 className="font-semibold text-slate-200 text-xs mb-1">{tech.name}</h4>
                <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed mb-3">
                  {tech.description}
                </p>

                <a
                  href={tech.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-500 transition-colors hover:text-lime-400"
                  style={{ '--hover-color': HTB } as React.CSSProperties}
                >
                  View ATT&CK Spec <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
