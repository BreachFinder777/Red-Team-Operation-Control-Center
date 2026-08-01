// ============================================================
// Red Team Platform - Backend Server
// Executes REAL security tools and returns parsed results
// ============================================================

import express from 'express';
import cors from 'cors';
import { execSync } from 'child_process';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { portScanRouter } from './routes/portScanner.js';
import { subdomainRouter } from './routes/subdomainEnum.js';
import { headerAnalyzerRouter } from './routes/headerAnalyzer.js';
import { dirBusterRouter } from './routes/dirBuster.js';
import { dnsLookupRouter } from './routes/dnsLookup.js';
import { whoisRouter } from './routes/whoisLookup.js';
import { techDetectRouter } from './routes/techDetect.js';
import { sqlmapRouter } from './routes/sqlmap.js';
import { niktoRouter } from './routes/nikto.js';
import { hydraRouter } from './routes/hydra.js';
import { dbRouter } from './routes/dbRoutes.js';
import { getDbInfo } from './db.js';
import { masscanRouter } from './routes/masscan.js';
import { rustscanRouter } from './routes/rustscan.js';
import { theHarvesterRouter } from './routes/theHarvester.js';
import { fierceRouter } from './routes/fierce.js';
import { wpscanRouter } from './routes/wpscan.js';
import { sslscanRouter } from './routes/sslscan.js';
import { sslyzeRouter } from './routes/sslyze.js';
import { openvasRouter } from './routes/openvas.js';
import { ffufRouter } from './routes/ffuf.js';
import { hashcatRouter } from './routes/hashcat.js';
import { johnRouter } from './routes/john.js';
import { metasploitRouter } from './routes/metasploit.js';
import { crackmapexecRouter } from './routes/crackmapexec.js';
import { impacketRouter } from './routes/impacket.js';
import { bloodhoundRouter } from './routes/bloodhound.js';
import { wordlistRouter } from './routes/wordlist.js';
import { dockerImageAvailable } from './toolRunner.js';

const app = express();
const PORT = process.env.PORT || 3001;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, '..', 'dist');

// Auto-inject common Windows tool paths into PATH so tools like Nmap work out of the box
if (process.platform === 'win32') {
  process.env.PATH += ';C:\\Program Files (x86)\\Nmap;C:\\Program Files\\Nmap';
}

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// ── Health check + tool availability ──
function checkTool(name) {
  try {
    // Use 'where' on Windows, 'which' on Linux/Mac
    const cmd = process.platform === 'win32' ? 'where' : 'which';
    execSync(`${cmd} ${name}`, { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

// Some tools ship as Docker images rather than native binaries.
// Report them as available when either the binary OR the image is present.
function checkDockerTool(name, image) {
  return checkTool(name) || dockerImageAvailable(image);
}

const RUSTSCAN_IMAGE = 'rustscan/rustscan:2.1.1';

app.get('/api/health', (_req, res) => {
  const tools = {
    nmap: checkTool('nmap'),
    sqlmap: checkTool('sqlmap'),
    nikto: checkTool('nikto'),
    subfinder: checkTool('subfinder'),
    hydra: checkTool('hydra'),
    gobuster: checkTool('gobuster'),
    dirb: checkTool('dirb'),
    dig: checkTool('dig'),
    whois: checkTool('whois'),
    nslookup: checkTool('nslookup'),
    whatweb: checkTool('whatweb'),
    masscan: checkTool('masscan'),
    rustscan: checkDockerTool('rustscan', RUSTSCAN_IMAGE),
    theharvester: checkTool('theHarvester'),
    fierce: checkTool('fierce'),
    wpscan: checkTool('wpscan'),
    sslscan: checkTool('sslscan'),
    sslyze: checkTool('sslyze'),
    gvmcli: checkTool('gvm-cli'),
    ffuf: checkTool('ffuf'),
    hashcat: checkTool('hashcat'),
    john: checkTool('john'),
    msfconsole: checkTool('msfconsole'),
    crackmapexec: checkTool('crackmapexec'),
    impacket: checkTool('python3') && ['psexec.py', 'secretsdump.py'].some((s) => { try { execSync(`python3 -c "import impacket"`, { stdio: 'pipe' }); return true; } catch { return false; } }),
    sharphound: checkTool('sharphound'),
    neo4j: checkTool('neo4j'),
  };

  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    platform: process.platform,
    tools,
    db: getDbInfo(),
  });
});

// ── Tool routes ──
app.use('/api/tools/portscan', portScanRouter);       // nmap
app.use('/api/tools/subdomain', subdomainRouter);      // subfinder / crt.sh fallback
app.use('/api/tools/headers', headerAnalyzerRouter);   // custom (HTTP fetch)
app.use('/api/tools/dirbuster', dirBusterRouter);      // gobuster / dirb
app.use('/api/tools/dns', dnsLookupRouter);            // dig / nslookup
app.use('/api/tools/whois', whoisRouter);              // whois
app.use('/api/tools/techdetect', techDetectRouter);    // whatweb
app.use('/api/tools/sqlmap', sqlmapRouter);            // sqlmap
app.use('/api/tools/nikto', niktoRouter);              // nikto
app.use('/api/tools/hydra', hydraRouter);              // hydra

// ── Database routes ──
app.use('/api/db', dbRouter);

// ── Extended tool routes ──
app.use('/api/tools/masscan', masscanRouter);
app.use('/api/tools/rustscan', rustscanRouter);
app.use('/api/tools/theharvester', theHarvesterRouter);
app.use('/api/tools/fierce', fierceRouter);
app.use('/api/tools/wpscan', wpscanRouter);
app.use('/api/tools/sslscan', sslscanRouter);
app.use('/api/tools/sslyze', sslyzeRouter);
app.use('/api/tools/openvas', openvasRouter);
app.use('/api/tools/ffuf', ffufRouter);
app.use('/api/tools/hashcat', hashcatRouter);
app.use('/api/tools/john', johnRouter);
app.use('/api/tools/metasploit', metasploitRouter);
app.use('/api/tools/crackmapexec', crackmapexecRouter);
app.use('/api/tools/impacket', impacketRouter);
app.use('/api/tools/bloodhound', bloodhoundRouter);
app.use('/api/tools/wordlist', wordlistRouter);

// ── Serve built frontend (production) ──
if (existsSync(path.join(DIST_DIR, 'index.html'))) {
  app.use(express.static(DIST_DIR));
  // SPA fallback: any non-/api GET route serves index.html
  app.get(/^\/(?!api).*/, (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

// Include DB info in health check
const _dbInfo = getDbInfo();
console.log(`  💾 SQLite database: ${_dbInfo.path}`);

app.listen(PORT, () => {
  console.log(`\n  ╔══════════════════════════════════════════╗`);
  console.log(`  ║   🔴  Red Team Platform API Server       ║`);
  console.log(`  ║   Running on http://localhost:${PORT}        ║`);
  console.log(`  ╚══════════════════════════════════════════╝\n`);
  console.log(`  Checking installed tools...`);

  const tools = ['nmap', 'sqlmap', 'nikto', 'subfinder', 'hydra', 'gobuster', 'whois', 'masscan', 'rustscan', 'theHarvester', 'fierce', 'wpscan', 'sslscan', 'sslyze', 'ffuf', 'hashcat', 'john', 'msfconsole', 'crackmapexec', 'sharphound'];
  const dockerTools = { rustscan: RUSTSCAN_IMAGE };
  tools.forEach((tool) => {
    const available = dockerTools[tool] ? checkDockerTool(tool, dockerTools[tool]) : checkTool(tool);
    const viaDocker = dockerTools[tool] && !checkTool(tool) && dockerImageAvailable(dockerTools[tool]);
    console.log(`    ${available ? '✅' : '❌'} ${tool.padEnd(12)} ${available ? (viaDocker ? 'found (Docker image)' : 'found') : 'not found — install to enable'}`);
  });
  console.log('');
});
