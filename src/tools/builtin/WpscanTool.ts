// ============================================================
// WPScan — WordPress vulnerability scanner
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const WpscanTool: RedTeamTool = {
  id: 'wpscan',
  name: 'WPScan',
  category: 'vuln-scan',
  description: 'WordPress security scanner that detects vulnerable plugins, themes and weak passwords.',
  version: '3.8.x',
  author: 'Built-in',
  icon: 'Globe',
  enabled: true,
  parameters: [
    {
      name: 'target',
      label: 'Target URL',
      type: 'text',
      required: true,
      defaultValue: '',
      placeholder: 'https://target-site.com',
    },
    {
      name: 'apiToken',
      label: 'WPScan API Token',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: 'optional',
    },
    {
      name: 'plugins',
      label: 'Deep Plugin Detection',
      type: 'boolean',
      required: false,
      defaultValue: true,
    },
    {
      name: 'vulnerableOnly',
      label: 'Vulnerable Only',
      type: 'boolean',
      required: false,
      defaultValue: false,
    },
    {
      name: 'extraArgs',
      label: 'Extra Flags',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: '--random-user-agent',
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();
    const targetUrl = (params.target as string) || `https://${target.hostname || target.ip}`;

    try {
      const data = await executeBackendTool('wpscan', {
        target: targetUrl,
        apiToken: params.apiToken,
        plugins: params.plugins,
        vulnerableOnly: params.vulnerableOnly,
        extraArgs: params.extraArgs,
      });

      return {
        id: uuidv4(),
        toolId: 'wpscan',
        toolName: 'WPScan',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `WPScan completed on ${targetUrl}. Found ${data.findingCount || 0} items.`,
        rawOutput: data.rawOutput || 'No output received.',
        status: data.status === 'error' ? 'error' : 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings: (data.findings || [])
          .filter((f: any) => f.severity === 'high')
          .map((f: any) => ({
            title: f.text,
            severity: 'high' as const,
            description: f.context ? `${f.context}: ${f.text}` : f.text,
          })),
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'wpscan',
        toolName: 'WPScan',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `WPScan execution failed: ${err.message}`,
        rawOutput: `Execution error: ${err.message}\n\nPlease ensure the backend API server is running and wpscan is installed (gem install wpscan).`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(WpscanTool);
export default WpscanTool;
