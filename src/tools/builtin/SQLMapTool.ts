// ============================================================
// SQLMap Tool Plugin
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const SQLMapTool: RedTeamTool = {
  id: 'sqlmap',
  name: 'SQLMap',
  category: 'exploit',
  description: 'Automatic SQL injection and database takeover tool.',
  version: '1.7',
  author: 'Built-in',
  icon: 'Database',
  enabled: true,
  parameters: [
    {
      name: 'targetUrl',
      label: 'Target URL with Params',
      type: 'text',
      required: true,
      defaultValue: '',
      placeholder: 'http://target.com/page.php?id=1',
    },
    {
      name: 'level',
      label: 'Level (1-5)',
      type: 'number',
      required: false,
      defaultValue: 1,
    },
    {
      name: 'risk',
      label: 'Risk (1-3)',
      type: 'number',
      required: false,
      defaultValue: 1,
    },
    {
      name: 'extraArgs',
      label: 'Extra SQLMap Flags',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: '--dbs --batch',
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();
    const url = (params.targetUrl as string) || (target.hostname ? `http://${target.hostname}` : 'http://127.0.0.1');

    try {
      const data = await executeBackendTool('sqlmap', {
        target: url,
        level: params.level,
        risk: params.risk,
        extraArgs: params.extraArgs,
      });

      return {
        id: uuidv4(),
        toolId: 'sqlmap',
        toolName: 'SQLMap',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: data.injectable
          ? `[VULNERABLE] SQL injection vulnerability confirmed on ${url}!`
          : `SQLMap scan completed for ${url}. No clear injection points identified with current parameters.`,
        rawOutput: data.rawOutput || 'No output received.',
        status: 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings: data.injectable
          ? [
              {
                title: `SQL Injection Vulnerability on ${url}`,
                severity: 'critical' as const,
                description: `SQLMap successfully identified SQL injection vulnerability on target parameter(s): ${(data.vulnerabilities || []).join('; ')}`,
              },
            ]
          : [],
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'sqlmap',
        toolName: 'SQLMap',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `SQLMap execution failed: ${err.message}`,
        rawOutput: `Execution error: ${err.message}\n\nPlease ensure python/sqlmap is installed and backend server is running.`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(SQLMapTool);
export default SQLMapTool;
