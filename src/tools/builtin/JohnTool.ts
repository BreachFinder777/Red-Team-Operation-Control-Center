// ============================================================
// John the Ripper — password cracking
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const JohnTool: RedTeamTool = {
  id: 'john',
  name: 'John the Ripper',
  category: 'brute-force',
  description: 'Password cracking tool supporting many hash formats, with wordlist and rules.',
  version: '1.9.x',
  author: 'Built-in',
  icon: 'Lock',
  enabled: true,
  parameters: [
    {
      name: 'hashes',
      label: 'Hashes (one per line)',
      type: 'textarea',
      required: true,
      defaultValue: '',
      placeholder: 'admin:$1$abc$def...\nuser:098f6bcd4621d373cade4e832627b4f6',
    },
    {
      name: 'wordlist',
      label: 'Wordlist Path',
      type: 'text',
      required: false,
      defaultValue: '/usr/share/wordlists/rockyou.txt',
      placeholder: '/usr/share/wordlists/rockyou.txt',
    },
    {
      name: 'format',
      label: 'Hash Format',
      type: 'select',
      required: false,
      defaultValue: 'auto',
      options: [
        { label: 'Auto-detect', value: 'auto' },
        { label: 'MD5', value: 'md5' },
        { label: 'SHA1', value: 'sha1' },
        { label: 'SHA256', value: 'sha256' },
        { label: 'LM', value: 'lm' },
        { label: 'NT', value: 'nt' },
      ],
    },
    {
      name: 'extraArgs',
      label: 'Extra Flags',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: '--rules=All',
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();

    try {
      const data = await executeBackendTool('john', {
        hashes: params.hashes,
        wordlist: params.wordlist,
        format: params.format === 'auto' ? '' : params.format,
        extraArgs: params.extraArgs,
      });

      return {
        id: uuidv4(),
        toolId: 'john',
        toolName: 'John the Ripper',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `John cracked ${data.crackedCount || 0} account(s).`,
        rawOutput: data.rawOutput || 'No output received.',
        status: data.status === 'error' ? 'error' : 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings: (data.cracked || [])
          .map((c: any) => ({
            title: `Cracked account: ${c.user} → ${c.password}`,
            severity: 'high' as const,
            description: `Password cracked for account ${c.user}: ${c.password}`,
          })),
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'john',
        toolName: 'John the Ripper',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `John execution failed: ${err.message}`,
        rawOutput: `Execution error: ${err.message}\n\nPlease ensure john is installed on the backend host.`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(JohnTool);
export default JohnTool;
