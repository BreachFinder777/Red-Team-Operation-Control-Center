// ============================================================
// Fierce — DNS reconnaissance & zone walking
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const FierceTool: RedTeamTool = {
  id: 'fierce',
  name: 'Fierce',
  category: 'recon',
  description: 'DNS reconnaissance and zone walking tool to locate non-contiguous IP space and hostnames.',
  version: '2.x',
  author: 'Built-in',
  icon: 'Flame',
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
      name: 'dnsServer',
      label: 'DNS Server',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: 'e.g. 8.8.8.8',
    },
    {
      name: 'extraArgs',
      label: 'Extra Flags',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: '--wide',
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();
    const domain = (params.domain as string) || target.hostname || 'example.com';

    try {
      const data = await executeBackendTool('fierce', {
        domain,
        dnsServer: params.dnsServer,
        extraArgs: params.extraArgs,
      });

      return {
        id: uuidv4(),
        toolId: 'fierce',
        toolName: 'Fierce',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `Fierce discovered ${data.recordCount || 0} DNS records for ${domain}.`,
        rawOutput: data.rawOutput || 'No output received.',
        status: data.status === 'error' ? 'error' : 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'fierce',
        toolName: 'Fierce',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `Fierce execution failed: ${err.message}`,
        rawOutput: `Execution error: ${err.message}\n\nPlease ensure fierce is installed on the backend host.`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(FierceTool);
export default FierceTool;
