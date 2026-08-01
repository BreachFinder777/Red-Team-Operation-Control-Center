// ============================================================
// Nikto — runs REAL nikto
// Executes: nikto -h <target> -Format json
// ============================================================

import { Router } from 'express';
import { spawn } from 'child_process';

export const niktoRouter = Router();

function runNikto(args) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn('nikto', args, {
      timeout: 600000, // 10 min max
      shell: true,
    });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      resolve({ stdout, stderr, code });
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to run nikto: ${err.message}. Is nikto installed?`));
    });
  });
}

niktoRouter.post('/', async (req, res) => {
  const { target, port, ssl, tuning, extraArgs } = req.body;

  if (!target) {
    return res.status(400).json({ error: 'Target hostname or IP is required.' });
  }

  // Build nikto arguments
  const args = ['-h', target];

  if (port) args.push('-p', String(port));
  if (ssl) args.push('-ssl');
  if (tuning) args.push('-Tuning', tuning);

  // Extra args from user
  if (extraArgs) {
    args.push(...extraArgs.split(' ').filter(Boolean));
  }

  const startTime = new Date().toISOString();

  try {
    console.log(`[Nikto] Running: nikto ${args.join(' ')}`);

    const { stdout, stderr, code } = await runNikto(args);
    const endTime = new Date().toISOString();

    // Parse nikto output for findings
    const findings = [];
    const lines = stdout.split('\n');

    lines.forEach((line) => {
      const trimmed = line.trim();
      // Nikto findings start with + OSVDB or similar patterns
      if (trimmed.startsWith('+') && !trimmed.startsWith('+ Target') && !trimmed.startsWith('+ Start') && !trimmed.startsWith('+ End') && trimmed.length > 5) {
        let severity = 'info';
        if (trimmed.toLowerCase().includes('critical') || trimmed.toLowerCase().includes('remote code') || trimmed.toLowerCase().includes('.git')) {
          severity = 'critical';
        } else if (trimmed.toLowerCase().includes('vulnerability') || trimmed.toLowerCase().includes('outdated') || trimmed.toLowerCase().includes('backup')) {
          severity = 'high';
        } else if (trimmed.toLowerCase().includes('header') || trimmed.toLowerCase().includes('cookie') || trimmed.toLowerCase().includes('disclosure')) {
          severity = 'medium';
        } else if (trimmed.toLowerCase().includes('info') || trimmed.toLowerCase().includes('allowed')) {
          severity = 'low';
        }
        findings.push({ text: trimmed.substring(2).trim(), severity });
      }
    });

    const rawOutput = `$ nikto ${args.join(' ')}\n\n${stdout}${stderr ? '\n\nStderr:\n' + stderr : ''}`;

    res.json({
      target,
      command: `nikto ${args.join(' ')}`,
      startTime,
      endTime,
      findings,
      findingCount: findings.length,
      exitCode: code,
      rawOutput,
      status: 'success',
    });
  } catch (error) {
    res.status(500).json({
      error: error.message,
      target,
      command: `nikto ${args.join(' ')}`,
      status: 'error',
      hint: 'Make sure nikto is installed. On Kali: apt install nikto. On others: https://github.com/sullo/nikto',
    });
  }
});
