// ============================================================
// sslyze — SSL/TLS configuration analyzer
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const SslyzeTool: RedTeamTool = {
  id: 'sslyze',
  name: 'SSLyze',
  category: 'vuln-scan',
  description: 'Comprehensive SSL/TLS configuration scanner. Detects weak protocols, ciphers and certificate issues.',
  version: '5.x',
  author: 'Built-in',
  icon: 'Shield',
  enabled: true,
  parameters: [
    {
      name: 'target',
      label: 'Target Host',
      type: 'text',
      required: true,
      defaultValue: '',
      placeholder: 'target-site.com',
    },
    {
      name: 'port',
      label: 'Port',
      type: 'number',
      required: false,
      defaultValue: '443',
      placeholder: '443',
    },
    {
      name: 'extraArgs',
      label: 'Extra Flags',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: '--compression --certinfo',
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();
    const targetHost = (params.target as string) || target.hostname || target.ip;

    try {
      const data = await executeBackendTool('sslyze', {
        target: targetHost,
        port: params.port,
        extraArgs: params.extraArgs,
      });

      return {
        id: uuidv4(),
        toolId: 'sslyze',
        toolName: 'SSLyze',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `SSLyze found ${data.findingCount || 0} findings on ${data.target || targetHost}.`,
        rawOutput: data.rawOutput || 'No output received.',
        status: data.status === 'error' ? 'error' : 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings: (data.findings || [])
          .filter((f: any) => f.severity === 'high' || f.severity === 'medium')
          .map((f: any) => ({
            title: f.text,
            severity: (f.severity === 'high' ? 'high' : 'medium') as 'high' | 'medium',
            description: `SSLyze on ${data.target || targetHost}: ${f.text}`,
          })),
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'sslyze',
        toolName: 'SSLyze',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `SSLyze execution failed: ${err.message}`,
        rawOutput: `Execution error: ${err.message}\n\nPlease ensure sslyze is installed on the backend host.`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(SslyzeTool);
export default SslyzeTool;
