// ============================================================
// Port Scanner — runs REAL nmap
// Executes: nmap -sV -oX - <target>
// Parses the XML output into structured data
// ============================================================

import { Router } from 'express';
import { spawn } from 'child_process';
import { XMLParser } from 'fast-xml-parser';

export const portScanRouter = Router();

function runNmap(args) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn('nmap', args, { timeout: 300000 }); // 5 min timeout

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      if (code === 0 || stdout.includes('</nmaprun>')) {
        resolve({ stdout, stderr, code });
      } else {
        reject(new Error(stderr || `nmap exited with code ${code}`));
      }
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to run nmap: ${err.message}. Is nmap installed?`));
    });
  });
}

function parseNmapXml(xml) {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    isArray: (name) => ['host', 'port', 'script'].includes(name),
  });

  const result = parser.parse(xml);
  const nmaprun = result.nmaprun;
  if (!nmaprun) return { hosts: [], rawArgs: '', scanInfo: '' };

  const hosts = [];
  const hostList = nmaprun.host || [];

  for (const host of (Array.isArray(hostList) ? hostList : [hostList])) {
    const addresses = Array.isArray(host.address) ? host.address : [host.address];
    const ip = addresses.find((a) => a?.['@_addrtype'] === 'ipv4')?.['@_addr'] || '';
    const mac = addresses.find((a) => a?.['@_addrtype'] === 'mac')?.['@_addr'] || '';
    const hostname = host.hostnames?.hostname?.['@_name'] || '';
    const state = host.status?.['@_state'] || 'unknown';

    const ports = [];
    const portList = host.ports?.port || [];

    for (const port of (Array.isArray(portList) ? portList : [portList])) {
      if (!port) continue;
      ports.push({
        port: parseInt(port['@_portid']),
        protocol: port['@_protocol'] || 'tcp',
        state: port.state?.['@_state'] || 'unknown',
        service: port.service?.['@_name'] || 'unknown',
        version: [
          port.service?.['@_product'] || '',
          port.service?.['@_version'] || '',
        ].filter(Boolean).join(' ') || '',
        extraInfo: port.service?.['@_extrainfo'] || '',
      });
    }

    // OS detection
    const os = host.os?.osmatch?.['@_name'] || '';

    hosts.push({ ip, mac, hostname, state, ports, os });
  }

  return {
    hosts,
    rawArgs: nmaprun['@_args'] || '',
    scanInfo: nmaprun.scaninfo,
    runStats: nmaprun.runstats,
  };
}

portScanRouter.post('/', async (req, res) => {
  const { target, scanType, portRange, timing, extraArgs } = req.body;

  if (!target) {
    return res.status(400).json({ error: 'Target IP or hostname is required.' });
  }

  // Build nmap arguments
  const args = [];

  // Scan type
  switch (scanType) {
    case 'syn': args.push('-sS'); break;
    case 'tcp': args.push('-sT'); break;
    case 'udp': args.push('-sU'); break;
    case 'version': args.push('-sV'); break;
    case 'aggressive': args.push('-A'); break;
    default: args.push('-sV'); // default to version detection
  }

  // Port range
  if (portRange && portRange !== 'default') {
    args.push('-p', portRange);
  }

  // Timing
  if (timing) {
    args.push(timing); // e.g., -T4
  }

  // Extra args from user (split by space)
  if (extraArgs) {
    args.push(...extraArgs.split(' ').filter(Boolean));
  }

  // XML output to stdout
  args.push('-oX', '-');

  // Target
  args.push(target);

  const startTime = new Date().toISOString();

  try {
    console.log(`[Nmap] Running: nmap ${args.join(' ')}`);

    const { stdout, stderr } = await runNmap(args);

    const parsed = parseNmapXml(stdout);
    const endTime = new Date().toISOString();

    // Also get the normal text output by running again without -oX
    // (or we can reconstruct from parsed data)
    const textArgs = args.filter((a) => a !== '-oX' && a !== '-');
    let rawOutput = `$ nmap ${textArgs.join(' ')}\n\n`;

    for (const host of parsed.hosts) {
      rawOutput += `Nmap scan report for ${host.hostname || host.ip} (${host.ip})\n`;
      rawOutput += `Host is up${host.state === 'up' ? '' : ` (${host.state})`}.\n`;
      if (host.mac) rawOutput += `MAC Address: ${host.mac}\n`;
      if (host.os) rawOutput += `OS: ${host.os}\n`;
      rawOutput += `\nPORT        STATE    SERVICE          VERSION\n`;

      for (const port of host.ports) {
        rawOutput += `${(port.port + '/' + port.protocol).padEnd(12)}${port.state.padEnd(9)}${port.service.padEnd(17)}${port.version}\n`;
      }
      rawOutput += '\n';
    }

    if (stderr) rawOutput += `\nStderr:\n${stderr}`;

    res.json({
      target,
      command: `nmap ${args.join(' ')}`,
      startTime,
      endTime,
      hosts: parsed.hosts,
      rawOutput,
      rawXml: stdout,
      status: 'success',
    });
  } catch (error) {
    res.status(500).json({
      error: error.message,
      target,
      command: `nmap ${args.join(' ')}`,
      status: 'error',
      hint: error.message.includes('nmap')
        ? 'Make sure nmap is installed and in your PATH. Download: https://nmap.org/download.html'
        : undefined,
    });
  }
});
