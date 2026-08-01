// ============================================================
// DNS Lookup Tool Plugin
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const DnsLookupTool: RedTeamTool = {
  id: 'dnslookup',
  name: 'DNS Lookup',
  category: 'recon',
  description: 'Performs DNS resolution and record enumeration (A, AAAA, MX, NS, TXT, SOA) for target domains using dig or Node.js DNS.',
  version: '1.0',
  author: 'Built-in',
  icon: 'Globe',
  enabled: true,
  parameters: [
    {
      name: 'target',
      label: 'Target Domain',
      type: 'text',
      required: true,
      defaultValue: '',
      placeholder: 'example.com',
    },
    {
      name: 'recordTypes',
      label: 'Record Types (comma separated)',
      type: 'text',
      required: false,
      defaultValue: 'A,AAAA,MX,NS,TXT,SOA',
      placeholder: 'A,MX,TXT',
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();
    const domain = (params.target as string) || target.hostname || 'example.com';

    try {
      const recordTypes = (params.recordTypes as string)
        ?.split(',')
        .map((r) => r.trim().toUpperCase())
        .filter(Boolean);

      const data = await executeBackendTool('dns', { target: domain, recordTypes });

      const recordCount = Object.keys(data.records || {}).length;
      const recordSummary = Object.entries(data.records || {})
        .map(([type, records]: [string, any]) => `${type}: ${records.length} record(s)`)
        .join(', ');

      return {
        id: uuidv4(),
        toolId: 'dnslookup',
        toolName: 'DNS Lookup',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `DNS lookup completed for ${domain}. Found ${recordCount} record types. ${recordSummary}`,
        rawOutput: data.rawOutput || 'No output received.',
        status: 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'dnslookup',
        toolName: 'DNS Lookup',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `DNS lookup failed: ${err.message}`,
        rawOutput: `Error: ${err.message}\n\nEnsure the backend server is running (node server/index.js).`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(DnsLookupTool);
export default DnsLookupTool;
