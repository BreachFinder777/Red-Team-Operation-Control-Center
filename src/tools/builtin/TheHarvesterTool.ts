// ============================================================
// theHarvester — OSINT email/subdomain/host discovery
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const TheHarvesterTool: RedTeamTool = {
  id: 'theharvester',
  name: 'theHarvester',
  category: 'recon',
  description: 'OSINT tool for gathering emails, subdomains, hosts and employee names from public sources.',
  version: '4.x',
  author: 'Built-in',
  icon: 'Bird',
  enabled: true,
  parameters: [
    {
      name: 'domain',
      label: 'Target Domain',
      type: 'text',
      required: true,
      defaultValue: '',
      placeholder: 'example.com',
    },
    {
      name: 'sources',
      label: 'Sources',
      type: 'text',
      required: false,
      defaultValue: 'all',
      placeholder: 'all, baidu, bing, crtsh, google',
    },
    {
      name: 'limit',
      label: 'Result Limit',
      type: 'number',
      required: false,
      defaultValue: '500',
      placeholder: '500',
    },
    {
      name: 'extraArgs',
      label: 'Extra Flags',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: '-s (start), -t (DNS brute)',
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();
    const domain = (params.domain as string) || target.hostname || 'example.com';

    try {
      const data = await executeBackendTool('theharvester', {
        domain,
        sources: params.sources,
        limit: params.limit,
        extraArgs: params.extraArgs,
      });

      return {
        id: uuidv4(),
        toolId: 'theharvester',
        toolName: 'theHarvester',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `theHarvester found ${data.emailCount || 0} emails and ${data.hostCount || 0} hosts for ${domain}.`,
        rawOutput: data.rawOutput || 'No output received.',
        status: data.status === 'error' ? 'error' : 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'theharvester',
        toolName: 'theHarvester',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `theHarvester execution failed: ${err.message}`,
        rawOutput: `Execution error: ${err.message}\n\nPlease ensure theHarvester is installed on the backend host.`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(TheHarvesterTool);
export default TheHarvesterTool;
