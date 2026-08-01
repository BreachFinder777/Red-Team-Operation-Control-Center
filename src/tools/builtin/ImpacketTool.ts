// ============================================================
// Impacket — Python tools for SMB, WMI, Kerberos
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const ImpacketTool: RedTeamTool = {
  id: 'impacket',
  name: 'Impacket',
  category: 'post-exploit',
  description: 'Python toolkit (psexec, secretsdump, wmiexec, etc.) for SMB, WMI and Kerberos attacks.',
  version: '0.11.x',
  author: 'Built-in',
  icon: 'Terminal',
  enabled: true,
  parameters: [
    {
      name: 'script',
      label: 'Script',
      type: 'select',
      required: true,
      defaultValue: 'psexec.py',
      options: [
        { label: 'psexec.py', value: 'psexec.py' },
        { label: 'secretsdump.py', value: 'secretsdump.py' },
        { label: 'wmiexec.py', value: 'wmiexec.py' },
        { label: 'smbclient.py', value: 'smbclient.py' },
        { label: 'GetNPUsers.py', value: 'GetNPUsers.py' },
        { label: 'GetUserSPNs.py', value: 'GetUserSPNs.py' },
        { label: 'mimikatz.py', value: 'mimikatz.py' },
        { label: 'ntlmrelayx.py', value: 'ntlmrelayx.py' },
      ],
    },
    {
      name: 'args',
      label: 'Script Arguments',
      type: 'textarea',
      required: false,
      defaultValue: '',
      placeholder: 'domain.com/user:pass@10.0.0.5',
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();
    const script = (params.script as string) || 'psexec.py';
    const scriptArgs = String(params.args || '')
      .split(/[ \n]+/)
      .filter(Boolean);

    try {
      const data = await executeBackendTool('impacket', {
        script,
        args: scriptArgs,
      });

      return {
        id: uuidv4(),
        toolId: 'impacket',
        toolName: 'Impacket',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `Impacket ${script} completed.`,
        rawOutput: data.rawOutput || 'No output received.',
        status: data.status === 'error' ? 'error' : 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'impacket',
        toolName: 'Impacket',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `Impacket execution failed: ${err.message}`,
        rawOutput: `Execution error: ${err.message}\n\nPlease ensure impacket-scripts is installed on the backend host.`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(ImpacketTool);
export default ImpacketTool;
