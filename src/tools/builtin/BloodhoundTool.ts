// ============================================================
// BloodHound — Active Directory attack path visualization
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const BloodhoundTool: RedTeamTool = {
  id: 'bloodhound',
  name: 'BloodHound',
  category: 'post-exploit',
  description: 'AD attack path visualization. Runs the SharpHound collector against a domain.',
  version: '4.x',
  author: 'Built-in',
  icon: 'GitBranch',
  enabled: true,
  parameters: [
    {
      name: 'collectionMethod',
      label: 'Collection Method',
      type: 'select',
      required: false,
      defaultValue: 'All',
      options: [
        { label: 'All', value: 'All' },
        { label: 'Default', value: 'Default' },
        { label: 'Session', value: 'Session' },
        { label: 'Local Admin', value: 'LocalAdmin' },
        { label: 'Group', value: 'Group' },
        { label: 'Computer Only', value: 'ComputerOnly' },
      ],
    },
    {
      name: 'domain',
      label: 'Domain',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: 'corp.local',
    },
    {
      name: 'outputDir',
      label: 'Output Directory',
      type: 'text',
      required: false,
      defaultValue: '',
      placeholder: '/tmp/bloodhound',
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();
    const domain = (params.domain as string) || target.hostname || 'unknown';

    try {
      const data = await executeBackendTool('bloodhound', {
        collectionMethod: params.collectionMethod,
        domain,
        outputDir: params.outputDir,
      });

      return {
        id: uuidv4(),
        toolId: 'bloodhound',
        toolName: 'BloodHound',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: data.notice || `BloodHound collection complete for ${domain}.`,
        rawOutput: data.rawOutput || 'No output received.',
        status: data.status === 'error' ? 'error' : 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'bloodhound',
        toolName: 'BloodHound',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `BloodHound execution failed: ${err.message}`,
        rawOutput: `Execution error: ${err.message}\n\nBloodHound requires neo4j + the SharpHound collector. See https://github.com/BloodHoundAD/BloodHound`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(BloodhoundTool);
export default BloodhoundTool;
