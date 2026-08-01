// ============================================================
// Impacket — Python tool scripts for SMB, WMI, Kerberos, etc.
// Executes: python3 <script>.py <args>
// ============================================================

import { Router } from 'express';
import { spawn } from 'child_process';
import { existsSync } from 'fs';
import { join } from 'path';

export const impacketRouter = Router();

const KNOWN_SCRIPTS = [
  'psexec.py', 'smbclient.py', 'wmiexec.py', 'GetNPUsers.py',
  'GetUserSPNs.py', 'secretsdump.py', 'mimikatz.py', 'ntlmrelayx.py',
  'smbserver.py', 'lookupsid.py', 'GetTGT.py', 'GetST.py', 'addcomputer.py',
];

function runImpacket(script, args) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    // Try python3 <script> first; if the script isn't on PATH, try common install dirs.
    const proc = spawn('python3', [script, ...args], { timeout: 300000, shell: true });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      resolve({ stdout, stderr, code });
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to run impacket script ${script}: ${err.message}`));
    });
  });
}

function resolveScript(script) {
  if (existsSync(script)) return script;
  const candidates = [
    join('impacket', script),
    join('usr', 'share', 'doc', 'python3-impacket', 'examples', script),
    join('usr', 'share', 'impacket', 'examples', script),
  ];
  for (const c of candidates) {
    if (existsSync(c)) return c;
  }
  return script;
}

impacketRouter.post('/', async (req, res) => {
  const { script, args } = req.body;

  if (!script) {
    return res.status(400).json({ error: '"script" is required (e.g. psexec.py, secretsdump.py).' });
  }

  const scriptName = script.endsWith('.py') ? script : `${script}.py`;
  if (!KNOWN_SCRIPTS.includes(scriptName)) {
    return res.status(400).json({ error: `Unknown impacket script "${scriptName}". Known scripts: ${KNOWN_SCRIPTS.join(', ')}` });
  }

  const scriptPath = resolveScript(scriptName);
  const scriptArgs = Array.isArray(args) ? args.map(String) : [];

  const startTime = new Date().toISOString();

  try {
    console.log(`[Impacket] Running: python3 ${scriptPath} ${scriptArgs.join(' ')}`);

    const { stdout, stderr } = await runImpacket(scriptPath, scriptArgs);
    const endTime = new Date().toISOString();

    const rawOutput = `$ python3 ${scriptPath} ${scriptArgs.join(' ')}\n\n${stdout}${stderr ? '\n\nStderr:\n' + stderr : ''}`;

    res.json({
      script: scriptName,
      command: `python3 ${scriptPath} ${scriptArgs.join(' ')}`,
      startTime,
      endTime,
      stdout,
      rawOutput,
      status: 'success',
    });
  } catch (error) {
    res.status(500).json({
      error: error.message,
      script: scriptName,
      status: 'error',
      hint: 'Make sure impacket-scripts is installed. Install: apt install impacket-scripts or pip install impacket',
    });
  }
});
