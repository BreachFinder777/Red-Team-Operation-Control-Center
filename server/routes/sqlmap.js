// ============================================================
// SQLMap — runs REAL sqlmap
// Executes: sqlmap -u <url> --batch --forms
// ============================================================

import { Router } from 'express';
import { spawn } from 'child_process';

export const sqlmapRouter = Router();

function runSqlmap(args) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn('sqlmap', args, {
      timeout: 600000, // 10 min max
      shell: true,     // sqlmap is a Python script
    });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      resolve({ stdout, stderr, code });
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to run sqlmap: ${err.message}. Is sqlmap installed?`));
    });
  });
}

sqlmapRouter.post('/', async (req, res) => {
  const { target, method, data, level, risk, extraArgs, tamper, forms, crawl } = req.body;

  if (!target) {
    return res.status(400).json({ error: 'Target URL is required (e.g., http://target.com/page?id=1).' });
  }

  // Build sqlmap arguments
  const args = ['-u', target, '--batch']; // --batch for non-interactive

  if (method) args.push('--method', method);
  if (data) args.push('--data', data);
  if (level) args.push('--level', String(level));
  if (risk) args.push('--risk', String(risk));
  if (tamper) args.push('--tamper', tamper);
  if (forms) args.push('--forms');
  if (crawl) args.push('--crawl', String(crawl));

  // Extra args from user
  if (extraArgs) {
    args.push(...extraArgs.split(' ').filter(Boolean));
  }

  const startTime = new Date().toISOString();

  try {
    console.log(`[SQLMap] Running: sqlmap ${args.join(' ')}`);

    const { stdout, stderr, code } = await runSqlmap(args);
    const endTime = new Date().toISOString();

    // Parse sqlmap output for key findings
    const vulnerabilities = [];
    const lines = stdout.split('\n');

    lines.forEach((line) => {
      if (line.includes('is vulnerable')) {
        vulnerabilities.push(line.trim());
      }
      if (line.includes('injectable')) {
        vulnerabilities.push(line.trim());
      }
    });

    // Check for identified parameters
    const injectable = stdout.includes('is vulnerable') || stdout.includes('injectable');

    const rawOutput = `$ sqlmap ${args.join(' ')}\n\n${stdout}${stderr ? '\n\nStderr:\n' + stderr : ''}`;

    res.json({
      target,
      command: `sqlmap ${args.join(' ')}`,
      startTime,
      endTime,
      injectable,
      vulnerabilities,
      exitCode: code,
      rawOutput,
      status: 'success',
    });
  } catch (error) {
    res.status(500).json({
      error: error.message,
      target,
      command: `sqlmap ${args.join(' ')}`,
      status: 'error',
      hint: 'Make sure sqlmap is installed. Install: pip install sqlmap or https://sqlmap.org',
    });
  }
});
