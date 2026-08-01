// ============================================================
// theHarvester — OSINT for emails, subdomains, hosts
// Executes: theHarvester -d <domain> -b <sources> -l <limit>
// ============================================================

import { Router } from 'express';
import { spawn } from 'child_process';

export const theHarvesterRouter = Router();

function runTheHarvester(args) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn('theHarvester', args, { timeout: 300000 });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      if (code === 0 || stdout.trim().length > 0) {
        resolve({ stdout, stderr, code });
      } else {
        reject(new Error(stderr || `theHarvester exited with code ${code}`));
      }
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to run theHarvester: ${err.message}. Is theHarvester installed?`));
    });
  });
}

theHarvesterRouter.post('/', async (req, res) => {
  const { domain, sources, limit, extraArgs } = req.body;

  if (!domain) {
    return res.status(400).json({ error: 'Target domain is required.' });
  }

  const args = ['-d', domain];
  if (sources) args.push('-b', sources);
  else args.push('-b', 'all');
  if (limit) args.push('-l', String(limit));
  if (extraArgs) args.push(...extraArgs.split(' ').filter(Boolean));

  const startTime = new Date().toISOString();

  try {
    console.log(`[theHarvester] Running: theHarvester ${args.join(' ')}`);

    const { stdout, stderr } = await runTheHarvester(args);
    const endTime = new Date().toISOString();

    // Parse sections
    const emails = [];
    const hosts = [];
    const lines = stdout.split('\n');

    let section = '';
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (/^[*]+\s*$/.test(line) || line.length === 0) continue;

      if (/emails\s*$/i.test(line)) section = 'emails';
      else if (/hosts?\s*$/i.test(line)) section = 'hosts';
      else if (/nameservers|linkedin|shodan|people|interesting/i.test(line)) section = 'other';

      if (section === 'emails' && /^\S+@\S+\.\S+$/.test(line)) emails.push(line);
      else if (section === 'hosts' && /^\S+\.\S+/.test(line) && !/^[a-z]{3,}:/.test(line)) hosts.push(line);
    }

    const rawOutput = `$ theHarvester ${args.join(' ')}\n\n${stdout}${stderr ? '\n\nStderr:\n' + stderr : ''}`;

    res.json({
      domain,
      command: `theHarvester ${args.join(' ')}`,
      startTime,
      endTime,
      emails,
      hosts,
      emailCount: emails.length,
      hostCount: hosts.length,
      rawOutput,
      status: 'success',
    });
  } catch (error) {
    res.status(500).json({
      error: error.message,
      domain,
      command: `theHarvester ${args.join(' ')}`,
      status: 'error',
      hint: 'Make sure theHarvester is installed. Install: pip install theHarvester',
    });
  }
});
