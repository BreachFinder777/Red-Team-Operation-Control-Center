// ============================================================
// Subdomain Enumeration — runs REAL subfinder
// Falls back to crt.sh API if subfinder is not installed
// ============================================================

import { Router } from 'express';
import { spawn } from 'child_process';
import axios from 'axios';

export const subdomainRouter = Router();

function runSubfinder(domain, extraArgs = '') {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const args = ['-d', domain, '-silent'];
    if (extraArgs) args.push(...extraArgs.split(' ').filter(Boolean));

    const proc = spawn('subfinder', args, { timeout: 120000 });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      resolve({ stdout, stderr, code });
    });

    proc.on('error', () => {
      reject(new Error('subfinder not found'));
    });
  });
}

async function fallbackCrtSh(domain) {
  const response = await axios.get(
    `https://crt.sh/?q=%25.${encodeURIComponent(domain)}&output=json`,
    { timeout: 30000 }
  );

  if (!Array.isArray(response.data)) return [];

  const subdomains = new Set();
  response.data.forEach((entry) => {
    const names = entry.name_value.split('\n');
    names.forEach((name) => {
      const clean = name.trim().toLowerCase().replace(/^\*\./, '');
      if (clean.endsWith(domain) && clean !== domain) {
        subdomains.add(clean);
      }
    });
  });

  return Array.from(subdomains).sort();
}

subdomainRouter.post('/', async (req, res) => {
  const { domain, extraArgs } = req.body;

  if (!domain) {
    return res.status(400).json({ error: 'Domain is required.' });
  }

  const startTime = new Date().toISOString();
  let source = 'subfinder';

  try {
    console.log(`[Subdomain] Enumerating subdomains for ${domain}`);

    let subdomains = [];

    try {
      // Try real subfinder first
      const { stdout } = await runSubfinder(domain, extraArgs);
      subdomains = stdout.split('\n').map((s) => s.trim()).filter(Boolean);
      source = 'subfinder';
      console.log(`[Subdomain] subfinder found ${subdomains.length} subdomains`);
    } catch {
      // Fallback to crt.sh
      console.log(`[Subdomain] subfinder not available, falling back to crt.sh`);
      subdomains = await fallbackCrtSh(domain);
      source = 'crt.sh (subfinder not installed)';
    }

    const endTime = new Date().toISOString();

    const rawOutput = `Subdomain Enumeration for ${domain}
${'='.repeat(60)}
Source: ${source}
Started: ${startTime}
Completed: ${endTime}

Found ${subdomains.length} subdomains:

${subdomains.map((s) => `  ${s}`).join('\n') || '  (none found)'}
`;

    res.json({
      domain,
      source,
      startTime,
      endTime,
      subdomains,
      totalFound: subdomains.length,
      rawOutput,
      status: 'success',
    });
  } catch (error) {
    res.status(500).json({
      error: `Subdomain enumeration failed: ${error.message}`,
      domain,
      status: 'error',
    });
  }
});
