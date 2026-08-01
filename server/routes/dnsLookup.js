// ============================================================
// DNS Lookup — runs REAL dig or nslookup
// Falls back to Node.js dns module
// ============================================================

import { Router } from 'express';
import { spawn } from 'child_process';
import dns from 'dns';
import { promisify } from 'util';

export const dnsLookupRouter = Router();

const resolve4 = promisify(dns.resolve4);
const resolve6 = promisify(dns.resolve6);
const resolveMx = promisify(dns.resolveMx);
const resolveTxt = promisify(dns.resolveTxt);
const resolveNs = promisify(dns.resolveNs);
const resolveSoa = promisify(dns.resolveSoa);

function runDig(domain, recordType) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn('dig', [domain, recordType, '+noall', '+answer'], { timeout: 30000 });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => { resolve({ stdout, stderr, code }); });
    proc.on('error', () => { reject(new Error('dig not found')); });
  });
}

function runDigFull(domain) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn('dig', [domain, 'ANY', '+noall', '+answer'], { timeout: 30000 });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', () => { resolve({ stdout, stderr }); });
    proc.on('error', () => { reject(new Error('dig not found')); });
  });
}

async function safeResolve(fn, domain) {
  try { return await fn(domain); }
  catch { return null; }
}

async function fallbackDns(domain) {
  const results = {};
  results.A = await safeResolve(resolve4, domain);
  results.AAAA = await safeResolve(resolve6, domain);
  results.MX = await safeResolve(resolveMx, domain);
  results.TXT = await safeResolve(resolveTxt, domain);
  results.NS = await safeResolve(resolveNs, domain);
  results.SOA = await safeResolve(resolveSoa, domain);
  return results;
}

dnsLookupRouter.post('/', async (req, res) => {
  const { target, recordTypes } = req.body;

  if (!target) {
    return res.status(400).json({ error: 'Target domain is required.' });
  }

  const startTime = new Date().toISOString();
  let toolUsed = 'dig';

  try {
    console.log(`[DNS] Looking up ${target}`);
    let rawOutput = '';
    let records = {};

    try {
      // Try dig for each record type
      const types = recordTypes && recordTypes.length > 0
        ? recordTypes
        : ['A', 'AAAA', 'MX', 'NS', 'TXT', 'CNAME', 'SOA'];

      rawOutput = `$ dig ${target} ANY\n\n`;

      for (const type of types) {
        const { stdout } = await runDig(target, type);
        if (stdout.trim()) {
          records[type] = stdout.trim().split('\n').map((line) => {
            const parts = line.split(/\s+/);
            return { raw: line.trim(), value: parts.slice(4).join(' ') };
          });
          rawOutput += `; ${type} Records:\n${stdout}\n`;
        }
      }

      toolUsed = 'dig';
    } catch {
      // Fallback to Node.js dns
      console.log(`[DNS] dig not found, using Node.js dns module`);
      toolUsed = 'node-dns (install dig for better results)';
      const fallback = await fallbackDns(target);
      records = {};

      rawOutput = `DNS Lookup for ${target} (using Node.js dns)\n${'='.repeat(50)}\n\n`;

      if (fallback.A) { records.A = fallback.A.map((ip) => ({ value: ip })); rawOutput += `A Records:\n${fallback.A.map((ip) => `  ${ip}`).join('\n')}\n\n`; }
      if (fallback.AAAA) { records.AAAA = fallback.AAAA.map((ip) => ({ value: ip })); rawOutput += `AAAA Records:\n${fallback.AAAA.map((ip) => `  ${ip}`).join('\n')}\n\n`; }
      if (fallback.MX) { records.MX = fallback.MX.map((mx) => ({ value: `${mx.priority} ${mx.exchange}` })); rawOutput += `MX Records:\n${fallback.MX.map((mx) => `  ${mx.priority} ${mx.exchange}`).join('\n')}\n\n`; }
      if (fallback.NS) { records.NS = fallback.NS.map((ns) => ({ value: ns })); rawOutput += `NS Records:\n${fallback.NS.map((ns) => `  ${ns}`).join('\n')}\n\n`; }
      if (fallback.TXT) { records.TXT = fallback.TXT.map((t) => ({ value: t.join('') })); rawOutput += `TXT Records:\n${fallback.TXT.map((t) => `  ${t.join('')}`).join('\n')}\n\n`; }
      if (fallback.SOA) { records.SOA = [{ value: `${fallback.SOA.nsname} ${fallback.SOA.hostmaster} ${fallback.SOA.serial}` }]; rawOutput += `SOA: ${fallback.SOA.nsname} ${fallback.SOA.hostmaster}\n\n`; }
    }

    const endTime = new Date().toISOString();

    res.json({
      target,
      toolUsed,
      startTime,
      endTime,
      records,
      rawOutput,
      status: 'success',
    });
  } catch (error) {
    res.status(500).json({
      error: `DNS lookup failed: ${error.message}`,
      target,
      status: 'error',
    });
  }
});
