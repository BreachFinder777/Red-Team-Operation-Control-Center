// ============================================================
// CrackMapExec — network exploitation & lateral movement
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const CrackmapexecTool: RedTeamTool = {
  id: 'crackmapexec',
  name: 'CrackMapExec',
  category: 'post-exploit',
  description: 'Post-exploitation toolkit for testing SMB, WinRM, MSSQL, LDAP across the network.',
  version: '5.x',
  author: 'Built-in',
  icon: 'Network',
  enabled: true,
  parameters: [
    {
      name: 'protocol',
      label: 'Protocol',
      type: 'select',
      required: false,
      defaultValue: 'smb',
      options: [
        { label: 'SMB', value: 'smb' },
        { label: 'WinRM', value: 'winrm' },
        { label: 'MSSQL', value: 'mssql' },
        { label: 'LDAP', value: 'ldap' },
      ],
    },
    {
      name: 'target',
      label: 'Target IP / CIDR',
      type: 'text',
      required: true,
      defaultValue: '',
      placeholder: '192.168.1.0/24',
    },
    {
      name: 'username',
      label: 'Username',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: 'Administrator',
    },
    {
      name: 'password',
      label: 'Password',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: 'password or \'\' for no auth',
    },
    {
      name: 'hashes',
      label: 'NTLM Hash (-H)',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: 'aad3b435b51404eeaad3b435b51404ee:...',
    },
    {
      name: 'extraArgs',
      label: 'Extra Flags',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: '--shares --sessions',
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();
    const targetHost = (params.target as string) || target.ip;

    try {
      const data = await executeBackendTool('crackmapexec', {
        protocol: params.protocol,
        target: targetHost,
        username: params.username,
        password: params.password,
        hashes: params.hashes,
        extraArgs: params.extraArgs,
      });

      return {
        id: uuidv4(),
        toolId: 'crackmapexec',
        toolName: 'CrackMapExec',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `CrackMapExec checked ${data.hostCount || 0} hosts (${data.adminCount || 0} admin access).`,
        rawOutput: data.rawOutput || 'No output received.',
        status: data.status === 'error' ? 'error' : 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings: (data.hosts || [])
          .filter((h: any) => h.success && /admin/i.test(h.detail))
          .map((h: any) => ({
            title: `Admin access on ${h.host} (${h.hostname})`,
            severity: 'critical' as const,
            description: `CrackMapExec gained ${h.protocol} admin access to ${h.host} (${h.hostname}): ${h.detail}`,
          })),
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'crackmapexec',
        toolName: 'CrackMapExec',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `CrackMapExec execution failed: ${err.message}`,
        rawOutput: `Execution error: ${err.message}\n\nPlease ensure crackmapexec is installed on the backend host.`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(CrackmapexecTool);
export default CrackmapexecTool;
