import React, { useState } from 'react';
import { ToolRegistry } from '../tools/ToolRegistry.ts';
import '../tools/builtin'; // registers tools
import { RedTeamTool, ToolCategory } from '../types/index';
import { Wrench, Plus, CheckCircle, AlertCircle, ToggleLeft, ToggleRight } from 'lucide-react';
import { Modal } from '../components/Modal';
import { v4 as uuidv4 } from 'uuid';
import { colors, sev } from '../theme';

const CATEGORY_COLORS: Record<ToolCategory, string> = {
  'recon': colors.signal,
  'vuln-scan': sev.medium,
  'exploit': sev.critical,
  'post-exploit': sev.critical,
  'social-eng': colors.mute,
  'brute-force': sev.high,
  'web': sev.info,
  'custom': colors.mute,
};

export const ToolManager: React.FC = () => {
  const [tools, setTools] = useState<RedTeamTool[]>(ToolRegistry.getAllTools());
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [form, setForm] = useState({
    name: '',
    category: 'recon' as ToolCategory,
    description: '',
    version: '1.0.0',
    paramName: 'target',
    paramLabel: 'Target URL / Address',
  });

  const toggleTool = (toolId: string) => {
    const tool = ToolRegistry.getTool(toolId);
    if (tool) {
      ToolRegistry.setToolEnabled(toolId, !tool.enabled);
      setTools([...ToolRegistry.getAllTools()]);
    }
  };

  const handleCreateCustomTool = (e: React.FormEvent) => {
    e.preventDefault();

    const customTool: RedTeamTool = {
      id: form.name.toLowerCase().replace(/\s+/g, '-'),
      name: form.name,
      category: form.category,
      description: form.description,
      version: form.version,
      author: 'User Custom Plugin',
      icon: 'Wrench',
      enabled: true,
      parameters: [
        {
          name: form.paramName,
          label: form.paramLabel,
          type: 'text',
          required: true,
          defaultValue: '',
        },
      ],
      execute: async (params, target, engagementId) => {
        return {
          id: uuidv4(),
          toolId: form.name.toLowerCase().replace(/\s+/g, '-'),
          toolName: form.name,
          engagementId,
          targetId: target.id,
          parameters: params,
          output: `Custom tool "${form.name}" executed successfully against ${target.ip || target.hostname}.`,
          rawOutput: `$ ${form.name} ${JSON.stringify(params)}\n\nExecution finished. Process returned exit code 0.`,
          status: 'success',
          startTime: new Date().toISOString(),
          endTime: new Date().toISOString(),
          findings: [],
        };
      },
    };

    ToolRegistry.register(customTool);
    setTools([...ToolRegistry.getAllTools()]);
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-8">
      {/* Structural page header — not a card */}
      <div className="flex items-end justify-between gap-4 pb-6 border-b border-edge">
        <div>
          <h1 className="text-2xl font-semibold flex items-center gap-2" style={{ color: colors.paper }}>
            <Wrench className="w-5 h-5" style={{ color: colors.signal }} />
            Modular Tool & Plugin Registry Manager
          </h1>
          <p className="text-sm text-mute mt-1">
            Register new security tools, enable/disable modules, and configure custom tool integrations.
          </p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="btn btn-primary">
          <Plus className="w-4 h-4" /> Add Custom Tool Plugin
        </button>
      </div>

      {/* Tools Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {tools.map((tool) => {
          const catColor = CATEGORY_COLORS[tool.category] || colors.mute;
          return (
            <div
              key={tool.id}
              className="border bg-panel p-5 space-y-4 transition-opacity duration-100"
              style={{
                borderColor: tool.enabled ? colors.edge : colors.edge,
                opacity: tool.enabled ? 1 : 0.55,
                background: tool.enabled ? undefined : colors.ink,
              }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <span
                    className="badge text-[9px]"
                    style={{
                      color: catColor,
                      borderColor: catColor,
                      background: `${catColor}14`,
                    }}
                  >
                    {tool.category}
                  </span>
                  <h3 className="font-semibold text-base mt-2" style={{ color: colors.paper }}>{tool.name}</h3>
                  <span className="text-xs font-mono text-faint">
                    v{tool.version} • {tool.author}
                  </span>
                </div>

                <button
                  onClick={() => toggleTool(tool.id)}
                  className="transition-colors duration-100"
                  title={tool.enabled ? 'Disable Tool' : 'Enable Tool'}
                >
                  {tool.enabled ? (
                    <ToggleRight className="w-7 h-7" style={{ color: colors.signal }} />
                  ) : (
                    <ToggleLeft className="w-7 h-7 text-faint" />
                  )}
                </button>
              </div>

              <p className="text-xs text-mute leading-relaxed line-clamp-2">{tool.description}</p>

              <div
                className="pt-3 flex items-center justify-between text-xs font-mono border-t border-edge"
              >
                <span className="text-faint">Params: {tool.parameters.length}</span>
                <span
                  className="flex items-center gap-1"
                  style={{ color: tool.enabled ? colors.signal : colors.faint }}
                >
                  {tool.enabled ? (
                    <CheckCircle className="w-3.5 h-3.5" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5" />
                  )}
                  {tool.enabled ? 'ACTIVE' : 'DISABLED'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal: Register Custom Tool */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Register Custom Security Tool Plugin">
        <form onSubmit={handleCreateCustomTool} className="space-y-4 text-xs">
          <div>
            <label className="block text-paper font-medium mb-1">Tool Name *</label>
            <input
              type="text"
              required
              className="input-field"
              placeholder="e.g. Masscan / RustScan / Custom Script"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-paper font-medium mb-1">Category</label>
              <select
                className="input-field"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as ToolCategory })}
              >
                <option value="recon">Reconnaissance</option>
                <option value="vuln-scan">Vulnerability Scan</option>
                <option value="exploit">Exploitation</option>
                <option value="post-exploit">Post-Exploitation</option>
                <option value="brute-force">Brute Force</option>
                <option value="web">Web Application</option>
                <option value="custom">Custom Tool</option>
              </select>
            </div>

            <div>
              <label className="block text-paper font-medium mb-1">Tool Version</label>
              <input
                type="text"
                className="input-field"
                value={form.version}
                onChange={(e) => setForm({ ...form, version: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block text-paper font-medium mb-1">Description *</label>
            <textarea
              required
              className="input-field h-20"
              placeholder="What this security tool executes and tests"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div
            className="px-3 py-3 space-y-3 bg-panel border border-edge"
          >
            <span className="section-label block">Primary Parameter Configuration</span>
            <div>
              <label className="block text-mute mb-1">Parameter Key Name</label>
              <input
                type="text"
                className="input-field font-mono"
                value={form.paramName}
                onChange={(e) => setForm({ ...form, paramName: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-mute mb-1">Parameter Display Label</label>
              <input
                type="text"
                className="input-field"
                value={form.paramLabel}
                onChange={(e) => setForm({ ...form, paramLabel: e.target.value })}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-edge">
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-outline">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Register Plugin
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ToolManager;
