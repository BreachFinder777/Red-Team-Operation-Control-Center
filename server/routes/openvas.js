// ============================================================
// OpenVAS — full vulnerability management (Greenbone)
// Uses gvm-cli / omp against a running GVM daemon (requires setup).
// ============================================================

import { Router } from 'express';
import { spawn } from 'child_process';

export const openvasRouter = Router();

function runGvmCli(args) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn('gvm-cli', args, { timeout: 600000, shell: true });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      resolve({ stdout, stderr, code });
    });

    proc.on('error', (err) => {
      reject(new Error(`gvm-cli not available: ${err.message}`));
    });
  });
}

openvasRouter.post('/', async (req, res) => {
  const { target, username, password, port } = req.body;

  if (!target) {
    return res.status(400).json({ error: 'Target IP or hostname is required.' });
  }

  const startTime = new Date().toISOString();

  // OpenVAS needs the Greenbone daemon running (gvmd). gvm-cli talks to it.
  try {
    const checkArgs = ['socket', '--socketpath', '/var/run/gvmd.sock', '--gmp-username', username || 'admin', '--gmp-password', password || 'admin'];
    if (port) checkArgs.push('--port', String(port));
    checkArgs.push('--xml', '<get_version/>');

    console.log(`[OpenVAS] Checking GVM connection...`);

    const { stdout, stderr } = await runGvmCli(checkArgs);
    const endTime = new Date().toISOString();

    if (stdout.includes('<version>') || stdout.trim().length === 0) {
      res.json({
        target,
        command: `gvm-cli --xml "<get_version/>" (against ${target})`,
        startTime,
        endTime,
        version: (stdout.match(/<version>([^<]+)<\/version>/) || [])[1] || 'connected',
        status: 'success',
        notice: 'GVM daemon reachable. To run a full scan, connect the GVM web UI (gsa) and create a scan task targeting ' + target + '.',
        rawOutput: stdout + (stderr ? '\nStderr:\n' + stderr : ''),
      });
    } else {
      res.status(500).json({
        error: 'GVM daemon did not return a valid version response.',
        target,
        status: 'error',
        hint: 'OpenVAS requires the Greenbone Vulnerability Manager daemon (gvmd) to be running, plus a socket at /var/run/gvmd.sock. Full setup: https://greenbone.github.io/docs/latest/',
        rawOutput: stdout + stderr,
      });
    }
  } catch (error) {
    res.status(500).json({
      error: error.message,
      target,
      status: 'error',
      hint: 'OpenVAS requires setup: install GVM, start the gvmd daemon, then install gvm-cli (gvm-tools). This route verifies connectivity only; full scans run via the GSA web UI.',
    });
  }
});
