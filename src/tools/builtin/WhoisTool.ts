// ============================================================
// WHOIS Lookup Tool Plugin
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const WhoisTool: RedTeamTool = {
  id: 'whois',
  name: 'WHOIS Lookup',
  category: 'recon',
  description: 'Queries WHOIS databases to retrieve domain registration details, registrar info, nameservers, and expiry dates.',
  version: '1.0',
  author: 'Built-in',
  icon: 'Search',
  enabled: true,
  parameters: [
    {
      name: 'target',
      label: 'Domain or IP Address',
      type: 'text',
      required: true,
      defaultValue: '',
      placeholder: 'example.com or 8.8.8.8',
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();
    const targetAddr = (params.target as string) || target.hostname || target.ip || 'example.com';

    try {
      const data = await executeBackendTool('whois', { target: targetAddr });

      const interestingKeys = ['Registrar', 'Creation Date', 'Expiry Date', 'Updated Date', 'Name Server', 'Registrant Organization', 'Registrant Country'];
      const summary = interestingKeys
        .filter((k) => data.parsed?.[k])
        .map((k) => `${k}: ${data.parsed[k]}`)
        .join('\n');

      return {
        id: uuidv4(),
        toolId: 'whois',
        toolName: 'WHOIS Lookup',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `WHOIS lookup completed for ${targetAddr}.`,
        rawOutput: data.rawOutput || `Key Fields:\n${summary || 'No structured data parsed.'}`,
        status: 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'whois',
        toolName: 'WHOIS Lookup',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `WHOIS lookup failed: ${err.message}`,
        rawOutput: `Error: ${err.message}\n\nEnsure the backend server is running (node server/index.js) and the whois binary is installed.`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(WhoisTool);
export default WhoisTool;
