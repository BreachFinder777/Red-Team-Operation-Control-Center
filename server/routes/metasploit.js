// ============================================================
// Metasploit Framework — exploitation framework
// Executes: msfconsole -q -x "<commands>"  (resource script style)
// ============================================================

import { Router } from 'express';
import { spawn } from 'child_process';

export const metasploitRouter = Router();

function runMsfconsole(args) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn('msfconsole', args, { timeout: 900000, shell: true });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      resolve({ stdout, stderr, code });
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to run msfconsole: ${err.message}. Is metasploit-framework installed?`));
    });
  });
}

metasploitRouter.post('/', async (req, res) => {
  const { module, target, port, options, lhost, lport, runType } = req.body;

  if (!module || !target) {
    return res.status(400).json({ error: '"module" (e.g. auxiliary/scanner/ssh/ssh_login) and "target" are required.' });
  }

  // Build an msfconsole -x command string. Use `db_disconnect` + `db_driver` to avoid DB dependency,
  // and `run -j` for auxiliary so it doesn't block forever.
  const commands = [
    'spool /dev/null',
    `use ${module}`,
    `set RHOSTS ${target}`,
  ];

  if (port) commands.push(`set RPORT ${port}`);
  if (options) {
    Object.entries(options).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') commands.push(`set ${k} ${v}`);
    });
  }
  if (lhost) commands.push(`set LHOST ${lhost}`);
  if (lport) commands.push(`set LPORT ${lport}`);

  if (runType === 'exploit') {
    commands.push('exploit');
  } else {
    commands.push('run -j');
    commands.push('sleep 10');
    commands.push('jobs -v');
  }
  commands.push('exit -y');

  const x = commands.join('; ');
  const args = ['-q', '-x', x];

  const startTime = new Date().toISOString();

  try {
    console.log(`[Metasploit] Running: msfconsole -q -x "use ${module}; set RHOSTS ${target}..."`);

    const { stdout, stderr } = await runMsfconsole(args);
    const endTime = new Date().toISOString();

    const lines = stdout.split('\n');
    const output = [];
    lines.forEach((line) => {
      const t = line.trim();
      if (/^\[\+\]/i.test(t)) output.push({ type: 'success', text: t });
      else if (/^\[-\]/i.test(t)) output.push({ type: 'error', text: t });
      else if (/^\[!\]/i.test(t)) output.push({ type: 'warning', text: t });
      else if (/^\[(e|i)\]/i.test(t)) output.push({ type: 'info', text: t });
    });

    const rawOutput = `$ msfconsole -q -x "${x}"\n\n${stdout}${stderr ? '\n\nStderr:\n' + stderr : ''}`;

    res.json({
      module,
      target,
      command: `msfconsole -q -x "${x}"`,
      startTime,
      endTime,
      output,
      successCount: output.filter((o) => o.type === 'success').length,
      errorCount: output.filter((o) => o.type === 'error').length,
      rawOutput,
      status: 'success',
    });
  } catch (error) {
    res.status(500).json({
      error: error.message,
      module,
      target,
      status: 'error',
      hint: 'Make sure metasploit-framework is installed. Install: apt install metasploit-framework or https://www.metasploit.com/',
    });
  }
});
