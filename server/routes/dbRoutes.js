// ============================================================
// DB Routes — REST API for persisting platform state to SQLite
// ============================================================

import express from 'express';
import { loadState, saveState, clearState, getDbInfo } from '../db.js';

export const dbRouter = express.Router();

// Get the full persisted state
dbRouter.get('/state', (_req, res) => {
  try {
    const state = loadState();
    res.json({ ok: true, state });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Save the full state (replace)
dbRouter.post('/state', (req, res) => {
  try {
    saveState(req.body?.state);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Wipe all data
dbRouter.delete('/state', (_req, res) => {
  try {
    clearState();
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Database info + record counts
dbRouter.get('/info', (_req, res) => {
  try {
    res.json({ ok: true, db: getDbInfo() });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

export default dbRouter;
