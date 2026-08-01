// ============================================================
// DirBuster / Gobuster Tool Plugin
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const DirBusterTool: RedTeamTool = {
  id: 'dirbuster',
  name: 'DirBuster / Gobuster',
  category: 'web',
  description: 'Directory and path brute-forcing tool for discovering hidden files and endpoints.',
  version: '3.6',
  author: 'Built-in',
  icon: 'FolderSearch',
  enabled: true,
  parameters: [
    {
      name: 'targetUrl',
      label: 'Target Web Base URL',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: 'http://example.com/',
    },
    {
      name: 'extensions',
      label: 'Extensions (comma separated)',
      type: 'text',
      required: false,
      defaultValue: 'php,html,txt,json',
      placeholder: 'php,txt,bak',
    },
    {
      name: 'wordlist',
      label: 'Wordlist Path',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: '/usr/share/wordlists/dirb/common.txt',
    },
    {
      name: 'extraArgs',
      label: 'Extra Gobuster Flags',
      type: 'text',
      required: false,
      defaultValue: '',
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();
    const url = (params.targetUrl as string) || (target.hostname ? `http://${target.hostname}` : `http://${target.ip || '127.0.0.1'}`);

    try {
      const data = await executeBackendTool('dirbuster', {
        target: url,
        extensions: params.extensions,
        wordlist: params.wordlist,
        extraArgs: params.extraArgs,
      });

      return {
        id: uuidv4(),
        toolId: 'dirbuster',
        toolName: 'DirBuster / Gobuster',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `Directory discovery scan completed on ${url}. Discovered ${data.totalFound || 0} paths via ${data.toolUsed}.`,
        rawOutput: data.rawOutput || 'No output received.',
        status: 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings: (data.interesting || []).map((r: any) => ({
          title: `Discovered Endpoint: ${r.path} [${r.statusCode}]`,
          severity: (r.statusCode === 200 && (r.path.includes('admin') || r.path.includes('.env') || r.path.includes('backup'))) ? 'high' as const : 'low' as const,
          description: `Discovered accessible path ${r.path} returning status code ${r.statusCode} (Size: ${r.size} bytes).`,
        })),
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'dirbuster',
        toolName: 'DirBuster / Gobuster',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `Directory discovery failed: ${err.message}`,
        rawOutput: `Execution error: ${err.message}\n\nPlease check backend connection (node server/index.js).`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(DirBusterTool);
export default DirBusterTool;
