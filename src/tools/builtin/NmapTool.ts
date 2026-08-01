// ============================================================
// Nmap Port Scanner Tool Plugin (Integrates real backend API)
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const NmapTool: RedTeamTool = {
  id: 'nmap',
  name: 'Nmap',
  category: 'recon',
  description: 'Network exploration tool and port scanner. Executes real nmap scans against specified target IP/domain.',
  version: '7.93',
  author: 'Built-in',
  icon: 'Radar',
  enabled: true,
  parameters: [
    {
      name: 'scanType',
      label: 'Scan Type',
      type: 'select',
      required: true,
      defaultValue: 'version',
      options: [
        { label: 'Version Detection (-sV)', value: 'version' },
        { label: 'SYN Scan (-sS)', value: 'syn' },
        { label: 'TCP Connect (-sT)', value: 'tcp' },
        { label: 'Aggressive (-A)', value: 'aggressive' },
      ],
    },
    {
      name: 'portRange',
      label: 'Port Range / Ports',
      type: 'text',
      required: false,
      defaultValue: '1-1000',
      placeholder: 'e.g. 80,443 or 1-1000',
    },
    {
      name: 'timing',
      label: 'Timing Template',
      type: 'select',
      required: false,
      defaultValue: '-T3',
      options: [
        { label: 'T2 - Polite', value: '-T2' },
        { label: 'T3 - Normal', value: '-T3' },
        { label: 'T4 - Aggressive', value: '-T4' },
      ],
    },
    {
      name: 'extraArgs',
      label: 'Extra Nmap Flags',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: '--open -Pn',
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();
    const targetAddr = target.ip || target.hostname || '127.0.0.1';

    try {
      const data = await executeBackendTool('portscan', {
        target: targetAddr,
        scanType: params.scanType,
        portRange: params.portRange,
        timing: params.timing,
        extraArgs: params.extraArgs,
      });

      return {
        id: uuidv4(),
        toolId: 'nmap',
        toolName: 'Nmap',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `Nmap scan completed successfully on ${targetAddr}. Found ${data.hosts?.[0]?.ports?.length || 0} open ports.`,
        rawOutput: data.rawOutput || 'No output received.',
        status: 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings: (data.hosts?.[0]?.ports || [])
          .filter((p: any) => p.state === 'open')
          .map((p: any) => ({
            title: `Open Port ${p.port}/${p.protocol} (${p.service})`,
            severity: 'info' as const,
            description: `Service ${p.service} ${p.version} discovered open on port ${p.port}/${p.protocol}.`,
          })),
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'nmap',
        toolName: 'Nmap',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `Error executing Nmap: ${err.message}`,
        rawOutput: `Execution error: ${err.message}\n\nPlease ensure the backend API server (node server/index.js) is running and Nmap is installed on the system.`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(NmapTool);
export default NmapTool;
