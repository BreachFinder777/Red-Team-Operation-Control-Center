// ============================================================
// ffuf — fast web fuzzer
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const FfufTool: RedTeamTool = {
  id: 'ffuf',
  name: 'FFUF',
  category: 'web',
  description: 'Fast web fuzzer for discovering hidden directories, files and vhosts.',
  version: '2.x',
  author: 'Built-in',
  icon: 'Search',
  enabled: true,
  parameters: [
    {
      name: 'target',
      label: 'Target URL',
      type: 'text',
      required: true,
      defaultValue: '',
      placeholder: 'https://target-site.com',
    },
    {
      name: 'wordlist',
      label: 'Wordlist Path',
      type: 'text',
      required: false,
      defaultValue: '/usr/share/wordlists/dirb/common.txt',
      placeholder: '/usr/share/wordlists/dirbuster/directory-list-2.3-medium.txt',
    },
    {
      name: 'extensions',
      label: 'Extensions',
      type: 'text',
      required: false,
      defaultValue: 'php,txt,bak',
      placeholder: 'php,txt,bak',
    },
    {
      name: 'threads',
      label: 'Threads',
      type: 'number',
      required: false,
      defaultValue: '40',
      placeholder: '40',
    },
    {
      name: 'matchCodes',
      label: 'Match HTTP Codes',
      type: 'text',
      required: false,
      defaultValue: '200,204,301,302,307,401,403,500',
      placeholder: '200,301',
    },
    {
      name: 'extraArgs',
      label: 'Extra Flags',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: '-recursion',
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();
    const targetUrl = (params.target as string) || `https://${target.hostname || target.ip}`;

    try {
      const data = await executeBackendTool('ffuf', {
        target: targetUrl,
        wordlist: params.wordlist,
        extensions: params.extensions,
        threads: params.threads,
        matchCodes: params.matchCodes,
        extraArgs: params.extraArgs,
      });

      return {
        id: uuidv4(),
        toolId: 'ffuf',
        toolName: 'FFUF',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `FFUF discovered ${data.totalFound || 0} URLs (${(data.interesting || []).length} interesting).`,
        rawOutput: data.rawOutput || 'No output received.',
        status: data.status === 'error' ? 'error' : 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings: (data.interesting || [])
          .map((r: any) => ({
            title: `Discovered path ${r.path} [${r.statusCode}]`,
            severity: (r.statusCode === 200 ? 'medium' : 'info') as 'medium' | 'info',
            description: `FFUF found ${r.path} with status ${r.statusCode} (size ${r.size}) on ${targetUrl}.`,
          })),
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'ffuf',
        toolName: 'FFUF',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `FFUF execution failed: ${err.message}`,
        rawOutput: `Execution error: ${err.message}\n\nPlease ensure ffuf is installed on the backend host.`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(FfufTool);
export default FfufTool;
