import React, { useState } from 'react';
import { useApp } from '../store/AppContext';
import { Target, RedTeamTool, ToolResult, ToolCategory } from '../types/index';
import { ToolRegistry } from '../tools/ToolRegistry.ts';
import '../tools/builtin'; // auto-registers tools
import { Terminal } from '../components/Terminal';
import { Modal } from '../components/Modal';
import { useSessionState } from '../hooks/useSessionState';
import { Plus, Play, Server, Shield, Upload } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { colors } from '../theme';
import { uploadWordlist } from '../services/api';

interface ToolWorkbenchProps {
  category: ToolCategory;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
}

export const ToolWorkbench: React.FC<ToolWorkbenchProps> = ({ category, title, subtitle, icon }) => {
  const { activeEngagement, activeTargets, activeToolResults, dispatch } = useApp();
  const tools = ToolRegistry.getEnabledTools().filter((t) => t.category === category);

  const [selectedTargetId, setSelectedTargetId] = useSessionState<string>(`workbench.${category}.selectedTargetId`, activeTargets[0]?.id || '');
  const [selectedToolId, setSelectedToolId] = useSessionState<string>(`workbench.${category}.selectedToolId`, tools[0]?.id || '');
  const [toolParams, setToolParams] = useSessionState<Record<string, any>>(`workbench.${category}.toolParams`, {});
  const [isExecuting, setIsExecuting] = useState(false);
  const [currentResult, setCurrentResult] = useSessionState<ToolResult | null>(`workbench.${category}.currentResult`, null);

  const handleWordlistUpload = async (paramName: string, file: File | null | undefined) => {
    if (!file) return;
    const path = await uploadWordlist(file);
    if (path) {
      setToolParams((prev: Record<string, any>) => ({ ...prev, [paramName]: path }));
    }
  };

  // Fall back to the most recent tool result persisted for the active engagement
  // (store → localStorage → SQLite) so output survives page navigation and refresh.
  // Sort by start/end time since DB reload order is not guaranteed.
  const latestPersistedResult = [...activeToolResults]
    .sort((a, b) => {
      const ta = new Date(a.endTime || a.startTime || 0).getTime();
      const tb = new Date(b.endTime || b.startTime || 0).getTime();
      return tb - ta;
    })[0] ?? null;
  const displayResult = currentResult ?? latestPersistedResult;

  // New Target Modal state
  const [isTargetModalOpen, setIsTargetModalOpen] = useState(false);
  const [targetForm, setTargetForm] = useState({
    ip: '',
    hostname: '',
    os: 'Linux',
    notes: '',
  });

  const selectedTarget = activeTargets.find((t) => t.id === selectedTargetId) || activeTargets[0];
  const selectedTool = ToolRegistry.getTool(selectedToolId) || tools[0];

  const handleAddTarget = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEngagement) return;

    const newTarget: Target = {
      id: uuidv4(),
      engagementId: activeEngagement.id,
      ip: targetForm.ip,
      hostname: targetForm.hostname,
      os: targetForm.os,
      ports: [],
      services: [],
      notes: targetForm.notes,
      tags: ['scoped'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    dispatch({ type: 'ADD_TARGET', payload: newTarget });
    setSelectedTargetId(newTarget.id);
    setIsTargetModalOpen(false);
    setTargetForm({ ip: '', hostname: '', os: 'Linux', notes: '' });
  };

  const handleRunTool = async () => {
    if (!selectedTool || !activeEngagement) return;

    setIsExecuting(true);
    setCurrentResult(null);

    const dummyTarget: Target = selectedTarget || {
      id: 'temp',
      engagementId: activeEngagement.id,
      ip: '127.0.0.1',
      hostname: 'target',
      os: 'Unknown',
      ports: [],
      services: [],
      notes: '',
      tags: [],
      createdAt: '',
      updatedAt: '',
    };

    try {
      const result = await ToolRegistry.executeTool(
        selectedTool.id,
        toolParams,
        dummyTarget,
        activeEngagement.id
      );

      setCurrentResult(result);
      dispatch({ type: 'ADD_TOOL_RESULT', payload: result });

      // Auto-update target ports if Nmap found open ports
      if (selectedTool.id === 'nmap') {
        try {
          const rawBytes = result.rawOutput;
          const portMatches = [...rawBytes.matchAll(/^(\d+)\/(\w+)\s+(open|closed|filtered)\s+(\S+)\s*(.*)$/gm)];
          if (portMatches.length > 0 && selectedTarget) {
            const ports = portMatches.map((m) => ({
              port: parseInt(m[1]),
              protocol: (m[2] as 'tcp' | 'udp') || 'tcp',
              state: m[3] as 'open' | 'closed' | 'filtered',
              service: m[4] || 'unknown',
              version: m[5]?.trim() || '',
            }));
            const openPorts = ports.filter((p) => p.state === 'open');
            dispatch({
              type: 'UPDATE_TARGET',
              payload: {
                ...selectedTarget,
                ports,
                services: openPorts.map((p) => `${p.port}/${p.service}`),
                updatedAt: new Date().toISOString(),
              },
            });
          }
        } catch { /* port parsing is best-effort */ }
      }

      // Auto-create findings if tool discovered vulnerabilities
      if (result.findings && result.findings.length > 0) {
        result.findings.forEach((f) => {
          dispatch({
            type: 'ADD_FINDING',
            payload: {
              id: uuidv4(),
              engagementId: activeEngagement.id,
              targetId: dummyTarget.id,
              title: f.title || 'Tool Discovered Vulnerability',
              description: f.description || result.output,
              severity: f.severity || 'medium',
              status: 'confirmed',
              cvssScore: 6.5,
              cveIds: [],
              mitretechniqueIds: ['T1595'],
              evidence: [
                {
                  id: uuidv4(),
                  type: 'command-output',
                  title: `${selectedTool.name} Output`,
                  content: result.rawOutput,
                  timestamp: new Date().toISOString(),
                },
              ],
              remediation: 'Review tool output and patch target service.',
              impact: 'Security vulnerability identified via automated security tool.',
              stepsToReproduce: `Executed ${selectedTool.name} with parameters: ${JSON.stringify(toolParams)}`,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          });
        });
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsExecuting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Structural page header — not a card */}
      <div className="flex items-end justify-between gap-4 pb-6 border-b border-edge">
        <div>
          <h1 className="text-2xl font-semibold flex items-center gap-2" style={{ color: colors.paper }}>
            <span style={{ color: colors.signal }}>{icon}</span>
            {title}
          </h1>
          <p className="text-sm text-mute mt-1">{subtitle}</p>
        </div>
        <button onClick={() => setIsTargetModalOpen(true)} className="btn btn-primary">
          <Plus className="w-4 h-4" /> Add Target Host
        </button>
      </div>

      {/* Target Selector & Tool Console Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Target & Tool Configuration */}
        <div className="space-y-8">
          {/* Target Host Selector */}
          <div className="panel p-5 space-y-4">
            <h2 className="text-sm font-semibold flex items-center gap-2" style={{ color: colors.paper }}>
              <Server className="w-4 h-4" style={{ color: colors.signal }} />
              1. Select Target Host
            </h2>

            {activeTargets.length === 0 ? (
              <p className="text-xs text-mute">No targets in scope. Add a target host to begin scanning.</p>
            ) : (
              <select
                className="input-field"
                value={selectedTargetId}
                onChange={(e) => setSelectedTargetId(e.target.value)}
              >
                {activeTargets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.hostname || t.ip} ({t.ip})
                  </option>
                ))}
              </select>
            )}

            {selectedTarget && (
              <div className="px-3 py-3 text-xs font-mono space-y-1 bg-ink border border-edge">
                <div>IP: <span style={{ color: colors.signal }}>{selectedTarget.ip}</span></div>
                <div>Hostname: <span style={{ color: colors.paper }}>{selectedTarget.hostname || 'N/A'}</span></div>
                <div>OS: <span style={{ color: colors.paper }}>{selectedTarget.os}</span></div>
              </div>
            )}
          </div>

          {/* Tool Plugin Selector */}
          <div className="panel p-5 space-y-5">
            <h2 className="text-sm font-semibold flex items-center gap-2" style={{ color: colors.paper }}>
              <Shield className="w-4 h-4" style={{ color: colors.signal }} />
              2. Select Security Tool
            </h2>

            {tools.length === 0 ? (
              <p className="text-xs text-mute">No tools available in this category.</p>
            ) : (
              <select
                className="input-field"
                value={selectedToolId}
                onChange={(e) => setSelectedToolId(e.target.value)}
              >
                {tools.map((tool) => (
                  <option key={tool.id} value={tool.id}>
                    {tool.name}
                  </option>
                ))}
              </select>
            )}

            {selectedTool && (
              <div className="space-y-5">
                <p className="text-xs text-mute">{selectedTool.description}</p>

                {/* Dynamic Parameter Form Inputs */}
                <div className="space-y-4 pt-4 border-t border-edge">
                  {selectedTool.parameters.map((param) => (
                    <div key={param.name}>
                      <label className="block text-xs font-medium text-mute mb-1">{param.label}</label>
                      {param.type === 'select' ? (
                        <select
                          className="input-field"
                          value={toolParams[param.name] ?? param.defaultValue}
                          onChange={(e) => setToolParams({ ...toolParams, [param.name]: e.target.value })}
                        >
                          {param.options?.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : param.name.toLowerCase().includes('wordlist') ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            className="input-field"
                            placeholder={param.placeholder}
                            value={toolParams[param.name] ?? param.defaultValue}
                            onChange={(e) => setToolParams({ ...toolParams, [param.name]: e.target.value })}
                          />
                          <label className="flex items-center justify-center gap-2 px-3 h-8 text-[11px] font-medium border border-edge text-mute hover:text-paper hover:bg-raised cursor-pointer">
                            <Upload className="w-3.5 h-3.5" style={{ color: colors.signal }} />
                            Upload Wordlist
                            <input
                              type="file"
                              className="hidden"
                              accept=".txt,.lst,.dic,.wordlist,text/plain"
                              onChange={(e) => {
                                handleWordlistUpload(param.name, e.target.files?.[0]);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </div>
                      ) : (
                        <input
                          type={param.type === 'number' ? 'number' : 'text'}
                          className="input-field"
                          placeholder={param.placeholder}
                          value={toolParams[param.name] ?? param.defaultValue}
                          onChange={(e) => setToolParams({ ...toolParams, [param.name]: e.target.value })}
                        />
                      )}
                    </div>
                  ))}
                </div>

                <button
                  onClick={handleRunTool}
                  disabled={isExecuting}
                  className="btn btn-primary w-full"
                >
                  <Play className="w-4 h-4" />
                  {isExecuting ? 'Running Command…' : `Execute ${selectedTool.name}`}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Execution Output Console */}
        <div className="lg:col-span-2">
          <Terminal
            title={selectedTool ? `${selectedTool.name} Real Output` : 'Tool Console'}
            command={
              selectedTool && selectedTarget
                ? `$ ${selectedTool.id} target=${selectedTarget.ip || selectedTarget.hostname}`
                : undefined
            }
            output={displayResult?.rawOutput || 'Select a tool and target host above, then click Execute.'}
            loading={isExecuting}
          />
        </div>
      </div>

      {/* Target Modal */}
      <Modal isOpen={isTargetModalOpen} onClose={() => setIsTargetModalOpen(false)} title="Add Scoped Target Host">
        <form onSubmit={handleAddTarget} className="space-y-4 text-xs">
          <div>
            <label className="block text-paper font-medium mb-1">Target IP Address *</label>
            <input
              type="text"
              required
              className="input-field font-mono"
              placeholder="e.g. 192.168.1.50 or 10.10.0.5"
              value={targetForm.ip}
              onChange={(e) => setTargetForm({ ...targetForm, ip: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-paper font-medium mb-1">Domain / Hostname</label>
            <input
              type="text"
              className="input-field font-mono"
              placeholder="e.g. web-portal.acmeglobal.internal"
              value={targetForm.hostname}
              onChange={(e) => setTargetForm({ ...targetForm, hostname: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-paper font-medium mb-1">Operating System</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Ubuntu 22.04 LTS / Windows Server 2019"
              value={targetForm.os}
              onChange={(e) => setTargetForm({ ...targetForm, os: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-paper font-medium mb-1">Notes / Target Description</label>
            <textarea
              className="input-field"
              placeholder="Function of target host, perimeter location, notes"
              value={targetForm.notes}
              onChange={(e) => setTargetForm({ ...targetForm, notes: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-edge">
            <button type="button" onClick={() => setIsTargetModalOpen(false)} className="btn btn-outline">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Add Target
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ToolWorkbench;
