import React, { useState } from 'react';
import { MITRE_TACTICS, MITRE_TECHNIQUES } from '../data/mitreAttack';
import { useApp } from '../store/AppContext';
import { useSessionState } from '../hooks/useSessionState';
import { Grid, ExternalLink } from 'lucide-react';
import { colors, sev } from '../theme';

export const MitreAttack: React.FC = () => {
  const { activeFindings } = useApp();
  const [selectedTacticId, setSelectedTacticId] = useSessionState<string>('mitre.selectedTacticId', MITRE_TACTICS[0].id);

  // Collect all technique IDs linked to active findings
  const activeTechniqueIds = new Set(activeFindings.flatMap((f) => f.mitretechniqueIds));

  const currentTactic = MITRE_TACTICS.find((t) => t.id === selectedTacticId) || MITRE_TACTICS[0];
  const tacticTechniques = MITRE_TECHNIQUES.filter((t) => t.tacticIds.includes(currentTactic.id));

  return (
    <div className="space-y-8">
      {/* Structural page header — not a card */}
      <div className="pb-6 border-b border-edge">
        <h1 className="text-2xl font-semibold flex items-center gap-2" style={{ color: colors.paper }}>
          <Grid className="w-5 h-5" style={{ color: colors.signal }} />
          MITRE ATT&CK Matrix Framework Mapping
        </h1>
        <p className="text-sm text-mute mt-1">
          Interactive Enterprise ATT&CK matrix visualization across 14 tactical phases.
        </p>
      </div>

      {/* Structural tab bar — part of layout, bottom border marks active */}
      <div className="border-b border-edge overflow-x-auto">
        <div className="flex items-stretch min-w-max">
          {MITRE_TACTICS.map((tactic) => {
            const isSelected = tactic.id === selectedTacticId;
            const techniqueCount = MITRE_TECHNIQUES.filter((t) => t.tacticIds.includes(tactic.id)).length;

            return (
              <button
                key={tactic.id}
                onClick={() => setSelectedTacticId(tactic.id)}
                aria-selected={isSelected}
                className={`px-4 h-10 text-xs font-mono flex items-center gap-2 border-b-2 -mb-px transition-colors duration-100 ${
                  isSelected
                    ? 'border-signal text-paper font-semibold bg-raised'
                    : 'border-transparent text-mute hover:text-paper hover:bg-raised'
                }`}
              >
                <span>{tactic.name}</span>
                <span className="px-1.5 text-[10px] border border-edge text-mute">{techniqueCount}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Tactic Information */}
      <div className="space-y-6">
        <div className="pb-4 border-b border-edge">
          <h2 className="text-lg font-semibold font-mono" style={{ color: colors.paper }}>
            {currentTactic.name}{' '}
            <span className="text-xs text-mute">({currentTactic.id})</span>
          </h2>
          <p className="text-xs text-mute mt-1">{currentTactic.description}</p>
        </div>

        {/* Techniques Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tacticTechniques.map((tech) => {
            const isExecutedInEngagement = activeTechniqueIds.has(tech.id);

            return (
              <div
                key={tech.id}
                className="px-4 py-4 border bg-panel transition-colors"
                style={{
                  borderColor: isExecutedInEngagement ? sev.critical : colors.edge,
                  background: isExecutedInEngagement ? 'rgba(224,74,58,0.06)' : undefined,
                }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono font-semibold text-xs" style={{ color: colors.signal }}>
                    {tech.id}
                  </span>
                  {isExecutedInEngagement && (
                    <span className="badge badge-critical text-[9px]">Used in ops</span>
                  )}
                </div>

                <h4 className="font-medium text-xs mb-1" style={{ color: colors.paper }}>{tech.name}</h4>
                <p className="text-[11px] text-mute line-clamp-2 leading-relaxed mb-4">
                  {tech.description}
                </p>

                <a
                  href={tech.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[10px] font-mono text-mute hover:text-paper border-b border-transparent hover:border-signal transition-colors"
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
