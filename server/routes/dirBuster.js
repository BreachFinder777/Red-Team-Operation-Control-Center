// ============================================================
// Directory Buster — runs REAL gobuster or dirb
// Falls back to custom HTTP probing if neither is installed
// ============================================================

import { Router } from 'express';
import { spawn } from 'child_process';
import axios from 'axios';

export const dirBusterRouter = Router();

function runTool(command, args) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn(command, args, { timeout: 300000, shell: true });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      resolve({ stdout, stderr, code });
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to run ${command}: ${err.message}`));
    });
  });
}

// Fallback: probe common paths with HTTP requests if no tool available
const COMMON_PATHS = [
  '/admin', '/login', '/wp-admin', '/wp-login.php', '/phpmyadmin',
  '/.env', '/.git/config', '/.git/HEAD', '/.htaccess', '/.htpasswd',
  '/phpinfo.php', '/server-status', '/server-info',
  '/backup', '/backup.zip', '/backup.sql',
  '/api', '/api/v1', '/swagger', '/graphql',
  '/robots.txt', '/sitemap.xml', '/security.txt',
  '/uploads', '/wp-content', '/wp-includes',
  '/console', '/debug', '/test',
];

async function fallbackProbe(baseUrl) {
  const results = [];
  for (const path of COMMON_PATHS) {
    try {
      const resp = await axios.get(`${baseUrl}${path}`, {
        timeout: 5000,
        maxRedirects: 3,
        validateStatus: () => true,
        headers: { 'User-Agent': 'RedTeam-Scanner/1.0' },
      });
      results.push({
        path,
        statusCode: resp.status,
        size: resp.headers['content-length'] || String(resp.data || '').length,
      });
    } catch {
      results.push({ path, statusCode: 0, size: 0 });
    }
  }
  return results;
}

dirBusterRouter.post('/', async (req, res) => {
  const { target, wordlist, extensions, threads, extraArgs } = req.body;

  if (!target) {
    return res.status(400).json({ error: 'Target URL is required.' });
  }

  const url = target.startsWith('http') ? target : `https://${target}`;
  const startTime = new Date().toISOString();
  let toolUsed = 'unknown';

  try {
    let rawOutput = '';
    let results = [];

    // Try gobuster first
    try {
      const args = ['dir', '-u', url, '-q'];
      if (wordlist) {
        args.push('-w', wordlist);
      } else {
        // Try common wordlist locations
        args.push('-w', '/usr/share/wordlists/dirb/common.txt');
      }
      if (extensions) args.push('-x', extensions);
      if (threads) args.push('-t', String(threads));
      if (extraArgs) args.push(...extraArgs.split(' ').filter(Boolean));

      console.log(`[DirBuster] Trying gobuster: gobuster ${args.join(' ')}`);
      const { stdout, stderr } = await runTool('gobuster', args);
      toolUsed = 'gobuster';
      rawOutput = `$ gobuster ${args.join(' ')}\n\n${stdout}${stderr ? '\nStderr:\n' + stderr : ''}`;

      // Parse gobuster output
      stdout.split('\n').forEach((line) => {
        const match = line.match(/^(\/\S+)\s+\(Status:\s*(\d+)\)\s+\[Size:\s*(\d+)\]/);
        if (match) {
          results.push({ path: match[1], statusCode: parseInt(match[2]), size: parseInt(match[3]) });
        }
      });
    } catch {
      // Try dirb
      try {
        const args = [url];
        if (wordlist) args.push(wordlist);
        if (extraArgs) args.push(...extraArgs.split(' ').filter(Boolean));

        console.log(`[DirBuster] Trying dirb: dirb ${args.join(' ')}`);
        const { stdout, stderr } = await runTool('dirb', args);
        toolUsed = 'dirb';
        rawOutput = `$ dirb ${args.join(' ')}\n\n${stdout}${stderr ? '\nStderr:\n' + stderr : ''}`;

        // Parse dirb output
        stdout.split('\n').forEach((line) => {
          const match = line.match(/^\+\s+(https?:\/\/\S+)\s+\(CODE:(\d+)\|SIZE:(\d+)\)/);
          if (match) {
            const parsedUrl = new URL(match[1]);
            results.push({ path: parsedUrl.pathname, statusCode: parseInt(match[2]), size: parseInt(match[3]) });
          }
        });
      } catch {
        // Fallback to HTTP probing
        console.log(`[DirBuster] No gobuster/dirb found, using HTTP probe fallback`);
        toolUsed = 'http-probe (install gobuster or dirb for better results)';
        const probeResults = await fallbackProbe(url);
        results = probeResults.filter((r) => r.statusCode > 0 && r.statusCode !== 404);
        rawOutput = `HTTP Probe Fallback (no gobuster/dirb found)\nTarget: ${url}\n\n`;
        results.forEach((r) => {
          rawOutput += `[${r.statusCode}] ${r.path} (Size: ${r.size})\n`;
        });
      }
    }

    const endTime = new Date().toISOString();
    const interesting = results.filter((r) => r.statusCode === 200 || r.statusCode === 301 || r.statusCode === 302 || r.statusCode === 403);

    res.json({
      target: url,
      toolUsed,
      startTime,
      endTime,
      results,
      interesting,
      totalFound: results.length,
      rawOutput,
      status: 'success',
    });
  } catch (error) {
    res.status(500).json({
      error: error.message,
      target: url,
      status: 'error',
    });
  }
});
