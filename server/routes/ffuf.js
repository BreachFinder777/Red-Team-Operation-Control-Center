// ============================================================
// ffuf — fast web fuzzer
// Executes: ffuf -u <url>/FUZZ -w <wordlist> -mc <codes> -o -
// ============================================================

import { Router } from 'express';
import { spawn } from 'child_process';

export const ffufRouter = Router();

function runFfuf(args) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn('ffuf', args, { timeout: 300000 });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      if (code === 0 || stdout.trim().length > 0) {
        resolve({ stdout, stderr, code });
      } else {
        reject(new Error(stderr || `ffuf exited with code ${code}`));
      }
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to run ffuf: ${err.message}. Is ffuf installed?`));
    });
  });
}

ffufRouter.post('/', async (req, res) => {
  const { target, wordlist, extensions, threads, matchCodes, extraArgs } = req.body;

  if (!target) {
    return res.status(400).json({ error: 'Target URL is required.' });
  }

  const url = target.startsWith('http') ? target : `https://${target}`;
  const baseUrl = url.endsWith('/') ? url.slice(0, -1) : url;

  const args = ['-u', `${baseUrl}/FUZZ`, '-o', '-', '-of', 'json'];
  if (wordlist) args.push('-w', wordlist);
  else args.push('-w', '/usr/share/wordlists/dirb/common.txt');
  if (extensions) args.push('-e', extensions);
  if (threads) args.push('-t', String(threads));
  if (matchCodes) args.push('-mc', matchCodes);

  if (extraArgs) args.push(...extraArgs.split(' ').filter(Boolean));

  const startTime = new Date().toISOString();

  try {
    console.log(`[FFUF] Running: ffuf -u ${baseUrl}/FUZZ`);

    const { stdout, stderr } = await runFfuf(args);
    const endTime = new Date().toISOString();

    // ffuf -of json outputs a JSON document on stdout
    let results = [];
    try {
      const parsed = JSON.parse(stdout.trim());
      results = (parsed.results || []).map((r) => ({
        path: r.input?.FUZZ || r.url || '',
        statusCode: r.status,
        size: r.length,
        words: r.words,
        lines: r.lines,
        host: r.host,
      }));
    } catch {
      // Fallback: parse text table if JSON not produced
      stdout.split('\n').forEach((line) => {
        const m = line.match(/^\s*(\S+)\s+\[Status:\s*(\d+),.*Size:\s*(\d+)/);
        if (m) results.push({ path: m[1], statusCode: parseInt(m[2]), size: parseInt(m[3]) });
      });
    }

    const interesting = results.filter((r) => r.statusCode === 200 || r.statusCode === 301 || r.statusCode === 302 || r.statusCode === 403);

    const rawOutput = `$ ffuf ${args.join(' ')}\n\n${stdout}${stderr ? '\n\nStderr:\n' + stderr : ''}`;

    res.json({
      target: baseUrl,
      command: `ffuf ${args.join(' ')}`,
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
      target: baseUrl,
      command: `ffuf ${args.join(' ')}`,
      status: 'error',
      hint: 'Make sure ffuf is installed. Install: go install github.com/ffuf/ffuf/v2@latest',
    });
  }
});
