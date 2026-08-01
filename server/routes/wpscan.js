// ============================================================
// WPScan — WordPress vulnerability scanner
// Executes: wpscan --url <url> --no-banner [--api-token <token>]
// ============================================================

import { Router } from 'express';
import { spawn } from 'child_process';

export const wpscanRouter = Router();

function runWpscan(args) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn('wpscan', args, { timeout: 600000, shell: true });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      if (code === 0 || stdout.trim().length > 0) {
        resolve({ stdout, stderr, code });
      } else {
        reject(new Error(stderr || `wpscan exited with code ${code}`));
      }
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to run wpscan: ${err.message}. Is wpscan installed?`));
    });
  });
}

wpscanRouter.post('/', async (req, res) => {
  const { target, apiToken, plugins, vulnerableOnly, extraArgs } = req.body;

  if (!target) {
    return res.status(400).json({ error: 'Target URL is required.' });
  }

  const url = target.startsWith('http') ? target : `https://${target}`;

  const args = ['--url', url, '--no-banner', '--format', 'cli', '--disable-tls-checks'];
  if (apiToken) args.push('--api-token', apiToken);
  if (plugins) args.push('--plugins-detection', 'mixed');
  if (vulnerableOnly) args.push('--vulnerable');
  if (extraArgs) args.push(...extraArgs.split(' ').filter(Boolean));

  const startTime = new Date().toISOString();

  try {
    console.log(`[WPScan] Running: wpscan --url ${url}`);

    const { stdout, stderr } = await runWpscan(args);
    const endTime = new Date().toISOString();

    // Parse findings
    const findings = [];
    const lines = stdout.split('\n');

    let currentPlugin = null;
    for (const line of lines) {
      const trimmed = line.trim();

      const version = trimmed.match(/^\[[i+]!] WordPress version (\S+)/);
      if (version) {
        findings.push({ text: `WordPress version identified: ${version[1]}`, severity: 'info' });
      }

      const vuln = trimmed.match(/^\[!] Title: (.+)/);
      if (vuln) {
        findings.push({ text: vuln[1], severity: 'high', context: currentPlugin || 'WordPress' });
      }

      const plugin = trimmed.match(/^\[i\] The WordPress Plugin (.+?) version/i);
      if (plugin) {
        currentPlugin = plugin[1];
        findings.push({ text: `Plugin detected: ${plugin[1]}`, severity: 'info' });
      }

      const theme = trimmed.match(/^\[i\] The WordPress Theme (.+?) version/i);
      if (theme) {
        currentPlugin = theme[1];
        findings.push({ text: `Theme detected: ${theme[1]}`, severity: 'info' });
      }
    }

    const rawOutput = `$ wpscan ${args.join(' ')}\n\n${stdout}${stderr ? '\n\nStderr:\n' + stderr : ''}`;

    res.json({
      target: url,
      command: `wpscan ${args.join(' ')}`,
      startTime,
      endTime,
      findings,
      findingCount: findings.length,
      rawOutput,
      status: 'success',
    });
  } catch (error) {
    res.status(500).json({
      error: error.message,
      target: url,
      command: `wpscan ${args.join(' ')}`,
      status: 'error',
      hint: 'Make sure wpscan is installed (Ruby gem). Install: gem install wpscan',
    });
  }
});
