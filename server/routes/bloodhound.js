// ============================================================
// BloodHound — Active Directory attack path visualization
// Uses the SharpHound collector (requires neo4j + bloodhound UI)
// ============================================================

import { Router } from 'express';
import { spawn } from 'child_process';

export const bloodhoundRouter = Router();

function runCollector(args) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn('sharphound', args, { timeout: 600000, shell: true });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      resolve({ stdout, stderr, code });
    });

    proc.on('error', (err) => {
      reject(new Error(`SharpHound collector not available: ${err.message}`));
    });
  });
}

bloodhoundRouter.post('/', async (req, res) => {
  const { collectionMethod, domain, outputDir } = req.body;

  const startTime = new Date().toISOString();

  // SharpHound is a Windows binary; BloodHound requires neo4j running.
  // On Linux, the recommended approach is running the collector on a Windows host.
  try {
    const args = ['-c', collectionMethod || 'All'];
    if (domain) args.push('-d', domain);
    if (outputDir) args.push('--outputdirectory', outputDir);
    args.push('--outputprefix', 'redteam_', '--zipfilename', 'redteam.zip', '--nozip');

    console.log(`[BloodHound] Running: sharphound ${args.join(' ')}`);

    const { stdout, stderr } = await runCollector(args);
    const endTime = new Date().toISOString();

    const zipMatch = stdout.match(/Finished!\s+Your output is:\s+(.+\.zip)/i);
    const zipPath = zipMatch ? zipMatch[1] : null;

    const rawOutput = `$ sharphound ${args.join(' ')}\n\n${stdout}${stderr ? '\n\nStderr:\n' + stderr : ''}`;

    res.json({
      domain: domain || 'unknown',
      command: `sharphound ${args.join(' ')}`,
      startTime,
      endTime,
      zipPath,
      rawOutput,
      status: 'success',
      notice: zipPath
        ? `Collection complete. Import "${zipPath}" into the BloodHound UI (with neo4j running) to visualize attack paths.`
        : 'Collection finished. Import the generated zip into the BloodHound UI.',
    });
  } catch (error) {
    res.status(500).json({
      error: error.message,
      status: 'error',
      hint: 'BloodHound requires: (1) neo4j running, (2) the BloodHound UI, and (3) the SharpHound collector on a Windows host in the target domain. See https://github.com/BloodHoundAD/BloodHound',
    });
  }
});
