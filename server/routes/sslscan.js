// ============================================================
// sslscan — SSL/TLS protocol scanner
// Executes: sslscan --no-colour <host>:<port>
// ============================================================

import { Router } from 'express';
import { spawn } from 'child_process';

export const sslscanRouter = Router();

function runSslscan(args) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn('sslscan', args, { timeout: 180000 });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      if (code === 0 || stdout.trim().length > 0) {
        resolve({ stdout, stderr, code });
      } else {
        reject(new Error(stderr || `sslscan exited with code ${code}`));
      }
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to run sslscan: ${err.message}. Is sslscan installed?`));
    });
  });
}

sslscanRouter.post('/', async (req, res) => {
  const { target, port, extraArgs } = req.body;

  if (!target) {
    return res.status(400).json({ error: 'Target host is required.' });
  }

  const hostPort = port ? `${target}:${port}` : target;
  const args = ['--no-colour', hostPort];
  if (extraArgs) args.push(...extraArgs.split(' ').filter(Boolean));

  const startTime = new Date().toISOString();

  try {
    console.log(`[SSLScan] Running: sslscan ${args.join(' ')}`);

    const { stdout, stderr } = await runSslscan(args);
    const endTime = new Date().toISOString();

    const ciphers = [];
    const protocols = [];
    stdout.split('\n').forEach((line) => {
      const trimmed = line.trim();
      const proto = trimmed.match(/^(\w+)\s+enabled|^(\w+)\s+disabled/);
      if (proto) {
        protocols.push({
          name: proto[1] || proto[2],
          status: proto[1] ? 'enabled' : 'disabled',
        });
      }
      const cipher = trimmed.match(/^\s*(\w+\s+\w+)\s+(\S+)\s+\d+\s+bits?\s+(\S+)/);
      if (cipher && trimmed.startsWith('Accepted')) {
        ciphers.push({ name: cipher[1], protocol: cipher[2], strength: 'accepted' });
      }
    });

    const rawOutput = `$ sslscan ${args.join(' ')}\n\n${stdout}${stderr ? '\n\nStderr:\n' + stderr : ''}`;

    res.json({
      target: hostPort,
      command: `sslscan ${args.join(' ')}`,
      startTime,
      endTime,
      ciphers,
      protocols,
      cipherCount: ciphers.length,
      rawOutput,
      status: 'success',
    });
  } catch (error) {
    res.status(500).json({
      error: error.message,
      target: hostPort,
      command: `sslscan ${args.join(' ')}`,
      status: 'error',
      hint: 'Make sure sslscan is installed. Install: apt install sslscan',
    });
  }
});
