// ============================================================
// CrackMapExec — network exploitation & lateral movement
// Executes: crackmapexec <protocol> <target> -u <user> -p <pass>
// ============================================================

import { Router } from 'express';
import { spawn } from 'child_process';

export const crackmapexecRouter = Router();

function runCrackmapexec(args) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn('crackmapexec', args, { timeout: 300000, shell: true });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      if (code === 0 || stdout.trim().length > 0) {
        resolve({ stdout, stderr, code });
      } else {
        reject(new Error(stderr || `crackmapexec exited with code ${code}`));
      }
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to run crackmapexec: ${err.message}. Is crackmapexec installed?`));
    });
  });
}

crackmapexecRouter.post('/', async (req, res) => {
  const { protocol, target, username, password, hashes, share, extraArgs } = req.body;

  if (!target) {
    return res.status(400).json({ error: 'Target IP/CIDR is required.' });
  }

  const args = [protocol || 'smb', target];
  if (username) args.push('-u', username);
  if (password) args.push('-p', password);
  if (hashes) args.push('-H', hashes);
  if (share) args.push('--shares', share);
  if (extraArgs) args.push(...extraArgs.split(' ').filter(Boolean));

  const startTime = new Date().toISOString();

  try {
    console.log(`[CrackMapExec] Running: crackmapexec ${args.join(' ')}`);

    const { stdout, stderr } = await runCrackmapexec(args);
    const endTime = new Date().toISOString();

    const hosts = [];
    const lines = stdout.split('\n');

    lines.forEach((line) => {
      const t = line.trim();
      // Typical CME line: SMB  10.0.0.1  445  HOSTNAME  [+]  WORKGROUP\username:password (Admin!)
      const m = t.match(/^\s*(\w+)\s+(\S+)\s+(\d+)\s+(\S+)\s+(\[.\s*\])\s+(.*)$/);
      if (m) {
        hosts.push({
          protocol: m[1],
          host: m[2],
          port: m[3],
          hostname: m[4],
          success: m[5].includes('+'),
          detail: m[6],
        });
      }
    });

    const admins = hosts.filter((h) => h.success && h.detail && /admin/i.test(h.detail));

    const rawOutput = `$ crackmapexec ${args.join(' ')}\n\n${stdout}${stderr ? '\n\nStderr:\n' + stderr : ''}`;

    res.json({
      target,
      command: `crackmapexec ${args.join(' ')}`,
      startTime,
      endTime,
      hosts,
      hostCount: hosts.length,
      adminCount: admins.length,
      rawOutput,
      status: 'success',
    });
  } catch (error) {
    res.status(500).json({
      error: error.message,
      target,
      status: 'error',
      hint: 'Make sure crackmapexec is installed. Install: pipx install crackmapexec',
    });
  }
});
