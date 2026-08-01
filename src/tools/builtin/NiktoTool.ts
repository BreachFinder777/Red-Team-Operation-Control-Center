// ============================================================
// Nikto Web Vulnerability Scanner Tool Plugin
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const NiktoTool: RedTeamTool = {
  id: 'nikto',
  name: 'Nikto',
  category: 'vuln-scan',
  description: 'Web server scanner that tests for dangerous files, outdated server versions, and configuration issues.',
  version: '2.5.0',
  author: 'Built-in',
  icon: 'Bug',
  enabled: true,
  parameters: [
    {
      name: 'port',
      label: 'Target Port',
      type: 'number',
      required: false,
      defaultValue: 80,
    },
    {
      name: 'ssl',
      label: 'Use SSL/TLS',
      type: 'boolean',
      required: false,
      defaultValue: false,
    },
    {
      name: 'tuning',
      label: 'Scan Tuning',
      type: 'select',
      required: false,
      defaultValue: 'x',
      options: [
        { label: 'Interesting Files (1)', value: '1' },
        { label: 'Misconfigurations (2)', value: '2' },
        { label: 'Information Disclosure (3)', value: '3' },
        { label: 'Injection (4)', value: '4' },
        { label: 'All Checks (x)', value: 'x' },
      ],
    },
    {
      name: 'extraArgs',
      label: 'Extra Flags',
      type: 'text',
      required: false,
      defaultValue: '',
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();
    const targetAddr = target.hostname || target.ip || '127.0.0.1';

    try {
      const data = await executeBackendTool('nikto', {
        target: targetAddr,
        port: params.port,
        ssl: params.ssl,
        tuning: params.tuning,
        extraArgs: params.extraArgs,
      });

      return {
        id: uuidv4(),
        toolId: 'nikto',
        toolName: 'Nikto',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `Nikto scan completed. Discovered ${data.findingCount || 0} items on ${targetAddr}.`,
        rawOutput: data.rawOutput || 'No output received.',
        status: 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings: (data.findings || []).map((f: any) => ({
          title: f.text,
          severity: f.severity || 'medium',
          description: `Nikto security scanner identified issue on ${targetAddr}: ${f.text}`,
        })),
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'nikto',
        toolName: 'Nikto',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `Nikto execution failed: ${err.message}`,
        rawOutput: `Execution error: ${err.message}\n\nPlease ensure Nikto is installed and backend server (node server/index.js) is active.`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(NiktoTool);
export default NiktoTool;
