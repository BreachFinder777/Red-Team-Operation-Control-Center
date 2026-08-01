// ============================================================
// Technology Detection — runs REAL whatweb
// Falls back to HTTP header analysis if whatweb not installed
// ============================================================

import { Router } from 'express';
import { spawn } from 'child_process';
import axios from 'axios';

export const techDetectRouter = Router();

function runWhatWeb(target) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn('whatweb', [target, '--log-json=-', '-q'], { timeout: 60000, shell: true });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => { resolve({ stdout, stderr, code }); });
    proc.on('error', (err) => { reject(new Error(`whatweb not found: ${err.message}`)); });
  });
}

// Fingerprint tech from headers when whatweb is not available
async function fallbackTechDetect(url) {
  const response = await axios.get(url, {
    timeout: 15000,
    maxRedirects: 5,
    validateStatus: () => true,
    headers: { 'User-Agent': 'RedTeam-Scanner/1.0' },
  });

  const headers = response.headers;
  const body = typeof response.data === 'string' ? response.data.substring(0, 5000) : '';
  const techs = [];

  // Server
  if (headers['server']) techs.push({ name: 'Server', value: headers['server'], category: 'Web Server' });

  // Powered-By
  if (headers['x-powered-by']) techs.push({ name: 'X-Powered-By', value: headers['x-powered-by'], category: 'Framework' });

  // Common tech fingerprints in HTML
  if (body.includes('wp-content') || body.includes('wp-includes')) techs.push({ name: 'WordPress', value: 'detected', category: 'CMS' });
  if (body.includes('Joomla')) techs.push({ name: 'Joomla', value: 'detected', category: 'CMS' });
  if (body.includes('Drupal')) techs.push({ name: 'Drupal', value: 'detected', category: 'CMS' });
  if (body.includes('react') || body.includes('__NEXT_DATA__')) techs.push({ name: 'React', value: 'detected', category: 'JS Framework' });
  if (body.includes('ng-') || body.includes('angular')) techs.push({ name: 'Angular', value: 'detected', category: 'JS Framework' });
  if (body.includes('vue') || body.includes('__vue__')) techs.push({ name: 'Vue.js', value: 'detected', category: 'JS Framework' });
  if (body.includes('jQuery') || body.includes('jquery')) techs.push({ name: 'jQuery', value: 'detected', category: 'JS Library' });
  if (body.includes('bootstrap')) techs.push({ name: 'Bootstrap', value: 'detected', category: 'CSS Framework' });
  if (body.includes('laravel') || headers['set-cookie']?.includes('laravel')) techs.push({ name: 'Laravel', value: 'detected', category: 'Framework' });

  // Headers-based detection
  if (headers['x-aspnet-version']) techs.push({ name: 'ASP.NET', value: headers['x-aspnet-version'], category: 'Framework' });
  if (headers['x-drupal-cache']) techs.push({ name: 'Drupal', value: 'detected', category: 'CMS' });
  if (headers['x-generator']) techs.push({ name: 'Generator', value: headers['x-generator'], category: 'CMS' });

  return { techs, statusCode: response.status };
}

techDetectRouter.post('/', async (req, res) => {
  const { target } = req.body;

  if (!target) {
    return res.status(400).json({ error: 'Target URL is required.' });
  }

  const url = target.startsWith('http') ? target : `https://${target}`;
  const startTime = new Date().toISOString();
  let toolUsed = 'whatweb';

  try {
    console.log(`[TechDetect] Scanning ${url}`);
    let techs = [];
    let rawOutput = '';

    try {
      const { stdout, stderr } = await runWhatWeb(url);
      toolUsed = 'whatweb';
      rawOutput = `$ whatweb ${url}\n\n${stdout}${stderr ? '\nStderr:\n' + stderr : ''}`;

      // Parse whatweb JSON output
      try {
        const jsonLines = stdout.trim().split('\n').filter(Boolean);
        for (const line of jsonLines) {
          const data = JSON.parse(line);
          if (data.plugins) {
            Object.entries(data.plugins).forEach(([name, info]) => {
              techs.push({
                name,
                value: (info.string || info.version || ['detected']).join(', '),
                category: 'detected',
              });
            });
          }
        }
      } catch {
        // If JSON parsing fails, just use raw output
        rawOutput = `$ whatweb ${url}\n\n${stdout}`;
      }
    } catch {
      // Fallback to header-based detection
      console.log(`[TechDetect] whatweb not found, using header analysis`);
      toolUsed = 'header-analysis (install whatweb for better results)';
      const result = await fallbackTechDetect(url);
      techs = result.techs;
      rawOutput = `Technology Detection for ${url} (via header analysis)\n${'='.repeat(50)}\n\n`;
      techs.forEach((t) => { rawOutput += `  ${t.category}: ${t.name} = ${t.value}\n`; });
    }

    const endTime = new Date().toISOString();

    res.json({
      target: url,
      toolUsed,
      startTime,
      endTime,
      technologies: techs,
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
