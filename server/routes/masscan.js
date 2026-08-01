// ============================================================
// Masscan — ultra-fast port scanner
// Executes: masscan <target> -p<ports> --rate <rate> -oJ -
// ============================================================

import { Router } from 'express';
import { spawn } from 'child_process';

export const masscanRouter = Router();

function runMasscan(args) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn('masscan', args, { timeout: 300000 });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      if (code === 0 || stdout.trim().length > 0) {
        resolve({ stdout, stderr, code });
      } else {
        reject(new Error(stderr || `masscan exited with code ${code}`));
      }
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to run masscan: ${err.message}. Is masscan installed?`));
    });
  });
}

masscanRouter.post('/', async (req, res) => {
  const { target, ports, rate, extraArgs } = req.body;

  if (!target) {
    return res.status(400).json({ error: 'Target IP or CIDR is required.' });
  }

  const args = [target, '-oJ', '-'];
  if (ports && ports !== 'default') args.push('-p', ports);
  if (rate) args.push('--rate', String(rate));
  if (extraArgs) args.push(...extraArgs.split(' ').filter(Boolean));

  const startTime = new Date().toISOString();

  try {
    console.log(`[Masscan] Running: masscan ${args.join(' ')}`);

    const { stdout, stderr } = await runMasscan(args);
    const endTime = new Date().toISOString();

    // Parse JSON lines output
    const portsFound = [];
    stdout.split('\n').forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return;
      try {
        const entry = JSON.parse(trimmed.replace(/,$/, ''));
        if (entry.ports && Array.isArray(entry.ports)) {
          entry.ports.forEach((p) => {
            portsFound.push({ port: p.port, protocol: p.proto || 'tcp', status: p.status || 'open' });
          });
        }
      } catch { /* skip malformed lines */ }
    });

    // Also parse non-JSON text like "Discovered open port 80/tcp on 1.2.3.4"
    if (portsFound.length === 0) {
      stdout.split('\n').forEach((line) => {
        const m = line.match(/Discovered open port (\d+)\/(\w+)\s+on\s+(\S+)/);
        if (m) portsFound.push({ port: parseInt(m[1]), protocol: m[2], status: 'open', ip: m[3] });
      });
    }

    const rawOutput = `$ masscan ${args.join(' ')}\n\n${stdout}${stderr ? '\n\nStderr:\n' + stderr : ''}`;

    res.json({
      target,
      command: `masscan ${args.join(' ')}`,
      startTime,
      endTime,
      ports: portsFound,
      portCount: portsFound.length,
      rawOutput,
      status: 'success',
    });
  } catch (error) {
    res.status(500).json({
      error: error.message,
      target,
      command: `masscan ${args.join(' ')}`,
      status: 'error',
      hint: 'Make sure masscan is installed (requires root/admin). Install: apt install masscan or https://github.com/robertdavidgraham/masscan',
    });
  }
});
