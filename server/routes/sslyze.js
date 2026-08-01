// ============================================================
// sslyze — SSL/TLS configuration analyzer
// Executes: sslyze --regular <host>:<port>
// ============================================================

import { Router } from 'express';
import { spawn } from 'child_process';

export const sslyzeRouter = Router();

function runSslyze(args) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn('sslyze', args, { timeout: 300000 });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      if (code === 0 || stdout.trim().length > 0) {
        resolve({ stdout, stderr, code });
      } else {
        reject(new Error(stderr || `sslyze exited with code ${code}`));
      }
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to run sslyze: ${err.message}. Is sslyze installed?`));
    });
  });
}

sslyzeRouter.post('/', async (req, res) => {
  const { target, port, extraArgs } = req.body;

  if (!target) {
    return res.status(400).json({ error: 'Target host is required.' });
  }

  const hostPort = port ? `${target}:${port}` : target;
  const args = ['--regular', hostPort];
  if (extraArgs) args.push(...extraArgs.split(' ').filter(Boolean));

  const startTime = new Date().toISOString();

  try {
    console.log(`[SSLyze] Running: sslyze ${args.join(' ')}`);

    const { stdout, stderr } = await runSslyze(args);
    const endTime = new Date().toISOString();

    const findings = [];
    stdout.split('\n').forEach((line) => {
      const trimmed = line.trim();
      if (trimmed.includes('OK')) {
        findings.push({ text: trimmed, severity: 'low', status: 'ok' });
      } else if (trimmed.includes('FAILED') || trimmed.includes('ERROR')) {
        findings.push({ text: trimmed, severity: 'high', status: 'failed' });
      } else if (trimmed.includes('SSLv2') || trimmed.includes('SSLv3') || trimmed.includes('TLSv1.0')) {
        findings.push({ text: trimmed, severity: 'medium', status: 'weak-protocol' });
      }
    });

    const rawOutput = `$ sslyze ${args.join(' ')}\n\n${stdout}${stderr ? '\n\nStderr:\n' + stderr : ''}`;

    res.json({
      target: hostPort,
      command: `sslyze ${args.join(' ')}`,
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
      target: hostPort,
      command: `sslyze ${args.join(' ')}`,
      status: 'error',
      hint: 'Make sure sslyze is installed. Install: pip install sslyze or apt install sslyze',
    });
  }
});
