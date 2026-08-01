// ============================================================
// Masscan — ultra-fast port scanner
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const MasscanTool: RedTeamTool = {
  id: 'masscan',
  name: 'Masscan',
  category: 'recon',
  description: 'Ultra-fast port scanner capable of scanning the entire internet in under 6 minutes.',
  version: '1.3.x',
  author: 'Built-in',
  icon: 'Radar',
  enabled: true,
  parameters: [
    {
      name: 'target',
      label: 'Target IP or CIDR',
      type: 'text',
      required: true,
      defaultValue: '',
      placeholder: '192.168.1.0/24',
    },
    {
      name: 'ports',
      label: 'Ports',
      type: 'text',
      required: false,
      defaultValue: 'default',
      placeholder: '1-1000 or 80,443,8080 (default = common ports)',
    },
    {
      name: 'rate',
      label: 'Rate (pps)',
      type: 'number',
      required: false,
      defaultValue: '1000',
      placeholder: '1000',
    },
    {
      name: 'extraArgs',
      label: 'Extra Flags',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: '--excludefile /etc/masscan/exclude.conf',
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();
    const targetHost = (params.target as string) || target.ip;

    try {
      const data = await executeBackendTool('masscan', {
        target: targetHost,
        ports: params.ports,
        rate: params.rate,
        extraArgs: params.extraArgs,
      });

      return {
        id: uuidv4(),
        toolId: 'masscan',
        toolName: 'Masscan',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `Masscan found ${data.portCount || 0} open ports on ${targetHost}.`,
        rawOutput: data.rawOutput || 'No output received.',
        status: data.status === 'error' ? 'error' : 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings: (data.ports || [])
          .filter((p: any) => p.status === 'open')
          .map((p: any) => ({
            title: `Open port ${p.port}/${p.protocol}`,
            severity: 'info' as const,
            description: `Masscan discovered open port ${p.port}/${p.protocol} on ${targetHost}.`,
          })),
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'masscan',
        toolName: 'Masscan',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `Masscan execution failed: ${err.message}`,
        rawOutput: `Execution error: ${err.message}\n\nPlease ensure masscan is installed and run with root privileges on the backend host.`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(MasscanTool);
export default MasscanTool;
