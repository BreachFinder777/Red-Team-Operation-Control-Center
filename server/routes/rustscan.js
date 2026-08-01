// ============================================================
// RustScan — fast modern port scanner with Nmap integration
// Executes: rustscan -a <target> --range <ports> --ulimit 5000
// ============================================================

import { Router } from 'express';
import { spawn } from 'child_process';

export const rustscanRouter = Router();

function runRustscan(args) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn('rustscan', args, { timeout: 300000 });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      if (code === 0 || stdout.trim().length > 0) {
        resolve({ stdout, stderr, code });
      } else {
        reject(new Error(stderr || `rustscan exited with code ${code}`));
      }
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to run rustscan: ${err.message}. Is rustscan installed?`));
    });
  });
}

rustscanRouter.post('/', async (req, res) => {
  const { target, ports, extraArgs } = req.body;

  if (!target) {
    return res.status(400).json({ error: 'Target IP or hostname is required.' });
  }

  const args = ['-a', target];
  if (ports && ports !== 'default') args.push('--range', ports);
  if (extraArgs) args.push(...extraArgs.split(' ').filter(Boolean));

  const startTime = new Date().toISOString();

  try {
    console.log(`[RustScan] Running: rustscan ${args.join(' ')}`);

    const { stdout, stderr } = await runRustscan(args);
    const endTime = new Date().toISOString();

    // RustScan prints open ports like: Open 1.2.3.4:80
    // and a summary line: "Host 1.2.3.4 (1.2.3.4) might be up..." / "Open 80, 443"
    const portsFound = [];
    stdout.split('\n').forEach((line) => {
      const direct = line.match(/Open\s+(\S+):(\d+)/);
      if (direct) {
        portsFound.push({ ip: direct[1], port: parseInt(direct[2]), protocol: 'tcp', status: 'open' });
      }
      const summary = line.match(/Open\s+([\d,\s]+)\s*$/);
      if (summary && !direct) {
        summary[1].split(',').forEach((p) => {
          const port = parseInt(p.trim());
          if (!Number.isNaN(port)) portsFound.push({ port, protocol: 'tcp', status: 'open' });
        });
      }
    });

    const rawOutput = `$ rustscan ${args.join(' ')}\n\n${stdout}${stderr ? '\n\nStderr:\n' + stderr : ''}`;

    res.json({
      target,
      command: `rustscan ${args.join(' ')}`,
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
      command: `rustscan ${args.join(' ')}`,
      status: 'error',
      hint: 'Make sure rustscan is installed. Install: cargo install rustscan or https://github.com/RustScan/RustScan',
    });
  }
});
