// ============================================================
// Hydra Brute-force Tool Plugin
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const HydraTool: RedTeamTool = {
  id: 'hydra',
  name: 'Hydra',
  category: 'brute-force',
  description: 'Fast and flexible network login cracker supporting multiple attack protocols.',
  version: '9.4',
  author: 'Built-in',
  icon: 'Key',
  enabled: true,
  parameters: [
    {
      name: 'service',
      label: 'Target Service',
      type: 'select',
      required: true,
      defaultValue: 'ssh',
      options: [
        { label: 'SSH', value: 'ssh' },
        { label: 'FTP', value: 'ftp' },
        { label: 'HTTP-GET', value: 'http-get' },
        { label: 'HTTP-POST-FORM', value: 'http-post-form' },
        { label: 'SMB', value: 'smb' },
        { label: 'RDP', value: 'rdp' },
        { label: 'MySQL', value: 'mysql' },
        { label: 'PostgreSQL', value: 'postgres' },
      ],
    },
    {
      name: 'username',
      label: 'Single Username',
      type: 'text',
      required: false,
      defaultValue: 'admin',
    },
    {
      name: 'password',
      label: 'Single Password',
      type: 'text',
      required: false,
      defaultValue: 'admin123',
    },
    {
      name: 'extraArgs',
      label: 'Extra Hydra Flags',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: '-t 4 -vV',
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();
    const targetAddr = target.ip || target.hostname || '127.0.0.1';

    try {
      const data = await executeBackendTool('hydra', {
        target: targetAddr,
        service: params.service,
        username: params.username,
        password: params.password,
        extraArgs: params.extraArgs,
      });

      return {
        id: uuidv4(),
        toolId: 'hydra',
        toolName: 'Hydra',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: data.credentialsFound > 0
          ? `[SUCCESS] Hydra cracked ${data.credentialsFound} valid credential(s) for ${targetAddr} (${params.service})!`
          : `Hydra scan finished. No credentials discovered with provided input.`,
        rawOutput: data.rawOutput || 'No output received.',
        status: 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings: (data.credentials || []).map((c: any) => ({
          title: `Weak Credentials Identified (${params.service})`,
          severity: 'high' as const,
          description: `Discovered valid login credential for service ${params.service} on ${targetAddr}: Username '${c.username}', Password '${c.password}'.`,
        })),
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'hydra',
        toolName: 'Hydra',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `Hydra execution failed: ${err.message}`,
        rawOutput: `Execution error: ${err.message}\n\nPlease ensure Hydra is installed on the host system.`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(HydraTool);
export default HydraTool;
