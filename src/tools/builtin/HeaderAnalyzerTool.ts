// ============================================================
// HTTP Header Security Analyzer Tool Plugin
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { RedTeamTool, Target, ToolResult } from '../../types/index';
import { ToolRegistry } from '../ToolRegistry.ts';
import { executeBackendTool } from '../../services/api';

const SECURITY_HEADERS = [
  { name: 'strict-transport-security', label: 'HSTS', severity: 'high' as const },
  { name: 'content-security-policy', label: 'CSP', severity: 'high' as const },
  { name: 'x-frame-options', label: 'X-Frame-Options', severity: 'medium' as const },
  { name: 'x-content-type-options', label: 'X-Content-Type-Options', severity: 'medium' as const },
  { name: 'referrer-policy', label: 'Referrer-Policy', severity: 'low' as const },
  { name: 'permissions-policy', label: 'Permissions-Policy', severity: 'low' as const },
  { name: 'x-xss-protection', label: 'X-XSS-Protection', severity: 'low' as const },
];

const HeaderAnalyzerTool: RedTeamTool = {
  id: 'headers',
  name: 'HTTP Header Analyzer',
  category: 'vuln-scan',
  description: 'Fetches HTTP response headers and analyses missing security headers (HSTS, CSP, X-Frame-Options, etc.) that expose the application to attacks.',
  version: '1.0',
  author: 'Built-in',
  icon: 'FileSearch',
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
    {
      name: 'useSSL',
      label: 'Use HTTPS (SSL/TLS)',
      type: 'boolean',
      required: false,
      defaultValue: true,
    },
  ],
  execute: async (params, target, engagementId) => {
    const startTime = new Date().toISOString();
    const url = (params.url as string) || (target.hostname ? `https://${target.hostname}` : `https://${target.ip}`);

    try {
      const data = await executeBackendTool('headers', {
        target: url,
        useSSL: params.useSSL,
      });

      // Analyse which security headers are missing
      const rawHeaders: Record<string, string> = data.headers || {};
      const headerKeys = Object.keys(rawHeaders).map((k) => k.toLowerCase());

      const findings = SECURITY_HEADERS
        .filter((h) => !headerKeys.includes(h.name))
        .map((h) => ({
          title: `Missing Security Header: ${h.label}`,
          severity: h.severity,
          description: `The HTTP response from ${url} does not include the "${h.label}" (${h.name}) security header. This leaves the application potentially vulnerable to related attacks (clickjacking, XSS, MITM, MIME sniffing).`,
        }));

      const missingCount = findings.length;
      const presentCount = SECURITY_HEADERS.length - missingCount;

      return {
        id: uuidv4(),
        toolId: 'headers',
        toolName: 'HTTP Header Analyzer',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `Header analysis complete for ${url}. HTTP ${data.statusCode}. ${presentCount}/${SECURITY_HEADERS.length} security headers present. ${missingCount} missing.`,
        rawOutput: data.rawOutput || Object.entries(rawHeaders).map(([k, v]) => `${k}: ${v}`).join('\n'),
        status: 'success',
        startTime,
        endTime: new Date().toISOString(),
        findings,
      };
    } catch (err: any) {
      return {
        id: uuidv4(),
        toolId: 'headers',
        toolName: 'HTTP Header Analyzer',
        engagementId,
        targetId: target.id,
        parameters: params,
        output: `Header analysis failed: ${err.message}`,
        rawOutput: `Error: ${err.message}\n\nEnsure the backend server is running (node server/index.js) and the target is reachable.`,
        status: 'error',
        startTime,
        endTime: new Date().toISOString(),
        findings: [],
      };
    }
  },
};

ToolRegistry.register(HeaderAnalyzerTool);
export default HeaderAnalyzerTool;
