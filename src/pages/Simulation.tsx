import React, { useState, useMemo } from 'react';
import { useApp } from '../store/AppContext';
import { Target, ToolResult, ToolParameter } from '../types/index';
import { ToolRegistry } from '../tools/ToolRegistry.ts';
import { MITRE_TACTICS, MITRE_TECHNIQUES } from '../data/mitreAttack';
import '../tools/builtin';
import { Flame, Play, Plus, Trash2, Pencil, CheckCircle, Loader2, Target as TargetIcon, Crosshair, ListOrdered, X, ChevronUp, ChevronDown, Save, FolderOpen } from 'lucide-react';
import { Terminal } from '../components/Terminal';
import { Modal } from '../components/Modal';
import { useSessionState } from '../hooks/useSessionState';
import { v4 as uuidv4 } from 'uuid';

const HTB = '#7dd33b';
const AMBER = '#f0a65a';
  const RED = '#f47070';
const PURPLE = '#a78bfa';
const BLUE = '#5da7ff';
const BORDER = '#1f2937';
const DARK_BG = '#0a0e14';
const PANEL_BG2 = '#11161f';

interface SimulationStep {
  id: string;
  name: string;
  description: string;
  tactic: string;
  technique: string;
  toolId: string;
  targetId: string;
  toolParams: Record<string, any>;
  status: 'idle' | 'running' | 'success' | 'error';
  result?: ToolResult;
}

interface Playbook {
  id: string;
  name: string;
  steps: SimulationStep[];
}

interface StepForm {
  name: string;
  description: string;
  tactic: string;
  technique: string;
  toolId: string;
  targetId: string;
  toolParams: Record<string, any>;
}

const DEFAULT_STEPS: SimulationStep[] = [];

const STORAGE_KEY = 'redteam_playbooks_v1';

const emptyStepForm = (toolId: string, targetId: string): StepForm => {
  const tool = ToolRegistry.getTool(toolId);
  const params: Record<string, any> = {};
  if (tool) {
    tool.parameters.forEach((p) => { params[p.name] = p.defaultValue; });
  }
  return {
    name: tool?.name || 'Custom Step',
    description: tool?.description || '',
    tactic: 'TA0043',
    technique: 'T1595',
    toolId,
    targetId,
    toolParams: params,
  };
};

export const Simulation: React.FC = () => {
  const { activeEngagement, activeTargets, dispatch } = useApp();
  const tools = ToolRegistry.getEnabledTools();

  const [playbooks, setPlaybooks] = useState<Playbook[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch { /* ignore */ }
    return [];
  });
  const [playbookName, setPlaybookName] = useSessionState<string>('simulation.playbookName', 'Custom Attack Playbook');
  const [steps, setSteps] = useSessionState<SimulationStep[]>('simulation.steps', DEFAULT_STEPS.map(s => ({ ...s, targetId: activeTargets[0]?.id || s.targetId })));
  const [activeStepId, setActiveStepId] = useSessionState<string>('simulation.activeStepId', 's1');
  const [consoleOutput, setConsoleOutput] = useSessionState<string>('simulation.consoleOutput',
    'Build your custom attack playbook below — add steps, pick tools & targets, then execute.'
  );
  const [isExecuting, setIsExecuting] = useState(false);
  const [runningAll, setRunningAll] = useState(false);

  // Step builder modal
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [editingStepId, setEditingStepId] = useState<string | null>(null);
  const [form, setForm] = useState<StepForm>(emptyStepForm(tools[0]?.id || 'nmap', activeTargets[0]?.id || ''));

  const activeStep = steps.find((s) => s.id === activeStepId) || steps[0];
  const selectedTool = ToolRegistry.getTool(activeStep?.toolId || '');
  const formTool = ToolRegistry.getTool(form.toolId);

  const tacticTechniques = useMemo(
    () => MITRE_TECHNIQUES.filter((t) => t.tacticIds.includes(form.tactic)),
    [form.tactic]
  );

  const targetById = (id: string) => activeTargets.find((t) => t.id === id);

  const openAddStep = () => {
    setEditingStepId(null);
    setForm(emptyStepForm(tools[0]?.id || 'nmap', activeTargets[0]?.id || ''));
    setIsBuilderOpen(true);
  };

  const openEditStep = (step: SimulationStep) => {
    setEditingStepId(step.id);
    setForm({
      name: step.name,
      description: step.description,
      tactic: step.tactic,
      technique: step.technique,
      toolId: step.toolId,
      targetId: step.targetId,
      toolParams: { ...step.toolParams },
    });
    setIsBuilderOpen(true);
  };

  const handleToolChange = (toolId: string) => {
    const params: Record<string, any> = {};
    const t = ToolRegistry.getTool(toolId);
    if (t) t.parameters.forEach((p) => { params[p.name] = p.defaultValue; });
    setForm((prev) => ({
      ...prev,
      toolId,
      toolParams: params,
      name: t?.name || 'Custom Step',
      description: t?.description || '',
    }));
  };

  const setParam = (name: string, value: any) => {
    setForm((prev) => ({ ...prev, toolParams: { ...prev.toolParams, [name]: value } }));
  };

  const saveStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    const newStep: SimulationStep = {
      id: editingStepId || uuidv4(),
      name: form.name,
      description: form.description,
      tactic: form.tactic,
      technique: form.technique,
      toolId: form.toolId,
      targetId: form.targetId,
      toolParams: form.toolParams,
      status: 'idle',
    };

    if (editingStepId) {
      setSteps((prev) => prev.map((s) => (s.id === editingStepId ? { ...newStep, status: s.status } : s)));
    } else {
      setSteps((prev) => [...prev, newStep]);
      setActiveStepId(newStep.id);
    }
    setIsBuilderOpen(false);
  };

  const deleteStep = (id: string) => {
    setSteps((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (activeStepId === id) setActiveStepId(next[0]?.id || '');
      return next;
    });
  };

  const moveStep = (id: string, dir: -1 | 1) => {
    setSteps((prev) => {
      const idx = prev.findIndex((s) => s.id === id);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const executeStep = async (step: SimulationStep) => {
    if (!activeEngagement) {
      setConsoleOutput('[ERROR] No active engagement. Create one in Engagements page.');
      return;
    }
    const tool = ToolRegistry.getTool(step.toolId);
    if (!tool) {
      setConsoleOutput(`[ERROR] Tool "${step.toolId}" not found.`);
      return;
    }
    const target = targetById(step.targetId) || activeTargets[0];
    if (!target) {
      setConsoleOutput(`[ERROR] Step "${step.name}" has no target. Add a target or assign one to the step.`);
      return;
    }

    setIsExecuting(true);
    setSteps((prev) => prev.map((s) => (s.id === step.id ? { ...s, status: 'running' } : s)));
    setConsoleOutput(
      `[SIMULATION STARTED] Executing "${step.name}"...\n` +
      `$ ${step.toolId} ${Object.entries(step.toolParams).map(([k, v]) => `--${k} ${v}`).join(' ')} target=${target.ip || target.hostname}\n\n` +
      `Running ${tool.name} against ${target.hostname || target.ip} (MITRE ${step.tactic} / ${step.technique})...`
    );

    try {
      const result = await ToolRegistry.executeTool(step.toolId, step.toolParams, target, activeEngagement.id);
      setSteps((prev) => prev.map((s) => (s.id === step.id ? { ...s, status: 'success', result } : s)));
      dispatch({ type: 'ADD_TOOL_RESULT', payload: result });
      setConsoleOutput(
        `[SIMULATION COMPLETED] "${step.name}" finished.\n` +
        `$ ${step.toolId} ${Object.entries(step.toolParams).map(([k, v]) => `--${k} ${v}`).join(' ')} target=${target.ip || target.hostname}\n\n` +
        `Output:\n${result.rawOutput}\n\n` +
        `[+] Found ${result.findings?.length || 0} findings. Evidence saved to engagement log.`
      );
    } catch (err: any) {
      setSteps((prev) => prev.map((s) => (s.id === step.id ? { ...s, status: 'error' } : s)));
      setConsoleOutput(
        `[SIMULATION FAILED] "${step.name}" errored.\n` +
        `$ ${step.toolId} ${Object.entries(step.toolParams).map(([k, v]) => `--${k} ${v}`).join(' ')} target=${target.ip || target.hostname}\n\n` +
        `Error: ${err.message}\n\n` +
        `Check backend server (node server/index.js) and tool installation.`
      );
    } finally {
      setIsExecuting(false);
    }
  };

  const runAll = async () => {
    setRunningAll(true);
    setConsoleOutput('[PLAYBOOK STARTED] Executing all steps in sequence...\n');
    for (const step of steps) {
      if (!activeEngagement) break;
      const target = targetById(step.targetId) || activeTargets[0];
      if (!target) {
        setConsoleOutput((prev) => prev + `\n[SKIPPED] "${step.name}" — no target assigned.\n`);
        continue;
      }
      const tool = ToolRegistry.getTool(step.toolId);
      if (!tool) {
        setConsoleOutput((prev) => prev + `\n[SKIPPED] "${step.name}" — tool not found.\n`);
        continue;
      }
      setSteps((prev) => prev.map((s) => (s.id === step.id ? { ...s, status: 'running' } : s)));
      setConsoleOutput((prev) => prev + `\n[RUN] ${step.toolId} ${Object.entries(step.toolParams).map(([k, v]) => `--${k} ${v}`).join(' ')} target=${target.ip || target.hostname}\n`);
      try {
        const result = await ToolRegistry.executeTool(step.toolId, step.toolParams, target, activeEngagement.id);
        setSteps((prev) => prev.map((s) => (s.id === step.id ? { ...s, status: 'success', result } : s)));
        dispatch({ type: 'ADD_TOOL_RESULT', payload: result });
        setConsoleOutput((prev) => prev + `[OK] "${step.name}" — ${result.findings?.length || 0} findings.\n`);
      } catch (err: any) {
        setSteps((prev) => prev.map((s) => (s.id === step.id ? { ...s, status: 'error' } : s)));
        setConsoleOutput((prev) => prev + `[FAIL] "${step.name}" — ${err.message}\n`);
      }
    }
    setConsoleOutput((prev) => prev + `\n[PLAYBOOK COMPLETED] All steps executed.\n`);
    setRunningAll(false);
  };

  const savePlaybook = () => {
    if (!playbookName.trim()) return;
    const pb: Playbook = {
      id: uuidv4(),
      name: playbookName,
      steps: steps.map(({ result, status, ...rest }) => ({ ...rest, status: 'idle' as const })),
    };
    const existing = playbooks.filter((p) => p.id !== pb.id);
    const next = [pb, ...existing];
    setPlaybooks(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setConsoleOutput(`[SAVED] Playbook "${playbookName}" saved with ${steps.length} steps.`);
  };

  const loadPlaybook = (pb: Playbook) => {
    setPlaybookName(pb.name);
    setSteps(pb.steps.map((s) => ({ ...s, status: 'idle' as const })));
    setActiveStepId(pb.steps[0]?.id || '');
    setConsoleOutput(`[LOADED] Playbook "${pb.name}" loaded (${pb.steps.length} steps).`);
  };

  const deletePlaybook = (id: string) => {
    const next = playbooks.filter((p) => p.id !== id);
    setPlaybooks(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const resetSteps = () => {
    setSteps(DEFAULT_STEPS.map((s) => ({ ...s, status: 'idle' as const, targetId: activeTargets[0]?.id || '' })));
    setPlaybookName('Custom Attack Playbook');
    setActiveStepId('s1');
    setConsoleOutput('Playbook reset to defaults.');
  };

  const renderParamInput = (param: ToolParameter) => {
    if (param.type === 'select') {
      return (
        <select
          className="input-field"
          value={form.toolParams[param.name] ?? param.defaultValue}
          onChange={(e) => setParam(param.name, e.target.value)}
        >
          {param.options?.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      );
    }
    if (param.type === 'boolean') {
      return (
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={!!form.toolParams[param.name]}
            onChange={(e) => setParam(param.name, e.target.checked)}
            className="w-4 h-4 accent-lime-400"
          />
          <span className="text-slate-300 text-xs">{form.toolParams[param.name] ? 'Enabled' : 'Disabled'}</span>
        </div>
      );
    }
    if (param.type === 'textarea') {
      return (
        <textarea
          className="input-field"
          placeholder={param.placeholder}
          value={form.toolParams[param.name] ?? param.defaultValue}
          onChange={(e) => setParam(param.name, e.target.value)}
        />
      );
    }
    return (
      <input
        type={param.type === 'number' ? 'number' : 'text'}
        className="input-field"
        placeholder={param.placeholder}
        value={form.toolParams[param.name] ?? param.defaultValue}
        onChange={(e) => setParam(param.name, param.type === 'number' ? parseFloat(e.target.value) : e.target.value)}
      />
    );
  };

  const tacticName = MITRE_TACTICS.find((t) => t.id === form.tactic)?.name || form.tactic;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 glass-panel p-5">
        <div>
          <h1 className="text-xl font-bold font-mono text-slate-100 flex items-center gap-2">
            <Flame className="w-5 h-5" style={{ color: AMBER }} />
            Custom Attack Simulator & Playbook Builder
          </h1>
          <p className="text-xs text-slate-400">
            Design your own attack playbook — any tool, any target, any MITRE stage. Not fixed, fully custom.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={openAddStep} className="btn btn-primary">
            <Plus className="w-4 h-4" /> Add Step
          </button>
          <button onClick={savePlaybook} className="btn btn-outline">
            <Save className="w-4 h-4" /> Save Playbook
          </button>
          <button onClick={resetSteps} className="btn btn-outline">
            <X className="w-4 h-4" /> Reset
          </button>
          <button onClick={runAll} disabled={isExecuting || runningAll || steps.length === 0} className="btn btn-primary">
            {runningAll ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            {runningAll ? 'Running...' : 'Run All Steps'}
          </button>
        </div>
      </div>

      {/* Saved Playbooks */}
      {playbooks.length > 0 && (
        <div className="glass-panel p-4">
          <span className="text-xs font-mono text-slate-400 font-bold flex items-center gap-1.5 mb-2">
            <FolderOpen className="w-3.5 h-3.5" style={{ color: PURPLE }} /> SAVED PLAYBOOKS
          </span>
          <div className="flex flex-wrap gap-2">
            {playbooks.map((pb) => (
              <div key={pb.id} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-mono" style={{ background: PANEL_BG2, border: `1px solid ${BORDER}` }}>
                <button onClick={() => loadPlaybook(pb)} className="text-slate-200 hover:text-lime-400">
                  {pb.name} <span className="text-slate-500">({pb.steps.length} steps)</span>
                </button>
                <button onClick={() => deletePlaybook(pb.id)} className="text-slate-500 hover:text-red-400">
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Playbook Name */}
      <div className="glass-panel p-4 flex items-center gap-3">
        <span className="text-xs font-mono text-slate-400 font-bold flex items-center gap-1.5">
          <ListOrdered className="w-3.5 h-3.5" style={{ color: HTB }} /> PLAYBOOK NAME:
        </span>
        <input
          type="text"
          className="input-field flex-1 max-w-sm"
          value={playbookName}
          onChange={(e) => setPlaybookName(e.target.value)}
        />
        <span className="text-xs font-mono text-slate-500 ml-auto">{steps.length} steps</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Step list */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold font-mono px-1" style={{ color: '#8b98a9' }}>
            PLAYBOOK STEPS
          </h3>
          {steps.map((step, idx) => {
            const isActive = step.id === activeStepId;
            const statusColor = step.status === 'success' ? HTB : step.status === 'error' ? RED : step.status === 'running' ? AMBER : '#64748b';
            const tool = ToolRegistry.getTool(step.toolId);
            const target = targetById(step.targetId);
            return (
              <div
                key={step.id}
                onClick={() => setActiveStepId(step.id)}
                className="p-4 rounded-xl cursor-pointer transition-all"
                style={{
                  background: isActive ? PANEL_BG2 : '#161d29',
                  border: isActive ? `1px solid rgba(125,211,59,0.4)` : `1px solid ${BORDER}`,
                }}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-mono font-bold" style={{ color: HTB }}>
                    STEP {idx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="flex items-center gap-1 text-[10px] font-mono" style={{ color: statusColor }}>
                      {step.status === 'running' && <Loader2 className="w-3 h-3 animate-spin" />}
                      {step.status === 'success' && <CheckCircle className="w-3 h-3" />}
                      {step.status.toUpperCase()}
                    </span>
                  </div>
                </div>
                <h4 className="font-semibold text-slate-200 text-sm mb-0.5">{step.name}</h4>
                <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] font-mono text-slate-500">
                  <span style={{ color: tool?.category === 'vuln-scan' ? BLUE : HTB }}>{tool?.name || step.toolId}</span>
                  <span>{step.tactic}</span>
                  <span style={{ color: PURPLE }}>{step.technique}</span>
                  <span>→ {target ? (target.hostname || target.ip) : 'NO TARGET'}</span>
                </div>
                <div className="flex items-center gap-1 mt-2 pt-2" style={{ borderTop: `1px solid ${BORDER}` }}>
                  <button onClick={(e) => { e.stopPropagation(); moveStep(step.id, -1); }} className="p-1 text-slate-500 hover:text-slate-200" title="Move up">
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); moveStep(step.id, 1); }} className="p-1 text-slate-500 hover:text-slate-200" title="Move down">
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); openEditStep(step); }} className="p-1 text-slate-500 hover:text-lime-400" title="Edit step">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); deleteStep(step.id); }} className="p-1 text-slate-500 hover:text-red-400" title="Delete step">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
          {steps.length === 0 && (
            <div className="glass-panel p-6 text-center text-slate-500 text-sm">
              <p>No steps in playbook. Click "Add Step" to build a custom attack sequence.</p>
            </div>
          )}
        </div>

        {/* Step details + console */}
        <div className="lg:col-span-2 space-y-4">
          <div className="glass-panel p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-100 text-lg font-mono">{activeStep?.name}</h3>
                {activeStep?.description && <p className="text-xs text-slate-400 mt-0.5">{activeStep.description}</p>}
                <p className="text-[11px] font-mono mt-1" style={{ color: PURPLE }}>
                  MITRE: {tacticName} ({activeStep?.tactic}) / {activeStep?.technique}
                </p>
              </div>
              <button
                onClick={() => executeStep(activeStep)}
                disabled={isExecuting || !activeEngagement || !activeStep}
                className="btn btn-primary"
              >
                {isExecuting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                {isExecuting ? 'Running...' : activeStep ? 'Execute Step' : 'Add a Step'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
              <div className="p-3 rounded-lg" style={{ background: DARK_BG, border: `1px solid ${BORDER}` }}>
                <span className="text-slate-500 block mb-1 flex items-center gap-1">
                  <TargetIcon className="w-3 h-3" style={{ color: HTB }} /> TARGET
                </span>
                {(() => {
                  const target = targetById(activeStep?.targetId) || activeTargets[0];
                  return target
                    ? <span className="font-bold" style={{ color: HTB }}>{target.hostname || target.ip} ({target.ip})</span>
                    : <span className="text-red-400">No target</span>;
                })()}
              </div>
              <div className="p-3 rounded-lg" style={{ background: DARK_BG, border: `1px solid ${BORDER}` }}>
                <span className="text-slate-500 block mb-1">TOOL</span>
                <span className="font-bold" style={{ color: HTB }}>{selectedTool?.name || activeStep?.toolId}</span>
              </div>
              <div className="p-3 rounded-lg" style={{ background: DARK_BG, border: `1px solid ${BORDER}` }}>
                <span className="text-slate-500 block mb-1">PARAMS</span>
                <div className="text-[10px] text-slate-400">
                  {activeStep && Object.entries(activeStep.toolParams).map(([k, v]) => `${k}=${v}`).join(' ') || '—'}
                </div>
              </div>
            </div>
          </div>

          <Terminal
            title="Adversary Simulation Console"
            command={activeStep ? `${activeStep.toolId} target=${targetById(activeStep.targetId)?.ip || ''}` : undefined}
            output={consoleOutput}
            loading={isExecuting || runningAll}
          />
        </div>
      </div>

      {/* Step Builder Modal */}
      <Modal isOpen={isBuilderOpen} onClose={() => setIsBuilderOpen(false)} title={editingStepId ? 'Edit Attack Step' : 'Add Custom Attack Step'} size="lg">
        <form onSubmit={saveStep} className="space-y-4 text-xs max-h-[70vh] overflow-y-auto pr-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Step Name *</label>
              <input type="text" required className="input-field" placeholder="e.g. Brute-force SSH on DMZ host" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">Tool *</label>
              <select className="input-field" value={form.toolId} onChange={(e) => handleToolChange(e.target.value)}>
                {tools.map((t) => (
                  <option key={t.id} value={t.id}>{t.name} ({t.category.toUpperCase()})</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Description</label>
            <input type="text" className="input-field" placeholder="What does this step accomplish?" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Target *</label>
              <select className="input-field" value={form.targetId} onChange={(e) => setForm({ ...form, targetId: e.target.value })}>
                <option value="">— Select target —</option>
                {activeTargets.map((t) => (
                  <option key={t.id} value={t.id}>{t.hostname || t.ip} ({t.ip})</option>
                ))}
              </select>
              {activeTargets.length === 0 && (
                <p className="text-[10px] text-red-400 mt-1">Add targets in Reconnaissance first.</p>
              )}
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">MITRE Tactic</label>
              <select className="input-field" value={form.tactic} onChange={(e) => { setForm({ ...form, tactic: e.target.value, technique: MITRE_TECHNIQUES.find((t) => t.tacticIds.includes(e.target.value))?.id || 'T1595' }); }}>
                {MITRE_TACTICS.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.id})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">MITRE Technique</label>
              <select className="input-field" value={form.technique} onChange={(e) => setForm({ ...form, technique: e.target.value })}>
                {tacticTechniques.map((t) => <option key={t.id} value={t.id}>{t.id} — {t.name}</option>)}
              </select>
            </div>
          </div>

          {/* Dynamic tool params */}
          <div className="p-3 rounded-lg" style={{ background: PANEL_BG2, border: `1px solid ${BORDER}` }}>
            <div className="flex items-center gap-1.5 mb-3">
              <Crosshair className="w-3.5 h-3.5" style={{ color: HTB }} />
              <span className="font-bold text-slate-300">TOOL PARAMETERS — {formTool?.name}</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {formTool ? (
                formTool.parameters.map((param) => (
                  <div key={param.name}>
                    <label className="block text-slate-400 font-medium mb-1">{param.label}{param.required ? ' *' : ''}</label>
                    {renderParamInput(param)}
                  </div>
                ))
              ) : (
                <p className="text-slate-500">Tool not found.</p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4" style={{ borderTop: `1px solid ${BORDER}` }}>
            <button type="button" onClick={() => setIsBuilderOpen(false)} className="btn btn-outline">Cancel</button>
            <button type="submit" className="btn btn-primary">
              <CheckCircle className="w-4 h-4" /> {editingStepId ? 'Update Step' : 'Add Step'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};