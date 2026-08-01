// ============================================================
// Wordlist Upload Route
// Receives a wordlist file (base64 JSON) from the frontend and
// stores it on the backend host so tools (gobuster, dirb, ffuf,
// hashcat, john) can read it via an absolute path.
// ============================================================

import { Router } from 'express';
import { mkdirSync, writeFileSync, existsSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.REDTEAM_DATA_DIR || join(__dirname, '..', '..', 'data');
const WORDLIST_DIR = join(DATA_DIR, 'wordlists');

export const wordlistRouter = Router();

wordlistRouter.post('/', (req, res) => {
  const { name, data } = req.body;

  if (!name || typeof data !== 'string' || data.length === 0) {
    return res.status(400).json({ error: '"name" (string) and "data" (base64 content) are required.' });
  }

  try {
    mkdirSync(WORDLIST_DIR, { recursive: true });
    const safeName = name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
    const filePath = join(WORDLIST_DIR, `${Date.now()}_${randomUUID().slice(0, 8)}_${safeName}`);
    writeFileSync(filePath, Buffer.from(data, 'base64'));

    console.log(`[Wordlist] Stored "${name}" → ${filePath}`);
    res.json({ ok: true, path: filePath, name: safeName });
  } catch (err) {
    console.error('[Wordlist] Upload failed:', err.message);
    res.status(500).json({ ok: false, error: err.message });
  }
});

wordlistRouter.get('/', (_req, res) => {
  if (!existsSync(WORDLIST_DIR)) {
    return res.json({ ok: true, wordlists: [] });
  }
  const { readdirSync, statSync } = require('fs');
  const files = readdirSync(WORDLIST_DIR).map((f) => join(WORDLIST_DIR, f));
  res.json({
    ok: true,
    wordlists: files
      .filter((f) => statSync(f).isFile())
      .map((f) => ({ path: f, name: f.split(/[\\/]/).pop() })),
  });
});

export default wordlistRouter;
