// ============================================================
// Subfinder Subdomain Enumeration Tool Plugin
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const SubfinderTool: RedTeamTool = {
  id: 'subfinder',
  name: 'Subfinder',
  category: 'recon',
  description: 'Subdomain discovery tool that finds valid subdomains using passive sources or crt.sh.',
  version: '2.6.3',
  author: 'Built-in',
  icon: 'Globe',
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
      name: 'extraArgs',
      label: 'Extra Flags',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: '-all -recursive',
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();
    const domain = (params.domain as string) || target.hostname || 'example.com';

    try {
      const data = await executeBackendTool('subdomain', {
        domain,
        extraArgs: params.extraArgs,
      });

      return {
        id: uuidv4(),
        toolId: 'subfinder',
        toolName: 'Subfinder',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `Subdomain enumeration completed for ${domain}. Found ${data.totalFound || 0} subdomains via ${data.source}.`,
        rawOutput: data.rawOutput || 'No output received.',
        status: 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'subfinder',
        toolName: 'Subfinder',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `Subfinder execution failed: ${err.message}`,
        rawOutput: `Execution error: ${err.message}\n\nPlease check backend connection (node server/index.js).`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(SubfinderTool);
export default SubfinderTool;
