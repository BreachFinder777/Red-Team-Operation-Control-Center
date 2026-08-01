// ============================================================
// Hydra — runs REAL hydra
// Executes: hydra -L <users> -P <pass> <target> <service>
// ============================================================

import { Router } from 'express';
import { spawn } from 'child_process';
import { writeFileSync, mkdtempSync, unlinkSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';

export const hydraRouter = Router();

function runHydra(args) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn('hydra', args, {
      timeout: 600000, // 10 min max
    });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      resolve({ stdout, stderr, code });
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to run hydra: ${err.message}. Is hydra installed?`));
    });
  });
}

hydraRouter.post('/', async (req, res) => {
  const { target, service, port, userList, passList, username, password, threads, extraArgs } = req.body;

  if (!target || !service) {
    return res.status(400).json({ error: 'Target and service (ssh, ftp, http-get, etc.) are required.' });
  }

  const tempFiles = [];

  try {
    const args = [];

    // Handle user input — either a single username or a list
    if (userList && Array.isArray(userList) && userList.length > 0) {
      const tempDir = mkdtempSync(join(tmpdir(), 'hydra-'));
      const userFile = join(tempDir, 'users.txt');
      writeFileSync(userFile, userList.join('\n'));
      args.push('-L', userFile);
      tempFiles.push(userFile);
    } else if (username) {
      args.push('-l', username);
    }

    // Handle password input — either a single password or a list
    if (passList && Array.isArray(passList) && passList.length > 0) {
      const tempDir = mkdtempSync(join(tmpdir(), 'hydra-'));
      const passFile = join(tempDir, 'passwords.txt');
      writeFileSync(passFile, passList.join('\n'));
      args.push('-P', passFile);
      tempFiles.push(passFile);
    } else if (password) {
      args.push('-p', password);
    }

    if (port) args.push('-s', String(port));
    if (threads) args.push('-t', String(threads));

    // Extra args from user
    if (extraArgs) {
      args.push(...extraArgs.split(' ').filter(Boolean));
    }

    // Target and service
    args.push(target, service);

    const startTime = new Date().toISOString();
    console.log(`[Hydra] Running: hydra ${args.map((a) => a.includes('/') ? '<file>' : a).join(' ')}`);

    const { stdout, stderr, code } = await runHydra(args);
    const endTime = new Date().toISOString();

    // Parse hydra output for found credentials
    const credentials = [];
    const lines = stdout.split('\n');

    lines.forEach((line) => {
      // Hydra outputs found creds like: [22][ssh] host: 10.0.0.1   login: admin   password: admin123
      const match = line.match(/login:\s*(\S+)\s+password:\s*(\S+)/);
      if (match) {
        credentials.push({ username: match[1], password: match[2] });
      }
    });

    const rawOutput = `$ hydra ${args.map((a) => a.includes('/') ? '<file>' : a).join(' ')}\n\n${stdout}${stderr ? '\n\nStderr:\n' + stderr : ''}`;

    res.json({
      target,
      service,
      command: `hydra [args] ${target} ${service}`,
      startTime,
      endTime,
      credentials,
      credentialsFound: credentials.length,
      exitCode: code,
      rawOutput,
      status: 'success',
    });
  } catch (error) {
    res.status(500).json({
      error: error.message,
      target,
      status: 'error',
      hint: 'Make sure hydra is installed. On Kali: apt install hydra. On others: https://github.com/vanhauser-thc/thc-hydra',
    });
  } finally {
    // Clean up temp files
    tempFiles.forEach((f) => { try { unlinkSync(f); } catch {} });
  }
});
