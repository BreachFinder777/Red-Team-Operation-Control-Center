// ============================================================
// Tool runner helpers — resolve a tool to either a native binary
// on PATH or an equivalent Docker image, and execute it.
// ============================================================

import { execSync, spawn } from 'child_process';

// ── Detection ──
export function which(name) {
  try {
    const cmd = process.platform === 'win32' ? 'where' : 'which';
    execSync(`${cmd} ${name}`, { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

export function dockerAvailable() {
  try {
    execSync('docker --version', { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

export function dockerImagePresent(image) {
  try {
    execSync(`docker image inspect ${image} >/dev/null 2>&1`, { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

// True when the image is present locally (pulled) or pullable.
export function dockerImageAvailable(image) {
  if (!dockerAvailable()) return false;
  if (dockerImagePresent(image)) return true;
  try {
    execSync(`docker image pull ${image}`, { stdio: 'pipe', timeout: 120000 });
    return true;
  } catch {
    return false;
  }
}

// ── Resolution ──
// Returns { binary, args, viaDocker } or null when nothing is available.
export function resolveTool({ binary, image, imageArgs = [], noTty = true }) {
  if (which(binary)) return { binary, args: [], viaDocker: false };

  if (dockerImageAvailable(image)) {
    const prefix = ['run', '--rm'];
    if (noTty) prefix.push('--tty=false', '--interactive=false');
    prefix.push(image, ...imageArgs);
    return { binary: 'docker', args: prefix, viaDocker: true };
  }

  return null;
}

// ── Execution ──
export function runTool(resolved, toolArgs, options = {}) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn(resolved.binary, [...resolved.args, ...toolArgs], {
      timeout: options.timeout || 300000,
      ...options.spawn,
    });

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      if (code === 0 || stdout.trim().length > 0) {
        resolve({ stdout, stderr, code });
      } else {
        reject(new Error(stderr || `${resolved.binary} exited with code ${code}`));
      }
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to run ${resolved.binary}: ${err.message}`));
    });
  });
}
