import React, { useState } from 'react';
import { useApp } from '../store/AppContext';
import { Target, RedTeamTool, ToolResult } from '../types/index';
import { ToolRegistry } from '../tools/ToolRegistry.ts';
import '../tools/builtin'; // auto-registers tools
import { Terminal } from '../components/Terminal';
import { Modal } from '../components/Modal';
import { useSessionState } from '../hooks/useSessionState';
import { Radar, Plus, Play, Server, Shield } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

const HTB = '#7dd33b';
const BORDER = '#1f2937';
const PANEL_BG = '#161d29';
const DARK_BG = '#11161f';

export const Reconnaissance: React.FC = () => {
  const { activeEngagement, activeTargets, dispatch } = useApp();
  const tools = ToolRegistry.getEnabledTools();

  const [selectedTargetId, setSelectedTargetId] = useSessionState<string>('recon.selectedTargetId', activeTargets[0]?.id || '');
  const [selectedToolId, setSelectedToolId] = useSessionState<string>('recon.selectedToolId', tools[0]?.id || '');
  const [toolParams, setToolParams] = useSessionState<Record<string, any>>('recon.toolParams', {});
  const [isExecuting, setIsExecuting] = useState(false);
  const [currentResult, setCurrentResult] = useSessionState<ToolResult | null>('recon.currentResult', null);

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
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex items-center justify-between glass-panel p-5">
        <div>
          <h1 className="text-xl font-bold font-mono text-slate-100 flex items-center gap-2">
            <Radar className="w-5 h-5" style={{ color: HTB }} />
            Reconnaissance & Tool Workbench
          </h1>
          <p className="text-xs text-slate-400">
            Execute real security tools (Nmap, Subfinder, SQLMap, Nikto, Hydra, DirBuster) against target hosts.
          </p>
        </div>
        <button onClick={() => setIsTargetModalOpen(true)} className="btn btn-primary">
          <Plus className="w-4 h-4" /> Add Target Host
        </button>
      </div>

      {/* Target Selector & Tool Console Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Target & Tool Configuration */}
        <div className="space-y-6">
          {/* Target Host Selector Card */}
          <div className="glass-panel p-5 space-y-3">
            <h2 className="text-sm font-bold font-mono text-slate-200 flex items-center gap-2">
              <Server className="w-4 h-4" style={{ color: HTB }} />
              1. Select Target Host
            </h2>

            {activeTargets.length === 0 ? (
              <p className="text-xs text-slate-500">No targets in scope. Add a target host to begin scanning.</p>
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
              <div
                className="p-3 rounded-lg text-xs font-mono space-y-1"
                style={{ background: DARK_BG, border: `1px solid ${BORDER}` }}
              >
                <div>IP: <span style={{ color: HTB }}>{selectedTarget.ip}</span></div>
                <div>Hostname: <span className="text-slate-300">{selectedTarget.hostname || 'N/A'}</span></div>
                <div>OS: <span className="text-slate-300">{selectedTarget.os}</span></div>
              </div>
            )}
          </div>

          {/* Tool Plugin Selector Card */}
          <div className="glass-panel p-5 space-y-4">
            <h2 className="text-sm font-bold font-mono text-slate-200 flex items-center gap-2">
              <Shield className="w-4 h-4" style={{ color: '#a78bfa' }} />
              2. Select Security Tool
            </h2>

            <select
              className="input-field"
              value={selectedToolId}
              onChange={(e) => setSelectedToolId(e.target.value)}
            >
              {tools.map((tool) => (
                <option key={tool.id} value={tool.id}>
                  {tool.name} ({tool.category.toUpperCase()})
                </option>
              ))}
            </select>

            {selectedTool && (
              <div className="space-y-4">
                <p className="text-xs text-slate-400">{selectedTool.description}</p>

                {/* Dynamic Parameter Form Inputs */}
                <div
                  className="space-y-3 pt-2"
                  style={{ borderTop: `1px solid ${BORDER}` }}
                >
                  {selectedTool.parameters.map((param) => (
                    <div key={param.name}>
                      <label className="block text-xs font-medium text-slate-300 mb-1">{param.label}</label>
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
                  className="btn btn-primary w-full justify-center py-2.5"
                >
                  <Play className="w-4 h-4" />
                  {isExecuting ? 'Running Command...' : `Execute ${selectedTool.name}`}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Execution Output Console */}
        <div className="lg:col-span-2 space-y-4">
          <Terminal
            title={selectedTool ? `${selectedTool.name} Real Output` : 'Tool Console'}
            command={
              selectedTool && selectedTarget
                ? `$ ${selectedTool.id} target=${selectedTarget.ip || selectedTarget.hostname}`
                : undefined
            }
            output={currentResult?.rawOutput || 'Select a tool and target host above, then click Execute.'}
            loading={isExecuting}
          />
        </div>
      </div>

      {/* Target Modal */}
      <Modal isOpen={isTargetModalOpen} onClose={() => setIsTargetModalOpen(false)} title="Add Scoped Target Host">
        <form onSubmit={handleAddTarget} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-medium mb-1">Target IP Address *</label>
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
            <label className="block text-slate-300 font-medium mb-1">Domain / Hostname</label>
            <input
              type="text"
              className="input-field font-mono"
              placeholder="e.g. web-portal.acmeglobal.internal"
              value={targetForm.hostname}
              onChange={(e) => setTargetForm({ ...targetForm, hostname: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Operating System</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Ubuntu 22.04 LTS / Windows Server 2019"
              value={targetForm.os}
              onChange={(e) => setTargetForm({ ...targetForm, os: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Notes / Target Description</label>
            <textarea
              className="input-field h-20"
              placeholder="Function of target host, perimeter location, notes"
              value={targetForm.notes}
              onChange={(e) => setTargetForm({ ...targetForm, notes: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4" style={{ borderTop: `1px solid ${BORDER}` }}>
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
