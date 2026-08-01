// ============================================================
// Hashcat — GPU/CPU password cracking
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const HashcatTool: RedTeamTool = {
  id: 'hashcat',
  name: 'Hashcat',
  category: 'brute-force',
  description: 'Advanced GPU/CPU password recovery tool. Cracks hashes against a wordlist.',
  version: '6.2.x',
  author: 'Built-in',
  icon: 'Key',
  enabled: true,
  parameters: [
    {
      name: 'hashes',
      label: 'Hashes (one per line)',
      type: 'textarea',
      required: true,
      defaultValue: '',
      placeholder: '5f4dcc3b5aa765d61d8327deb882cf99\n098f6bcd4621d373cade4e832627b4f6',
    },
    {
      name: 'wordlist',
      label: 'Wordlist Path',
      type: 'text',
      required: true,
      defaultValue: '/usr/share/wordlists/rockyou.txt',
      placeholder: '/usr/share/wordlists/rockyou.txt',
    },
    {
      name: 'mode',
      label: 'Hash Mode',
      type: 'select',
      required: false,
      defaultValue: '0',
      options: [
        { label: 'MD5 (0)', value: '0' },
        { label: 'SHA1 (100)', value: '100' },
        { label: 'SHA256 (1400)', value: '1400' },
        { label: 'NTLM (1000)', value: '1000' },
        { label: 'bcrypt (3200)', value: '3200' },
        { label: 'sha512crypt (1800)', value: '1800' },
      ],
    },
    {
      name: 'showMode',
      label: 'Show Cracked (--show)',
      type: 'boolean',
      required: false,
      defaultValue: true,
    },
    {
      name: 'extraArgs',
      label: 'Extra Flags',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: '-r rules/dive.rule',
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();

    try {
      const data = await executeBackendTool('hashcat', {
        hashes: params.hashes,
        wordlist: params.wordlist,
        mode: params.mode,
        showMode: params.showMode,
        extraArgs: params.extraArgs,
      });

      return {
        id: uuidv4(),
        toolId: 'hashcat',
        toolName: 'Hashcat',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `Hashcat cracked ${data.crackedCount || 0} hash(es).`,
        rawOutput: data.rawOutput || 'No output received.',
        status: data.status === 'error' ? 'error' : 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings: (data.cracked || [])
          .map((c: any) => ({
            title: `Cracked credential: ${c.hash} → ${c.plaintext}`,
            severity: 'high' as const,
            description: `Password hash cracked: ${c.hash} = ${c.plaintext}`,
          })),
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'hashcat',
        toolName: 'Hashcat',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `Hashcat execution failed: ${err.message}`,
        rawOutput: `Execution error: ${err.message}\n\nPlease ensure hashcat is installed on the backend host.`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(HashcatTool);
export default HashcatTool;
