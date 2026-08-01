// ============================================================
// OpenVAS — vulnerability management (Greenbone GVM)
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const OpenvasTool: RedTeamTool = {
  id: 'openvas',
  name: 'OpenVAS',
  category: 'vuln-scan',
  description: 'Full vulnerability management platform (Greenbone). Verifies GVM daemon connectivity.',
  version: 'GVM 22.x',
  author: 'Built-in',
  icon: 'Bug',
  enabled: true,
  parameters: [
    {
      name: 'target',
      label: 'Target Host',
      type: 'text',
      required: true,
      defaultValue: '',
      placeholder: '10.0.0.5 or example.com',
    },
    {
      name: 'username',
      label: 'GVM Username',
      type: 'text',
      required: false,
      defaultValue: 'admin',
      placeholder: 'admin',
    },
    {
      name: 'password',
      label: 'GVM Password',
      type: 'text',
      required: false,
      defaultValue: 'admin',
      placeholder: 'admin',
    },
    {
      name: 'port',
      label: 'GVM Port',
      type: 'number',
      required: false,
      defaultValue: '',
      placeholder: 'e.g. 9392',
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();
    const targetHost = (params.target as string) || target.ip || target.hostname;

    try {
      const data = await executeBackendTool('openvas', {
        target: targetHost,
        username: params.username,
        password: params.password,
        port: params.port,
      });

      return {
        id: uuidv4(),
        toolId: 'openvas',
        toolName: 'OpenVAS',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: data.notice || `GVM daemon connected (version ${data.version || 'unknown'}).`,
        rawOutput: data.rawOutput || 'No output received.',
        status: data.status === 'error' ? 'error' : 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'openvas',
        toolName: 'OpenVAS',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `OpenVAS execution failed: ${err.message}`,
        rawOutput: `Execution error: ${err.message}\n\nOpenVAS requires the GVM daemon (gvmd) running on the backend host.`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(OpenvasTool);
export default OpenvasTool;
