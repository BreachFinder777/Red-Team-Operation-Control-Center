// ============================================================
// RustScan — fast modern port scanner tool plugin
// Integrates real backend API (native binary or Docker fallback)
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const RustScanTool: RedTeamTool = {
  id: 'rustscan',
  name: 'RustScan',
  category: 'recon',
  description: 'Ultra-fast port scanner written in Rust with optional Nmap integration. Runs via native binary or Docker image.',
  version: '2.1.1',
  author: 'Built-in',
  icon: 'Radar',
  enabled: true,
  parameters: [
    {
      name: 'ports',
      label: 'Port Range',
      type: 'text',
      required: false,
      defaultValue: 'default',
      placeholder: 'e.g. 1-1000 or default',
    },
    {
      name: 'ulimit',
      label: 'Scan Speed (ulimit)',
      type: 'select',
      required: false,
      defaultValue: '5000',
      options: [
        { label: 'Fast (5000)', value: '5000' },
        { label: 'Balanced (8000)', value: '8000' },
        { label: 'Aggressive (10000)', value: '10000' },
      ],
    },
    {
      name: 'extraArgs',
      label: 'Extra RustScan Flags',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: '--ulimit 5000 -b 1500',
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();
    const targetAddr = target.ip || target.hostname || '127.0.0.1';

    try {
      const data = await executeBackendTool('rustscan', {
        target: targetAddr,
        ports: params.ports || 'default',
        extraArgs: params.extraArgs,
      });

      return {
        id: uuidv4(),
        toolId: 'rustscan',
        toolName: 'RustScan',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `RustScan completed on ${targetAddr}. Found ${data.portCount || 0} open ports.`,
        rawOutput: data.rawOutput || 'No output received.',
        status: 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings: (data.ports || [])
          .filter((p: any) => p.status === 'open')
          .map((p: any) => ({
            title: `Open Port ${p.port}/tcp`,
            severity: 'info' as const,
            description: `RustScan discovered port ${p.port}/tcp open on ${data.target || targetAddr}.`,
          })),
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'rustscan',
        toolName: 'RustScan',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `Error executing RustScan: ${err.message}`,
        rawOutput: `Execution error: ${err.message}\n\nPlease ensure the backend API server (node server/index.js) is running and RustScan is installed (binary) or the rustscan/rustscan Docker image is present.`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(RustScanTool);
export default RustScanTool;
