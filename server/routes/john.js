// ============================================================
// John the Ripper — password cracking
// Executes: john <hashfile> --wordlist=<wordlist> --show
// ============================================================

import { Router } from 'express';
import { spawn } from 'child_process';
import { writeFileSync, unlinkSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { randomUUID } from 'crypto';

export const johnRouter = Router();

function runJohn(args) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn('john', args, { timeout: 600000 });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      resolve({ stdout, stderr, code });
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to run john: ${err.message}. Is john installed?`));
    });
  });
}

johnRouter.post('/', async (req, res) => {
  const { hashes, wordlist, format, extraArgs } = req.body;

  if (!hashes) {
    return res.status(400).json({ error: '"hashes" (one per line) is required.' });
  }

  const hashFile = join(tmpdir(), `john_${randomUUID()}.txt`);
  writeFileSync(hashFile, hashes, 'utf8');

  const args = [hashFile, '--pot=' + join(tmpdir(), `john_${randomUUID()}.pot`)];
  if (wordlist) args.push(`--wordlist=${wordlist}`);
  if (format) args.push(`--format=${format}`);
  if (extraArgs) args.push(...extraArgs.split(' ').filter(Boolean));

  const startTime = new Date().toISOString();

  try {
    console.log(`[John] Running: john ${hashFile}${wordlist ? ` --wordlist=${wordlist}` : ''}`);

    await runJohn(args);
    const show = await runJohn([hashFile, '--show', '--pot=' + args.find((a) => a.startsWith('--pot=')).split('=')[1]]);

    const cracked = [];
    show.stdout.split('\n').forEach((line) => {
      const m = line.trim().match(/^(.+?):([^:]+)$/);
      if (m) cracked.push({ user: m[1], password: m[2] });
    });

    const endTime = new Date().toISOString();

    try { unlinkSync(hashFile); } catch { /* best effort */ }

    const rawOutput = `$ john ${hashFile}${wordlist ? ` --wordlist=${wordlist}` : ''}\n\nCracked ${cracked.length} account(s):\n\n` +
      cracked.map((c) => `  ${c.user} : ${c.password}`).join('\n') +
      (cracked.length === 0 ? '  (none cracked with this wordlist)' : '') +
      '\n\n--- Show output ---\n' + show.stdout;

    res.json({
      command: `john <hashfile>${wordlist ? ` --wordlist=${wordlist}` : ''}`,
      startTime,
      endTime,
      cracked,
      crackedCount: cracked.length,
      rawOutput,
      status: 'success',
    });
  } catch (error) {
    try { unlinkSync(hashFile); } catch { /* best effort */ }
    res.status(500).json({
      error: error.message,
      status: 'error',
      hint: 'Make sure john is installed. Install: apt install john or https://www.openwall.com/john/',
    });
  }
});
