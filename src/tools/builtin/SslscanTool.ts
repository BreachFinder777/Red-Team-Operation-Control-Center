// ============================================================
// sslscan — SSL/TLS protocol scanner
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const SslscanTool: RedTeamTool = {
  id: 'sslscan',
  name: 'SSLScan',
  category: 'vuln-scan',
  description: 'Fast SSL/TLS protocol and cipher scanner. Identifies weak protocols and ciphers.',
  version: '2.x',
  author: 'Built-in',
  icon: 'ShieldCheck',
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
      placeholder: '--ssl2 --ssl3',
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();
    const targetHost = (params.target as string) || target.hostname || target.ip;

    try {
      const data = await executeBackendTool('sslscan', {
        target: targetHost,
        port: params.port,
        extraArgs: params.extraArgs,
      });

      const weakCiphers = (data.ciphers || []).filter((c: any) => c.protocol && /SSLv2|SSLv3|TLSv1\b/i.test(c.protocol));

      return {
        id: uuidv4(),
        toolId: 'sslscan',
        toolName: 'SSLScan',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `SSLScan examined ${data.cipherCount || 0} ciphers on ${data.target || targetHost}.`,
        rawOutput: data.rawOutput || 'No output received.',
        status: data.status === 'error' ? 'error' : 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings: weakCiphers.map((c: any) => ({
          title: `Weak cipher ${c.name} (${c.protocol})`,
          severity: 'medium' as const,
          description: `SSLScan found weak cipher ${c.name} using ${c.protocol} on ${data.target || targetHost}.`,
        })),
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'sslscan',
        toolName: 'SSLScan',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `SSLScan execution failed: ${err.message}`,
        rawOutput: `Execution error: ${err.message}\n\nPlease ensure sslscan is installed on the backend host.`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(SslscanTool);
export default SslscanTool;
