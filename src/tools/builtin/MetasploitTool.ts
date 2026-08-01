// ============================================================
// Metasploit Framework — exploitation framework
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const MetasploitTool: RedTeamTool = {
  id: 'metasploit',
  name: 'Metasploit',
  category: 'exploit',
  description: 'Exploitation framework via msfconsole. Runs auxiliary modules and exploits against a target.',
  version: '6.x',
  author: 'Built-in',
  icon: 'Zap',
  enabled: true,
  parameters: [
    {
      name: 'module',
      label: 'Module Path',
      type: 'text',
      required: true,
      defaultValue: 'auxiliary/scanner/ssh/ssh_login',
      placeholder: 'exploit/multi/http/struts2_content_type_ognl',
    },
    {
      name: 'target',
      label: 'Target Host',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: 'override target IP (defaults to selected target)',
    },
    {
      name: 'port',
      label: 'Port (RPORT)',
      type: 'number',
      required: false,
      defaultValue: '',
      placeholder: 'e.g. 22',
    },
    {
      name: 'runType',
      label: 'Run Type',
      type: 'select',
      required: false,
      defaultValue: 'auxiliary',
      options: [
        { label: 'Auxiliary (run -j)', value: 'auxiliary' },
        { label: 'Exploit', value: 'exploit' },
      ],
    },
    {
      name: 'options',
      label: 'Extra Options (JSON)',
      type: 'textarea',
      required: false,
      defaultValue: '',
      placeholder: '{"USERNAME":"admin","PASSWORD":"password"}',
    },
    {
      name: 'lhost',
      label: 'LHOST',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: 'your listener IP',
    },
    {
      name: 'lport',
      label: 'LPORT',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: '4444',
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();
    const targetHost = (params.target as string) || target.ip || target.hostname;

    let options: Record<string, string> | undefined;
    try {
      options = params.options ? JSON.parse(params.options as string) : undefined;
    } catch {
      options = undefined;
    }

    try {
      const data = await executeBackendTool('metasploit', {
        module: params.module,
        target: targetHost,
        port: params.port,
        options,
        lhost: params.lhost,
        lport: params.lport,
        runType: params.runType === 'exploit' ? 'exploit' : 'auxiliary',
      });

      return {
        id: uuidv4(),
        toolId: 'metasploit',
        toolName: 'Metasploit',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `Metasploit ran ${params.module} against ${targetHost}. Successes: ${data.successCount || 0}, Errors: ${data.errorCount || 0}.`,
        rawOutput: data.rawOutput || 'No output received.',
        status: data.status === 'error' ? 'error' : 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings: (data.output || [])
          .filter((o: any) => o.type === 'success')
          .map((o: any) => ({
            title: o.text,
            severity: 'high' as const,
            description: `Metasploit module ${params.module} reported success on ${targetHost}: ${o.text}`,
          })),
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'metasploit',
        toolName: 'Metasploit',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `Metasploit execution failed: ${err.message}`,
        rawOutput: `Execution error: ${err.message}\n\nPlease ensure metasploit-framework is installed on the backend host.`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(MetasploitTool);
export default MetasploitTool;
