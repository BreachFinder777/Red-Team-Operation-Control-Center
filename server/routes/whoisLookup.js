// ============================================================
// WHOIS Lookup — runs REAL whois command
// ============================================================

import { Router } from 'express';
import { spawn } from 'child_process';

export const whoisRouter = Router();

function runWhois(target) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn('whois', [target], { timeout: 30000, shell: true });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => { resolve({ stdout, stderr, code }); });
    proc.on('error', (err) => { reject(new Error(`whois not found: ${err.message}`)); });
  });
}

whoisRouter.post('/', async (req, res) => {
  const { target } = req.body;

  if (!target) {
    return res.status(400).json({ error: 'Target domain or IP is required.' });
  }

  const startTime = new Date().toISOString();

  try {
    console.log(`[WHOIS] Looking up ${target}`);

    const { stdout, stderr } = await runWhois(target);
    const endTime = new Date().toISOString();

    // Parse key WHOIS fields
    const parsed = {};
    const lines = stdout.split('\n');

    lines.forEach((line) => {
      const match = line.match(/^([^:]+):\s*(.+)$/);
      if (match) {
        const key = match[1].trim();
        const value = match[2].trim();
        if (!parsed[key]) parsed[key] = value;
      }
    });

    const rawOutput = `$ whois ${target}\n\n${stdout}${stderr ? '\nStderr:\n' + stderr : ''}`;

    res.json({
      target,
      startTime,
      endTime,
      parsed,
      rawOutput,
      status: 'success',
    });
  } catch (error) {
    res.status(500).json({
      error: error.message,
      target,
      status: 'error',
      hint: 'Make sure whois is installed. On Windows: install via https://docs.microsoft.com/sysinternals. On Linux: apt install whois',
    });
  }
});
