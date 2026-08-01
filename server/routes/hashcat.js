// ============================================================
// Hashcat — GPU/CPU password cracking
// Executes: hashcat -m <mode> -a 0 <hashfile> <wordlist> --show
// ============================================================

import { Router } from 'express';
import { spawn } from 'child_process';
import { writeFileSync, unlinkSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { randomUUID } from 'crypto';

export const hashcatRouter = Router();

function runHashcat(args) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn('hashcat', args, { timeout: 600000 });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      resolve({ stdout, stderr, code });
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to run hashcat: ${err.message}. Is hashcat installed?`));
    });
  });
}

hashcatRouter.post('/', async (req, res) => {
  const { hashes, wordlist, mode, showMode, extraArgs } = req.body;

  if (!hashes || !wordlist) {
    return res.status(400).json({ error: 'Both "hashes" (one per line) and a "wordlist" path are required.' });
  }

  const hashFile = join(tmpdir(), `hashcat_${randomUUID()}.txt`);
  writeFileSync(hashFile, hashes, 'utf8');

  const args = ['-m', String(mode || 0), '-a', '0', hashFile, wordlist, '--force', '--quiet'];
  if (extraArgs) args.push(...extraArgs.split(' ').filter(Boolean));

  const startTime = new Date().toISOString();

  try {
    console.log(`[Hashcat] Running: hashcat -m ${mode || 0} -a 0 ${hashFile} ${wordlist}`);

    const first = await runHashcat(args);
    const cracked = [];

    // If not showMode, run --show to display already-cracked hashes
    if (showMode !== false && (first.code === 0 || first.stdout.includes('Cracked'))) {
      const show = await runHashcat(['-m', String(mode || 0), hashFile, '--show', '--force', '--quiet']);
      show.stdout.split('\n').forEach((line) => {
        const m = line.trim().match(/^([^:]+):([^:]+)$/);
        if (m) cracked.push({ hash: m[1], plaintext: m[2] });
      });
    }

    const endTime = new Date().toISOString();

    // cleanup
    try { unlinkSync(hashFile); } catch { /* best effort */ }

    const rawOutput = `$ hashcat -m ${mode || 0} -a 0 <hashfile> ${wordlist}\n\nCracked ${cracked.length} hash(es):\n\n` +
      cracked.map((c) => `  ${c.hash} : ${c.plaintext}`).join('\n') +
      (cracked.length === 0 ? '  (none cracked with this wordlist)' : '') +
      (first.stdout ? '\n\n--- Output ---\n' + first.stdout : '') +
      (first.stderr ? '\n\nStderr:\n' + first.stderr : '');

    res.json({
      command: `hashcat -m ${mode || 0} -a 0 <hashfile> ${wordlist}`,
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
      hint: 'Make sure hashcat is installed. Install: apt install hashcat or https://hashcat.net/hashcat/',
    });
  }
});
