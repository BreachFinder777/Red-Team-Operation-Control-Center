# Red Team Operation Control Center

A full-stack platform for running a red team engagement end to end — scope, reconnaissance,
vulnerability discovery, exploitation, post-exploitation, attack-path mapping and reporting — with
**27 security tools wrapped behind one UI**, organised by engagement phase.

> **Authorised testing only.** This tool executes real offensive tooling (nmap, sqlmap, hydra,
> metasploit, …). Use it only against systems you own or have explicit written permission to test.
> Unauthorised use is illegal in most jurisdictions.

---

## What it does

Most tooling is a pile of separate CLIs with different flags and no record of what you did. This
platform keeps the whole engagement in one place and in the right order:

```
Engagement → Targets → Recon → Vulnerability Scanning → Exploitation
           → Post-Exploitation → Attack Paths (MITRE-mapped) → Findings → Report
```

Every phase has its own workbench page. Results persist in SQLite, so an engagement survives a
browser refresh or a server restart.

### Built-in tools

| Phase | Tools |
|---|---|
| Recon | `nmap`, `masscan`, `rustscan`, `whois`, `fierce`, `subdomain enumeration`, `theHarvester`, `DNS lookup`, `technology detection`, `HTTP header analyser` |
| Web | `nikto`, `sqlmap`, `ffuf`, `gobuster`, `WPScan`, `sslscan`, `sslyze`, `wordlist` handling |
| Exploitation | `metasploit`, `openvas`, custom wordlist upload |
| Post-exploitation | `bloodhound`, `crackmapexec`, `impacket` |
| Credentials | `hydra`, `hashcat`, `john` |

Tool availability is detected at runtime — anything not installed is shown as unavailable rather than
failing silently.

### Reporting and scoring

- **MITRE ATT&CK** mapping for attack paths, with technique data in `src/data/mitreAttack.ts`
- **CVSS calculator** for scoring findings
- **Severity charts** and a dashboard with engagement statistics
- Generated reports per engagement

---

## Architecture

```
┌──────────────────────────────┐         ┌────────────────────────────────┐
│  Frontend — React 19 + Vite  │  HTTP   │  Backend — Node 22 + Express 5 │
│  Tailwind, Recharts, Lucide  │ ──────▶ │  Executes the real tools,      │
│  port 5173 (dev)             │  /api/  │  returns JSON output           │
└──────────────────────────────┘         │  port 3001                     │
                                          └───────────────┬────────────────┘
                                                          │
                                                    SQLite (node:sqlite)
                                                    data/redteam.db
```

- **Frontend** — 22 screens (Dashboard, Engagements, Reconnaissance, Vulnerability Scanning,
  Web Application, Exploitation, Post-Exploitation, Attack Paths, MITRE ATT&CK, Findings, Reports,
  Simulation, Brute Force, Tool Manager) plus components like `CVSSCalculator`, `PhaseTracker`,
  `SeverityCharts`, `Terminal` and `ToolWorkbench`.
- **Backend** — one route module per tool under `server/routes/`, a `toolRunner` that spawns each CLI
  with a timeout, and a thin SQLite layer in `server/db.js`.
- **Docker** — a multi-stage `Dockerfile` installs the security tools on Debian and serves the built UI
  and API together on port 3001.

---

## Run it

### Option A — Docker (easiest, bundles the tools)

```bash
git clone https://github.com/BreachFinder777/Red-Team-Operation-Control-Center.git
cd Red-Team-Operation-Control-Center
docker compose up -d --build
```

Open <http://localhost:3001>. Data persists in the mounted `./data` volume.

Without compose:

```bash
docker build -t redteam-platform .
docker run -p 3001:3001 -v "$(pwd)/data:/data" redteam-platform
```

### Option B — locally (Node 22.5+ required, uses built-in `node:sqlite`)

```bash
git clone https://github.com/BreachFinder777/Red-Team-Operation-Control-Center.git
cd Red-Team-Operation-Control-Center
npm install

# terminal 1 — backend
npm run server          # http://localhost:3001

# terminal 2 — frontend with hot reload
npm run dev             # http://localhost:5173
```

Production build, single process:

```bash
npm run build
npm run server          # serves /dist and /api on 3001
```

Install whichever tools you want available:

```bash
sudo apt install nmap sqlmap nikto hydra gobuster dnsutils whois masscan sslscan ffuf hashcat john whatweb
```

### Configuration

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3001` | API and production UI port |
| `REDTEAM_DATA_DIR` | `<project>/data` | Where SQLite stores `redteam.db` |

---

## Project layout

```
server/            Express API — index.js, db.js, toolRunner.js, routes/ (27 tool modules)
src/               React app — pages/, components/, hooks/, services/, store/, types/, data/
data/              SQLite database (gitignored)
Dockerfile         Multi-stage build, installs security tools
docker-compose.yml Port + volume wiring
PROJECT_DOCUMENTATION.md   File-by-file guide to the codebase
```

---

## Notes

- Tools that are not installed degrade gracefully — the UI marks them unavailable.
- Metasploit, BloodHound and OpenVAS are not bundled in the Docker image (not in Debian repos);
  install them separately if you want those phases active.
- The database is gitignored; engagements stay local.

## Licence

MIT — see the repository for details. Use responsibly and only with authorisation.
