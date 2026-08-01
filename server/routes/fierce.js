// ============================================================
// Fierce — DNS reconnaissance & zone walking
// Executes: fierce --domain <domain>
// ============================================================

import { Router } from 'express';
import { spawn } from 'child_process';

export const fierceRouter = Router();

function runFierce(args) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn('fierce', args, { timeout: 300000 });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      if (code === 0 || stdout.trim().length > 0) {
        resolve({ stdout, stderr, code });
      } else {
        reject(new Error(stderr || `fierce exited with code ${code}`));
      }
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to run fierce: ${err.message}. Is fierce installed?`));
    });
  });
}

fierceRouter.post('/', async (req, res) => {
  const { domain, dnsServer, extraArgs } = req.body;

  if (!domain) {
    return res.status(400).json({ error: 'Target domain is required.' });
  }

  const args = ['--domain', domain];
  if (dnsServer) args.push('--dnsserver', dnsServer);
  if (extraArgs) args.push(...extraArgs.split(' ').filter(Boolean));

  const startTime = new Date().toISOString();

  try {
    console.log(`[Fierce] Running: fierce ${args.join(' ')}`);

    const { stdout, stderr } = await runFierce(args);
    const endTime = new Date().toISOString();

    const records = [];
    stdout.split('\n').forEach((line) => {
      const trimmed = line.trim();
      const found = trimmed.match(/Found:\s*(\S+)\s+\((\S+)\)/);
      if (found) records.push({ hostname: found[1], ip: found[2], type: 'A' });
      else {
        const record = trimmed.match(/^(\S+\.\S+)\s+\d+\s+IN\s+(\S+)\s+(.+)$/);
        if (record) records.push({ hostname: record[1], type: record[2], value: record[3] });
      }
    });

    const rawOutput = `$ fierce ${args.join(' ')}\n\n${stdout}${stderr ? '\n\nStderr:\n' + stderr : ''}`;

    res.json({
      domain,
      command: `fierce ${args.join(' ')}`,
      startTime,
      endTime,
      records,
      recordCount: records.length,
      rawOutput,
      status: 'success',
    });
  } catch (error) {
    res.status(500).json({
      error: error.message,
      domain,
      command: `fierce ${args.join(' ')}`,
      status: 'error',
      hint: 'Make sure fierce is installed. On Kali: apt install fierce (ruby-based)',
    });
  }
});
