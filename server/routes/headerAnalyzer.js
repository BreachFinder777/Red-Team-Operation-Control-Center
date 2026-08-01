// ============================================================
// Real HTTP Header Security Analyzer
// ============================================================

import { Router } from 'express';
import axios from 'axios';

export const headerAnalyzerRouter = Router();

headerAnalyzerRouter.post('/', async (req, res) => {
  const { target, port, useSSL } = req.body;

  if (!target) {
    return res.status(400).json({ error: 'Target URL or hostname is required.' });
  }

  const startTime = new Date().toISOString();
  const protocol = useSSL !== false ? 'https' : 'http';
  const portSuffix = port && port !== 80 && port !== 443 ? `:${port}` : '';
  const url = target.startsWith('http') ? target : `${protocol}://${target}${portSuffix}`;

  try {
    const response = await axios.get(url, {
      timeout: 15000,
      maxRedirects: 5,
      validateStatus: () => true,
      headers: { 'User-Agent': 'RedTeam-Platform-Scanner/1.0' },
    });

    const headers = response.headers;
    const endTime = new Date().toISOString();

    const rawOutput = `HTTP Header Security Analysis for ${url}
Status Code: ${response.status}
Started: ${startTime}

Headers:
${Object.entries(headers).map(([k, v]) => `  ${k}: ${v}`).join('\n')}
`;

    res.json({
      url,
      statusCode: response.status,
      startTime,
      endTime,
      headers,
      rawOutput,
      status: 'success',
    });
  } catch (error) {
    res.status(500).json({
      error: `Header analysis failed: ${error.message}`,
      url,
      status: 'error',
    });
  }
});
