// ============================================================
// Technology Detection Tool Plugin
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const TechDetectTool: RedTeamTool = {
  id: 'techdetect',
  name: 'Tech Detector',
  category: 'recon',
  description: 'Identifies web technologies, CMS platforms, frameworks, and server software using WhatWeb fingerprinting or header analysis.',
  version: '1.0',
  author: 'Built-in',
  icon: 'Cpu',
  enabled: true,
  parameters: [
    {
      name: 'url',
      label: 'Target URL',
      type: 'text',
      required: true,
      defaultValue: '',
      placeholder: 'https://example.com',
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();
    const url = (params.url as string) || (target.hostname ? `https://${target.hostname}` : `https://${target.ip}`);

    try {
      const data = await executeBackendTool('techdetect', { target: url });

      const techs: any[] = data.technologies || [];
      const techList = techs.map((t) => `${t.category}: ${t.name} (${t.value})`).join(', ');

      // Flag outdated or risky tech
      const riskyTechs = techs.filter((t) =>
        /wordpress|joomla|drupal/i.test(t.name) ||
        /php|apache|nginx|iis/i.test(t.name)
      );

      return {
        id: uuidv4(),
        toolId: 'techdetect',
        toolName: 'Tech Detector',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `Technology detection completed for ${url}. Identified ${techs.length} technologies via ${data.toolUsed}.`,
        rawOutput: data.rawOutput || techList || 'No technologies detected.',
        status: 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings: riskyTechs.slice(0, 3).map((t) => ({
          title: `Technology Identified: ${t.name}`,
          severity: 'low' as const,
          description: `${t.category} technology detected: ${t.name} — ${t.value}. Review for known CVEs and version-specific vulnerabilities.`,
        })),
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'techdetect',
        toolName: 'Tech Detector',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `Technology detection failed: ${err.message}`,
        rawOutput: `Error: ${err.message}\n\nEnsure the backend server is running (node server/index.js).`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(TechDetectTool);
export default TechDetectTool;
