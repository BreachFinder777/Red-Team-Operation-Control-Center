# Red Team Platform — Project Documentation

This document explains **what every file does**, **how the app was built**, **how to make changes**, and **what languages to learn** to understand and modify the codebase.

> Use this file to answer: *"How did you make this?"* and *"How do I change X?"*

---

## 1. High-Level Architecture

The app is a **full-stack web application** with two main parts:

```
┌─────────────────────────────┐        ┌──────────────────────────────┐
│   FRONTEND (React + Vite)   │  HTTP  │   BACKEND (Node.js + Express) │
│   src/  → browser UI        │ ─────▶ │   server/ → executes real     │
│   Runs on port 5173 (dev)   │ /api/  │   security tools (nmap, nikto,│
└─────────────────────────────┘        │   sqlmap, hydra, whois, ...)  │
                                        │   Runs on port 3001           │
                                        └──────────────────────────────┘
```

- **Frontend** = the user interface. State is stored in the browser's `localStorage`.
- **Backend** = an API that runs *real* security tools (nmap, nikto, gobuster, whois, etc.) and returns the output as JSON.
- The frontend calls the backend through `/api/...` endpoints (proxied by Vite in development).

---

## 2. How to Run the Project

### Option A — Docker (recommended for Linux servers)

The repo ships with a multi-stage `Dockerfile` that builds the frontend, then
installs Node + common security tools (nmap, sqlmap, nikto, hydra, gobuster,
whois, dig, masscan, sslscan, ffuf, hashcat, john, whatweb) on Debian. The
container serves **both** the built UI and the `/api` backend on port 3001.

```bash
docker compose up -d --build      # → http://localhost:3001
# or without compose:
docker build -t redteam-platform .
docker run -p 3001:3001 -v "$(pwd)/data:/data" redteam-platform
```

- Persistent data lives on the mounted `./data` volume (SQLite DB).
- `HEALTHCHECK` hits `/api/health` every 30s.
- Tools not in Debian's repos (metasploit, bloodhound, openvas) are not bundled —
  the UI degrades gracefully and shows them as not installed.

### Option B — Run directly without Docker

Requires **Node.js 22 LTS or newer** (the backend uses the built-in `node:sqlite`,
available from Node 22.5+).

```bash
npm install          # install dependencies (first time only)
npm run server       # starts backend  → http://localhost:3001
npm run dev          # starts frontend → http://localhost:5173  (in another terminal)
```

For a production build (single process serving UI + API on port 3001):

```bash
npm run build        # compiles + bundles everything into /dist
npm run server       # Express serves /dist statically AND /api on 3001
```

Optionally install security tools via your package manager to enable them, e.g.
`sudo apt install nmap sqlmap nikto hydra gobuster dnsutils whois masscan sslscan ffuf hashcat john whatweb`.

### Environment variable

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3001` | Backend/API port. |
| `REDTEAM_DATA_DIR` | `<project>/data` | Where SQLite writes `redteam.db`. Used by Docker to point at the mounted volume. |

---

## 3. File-by-File Explanation

### 3.1 Root / Config files

| File | Purpose |
|---|---|
| `package.json` | Lists all dependencies and the commands (`dev`, `server`, `build`). |
| `package-lock.json` | Locks exact dependency versions (don't edit by hand). |
| `tsconfig.json` | TypeScript compiler settings (strict mode is on). |
| `vite.config.ts` | Vite dev server config — proxies `/api` to backend port `3001`. |
| `tailwind.config.js` | Tailwind CSS configuration (colors, fonts, dark theme). |
| `index.html` | The single HTML page the React app mounts into. |
| `postcss.config.js` | PostCSS config used by Tailwind. |
| `opencode.jsonc` | opencode AI assistant config (not part of the app). |
| `Dockerfile` | Multi-stage Docker build: builds the frontend, then creates a Debian runtime with Node + security tools. |
| `docker-compose.yml` | One-command container run: builds the image, exposes port 3001, mounts `./data` for persistence. |
| `.dockerignore` | Excludes `node_modules`, `dist`, `data` from the Docker build context. |
| `.gitignore` | Excludes `node_modules`, `dist`, and the **root** `/data` DB folder (note: `/data` not `data`, so `src/data/` source files are still tracked). |

---

### 3.2 Frontend entry points

| File | Purpose |
|---|---|
| `src/main.tsx` | **App entry point.** Mounts `<App />` into the `#root` div and imports global CSS. |
| `src/main.ts` | Legacy/unused starter file (from Vite template). Can be ignored/deleted. |
| `src/App.tsx` | Sets up routing (React Router). Defines the sidebar layout and every page route (`/`, `/engagements`, `/recon`, etc.). |
| `src/counter.ts` | Unused starter file from the Vite template. Ignore/delete. |
| `src/index.css` | **Global styles + dark theme.** Custom CSS classes like `.glass-panel`, `.btn`, `.badge-*`, `.input-field`. |
| `src/style.css` | Starter CSS file (mostly unused now; styling lives in `index.css`). |

---

### 3.3 Core types & state

| File | Purpose |
|---|---|
| `src/types/index.ts` | **The "contract" of the whole app.** Every TypeScript interface: `Engagement`, `Target`, `Finding`, `Evidence`, `AttackPath`, `AttackPathNode/Edge`, `Simulation`, `ToolResult`, `RedTeamTool`, `Severity`, etc. **Change data shapes here first.** |
| `src/store/AppContext.tsx` | **Global state manager** (React Context + useReducer). Holds all engagements, targets, findings, attack paths, activity log. Persists to `localStorage`. Contains the reducer (actions like `ADD_TARGET`, `UPDATE_FINDING`) and helper selectors (`activeTargets`, `activeFindings`). |

---

### 3.4 UI pages (`src/pages/`)

| File | Purpose |
|---|---|
| `Dashboard.tsx` | Landing page. KPI cards, severity bar chart, scope validation %, remediation progress, recent tool executions, scoped targets, activity log. |
| `Engagements.tsx` | Create/edit engagements. Scope items (IN/OUT), team members with roles, phase tracker, status control, per-engagement KPIs. |
| `Reconnaissance.tsx` | **Tool workbench.** Add targets, pick any tool from the registry, configure parameters, execute against the selected target, view raw output. Selected target/tool/params and the last scan result survive navigation (session-persisted). |
| `Vulnerabilities.tsx` | Table view of all findings with severity, CVSS, CVE, MITRE mapping, status. |
| `Findings.tsx` | Create/edit findings with a **CVSS 3.1 calculator**, evidence attachments, CVE IDs, MITRE techniques, affected asset, remediation. Filters & search are session-persisted. |
| `AttackPaths.tsx` | **Custom attack path planner.** Create/edit chains: add/remove/reorder nodes, define edges (connections), set probability/effort, map MITRE tactics. |
| `Simulation.tsx` | **Custom attack simulator / playbook builder.** Build your own multi-step playbook using any tool, assign a target per step, map MITRE tactic/technique, run steps or whole playbook, save/load playbooks. Your working playbook & console output are session-persisted. |
| `MitreAttack.tsx` | Visual MITRE ATT&CK matrix. Browse tactics/techniques, see which ones are used in the active engagement. The open tactic is session-persisted. |
| `Reports.tsx` | Generates professional **dark-mode HTML** and Markdown reports with executive summary, findings, kill chains, MITRE coverage, methodology. Selected report type is session-persisted. |
| `ToolManager.tsx` | Lists all registered tools, lets you enable/disable them and add custom tools. |

---

### 3.5 Reusable components (`src/components/`)

| File | Purpose |
|---|---|
| `Sidebar.tsx` | Left navigation menu. |
| `Terminal.tsx` | Terminal-style output box used in Recon and Simulation pages. |
| `Modal.tsx` | Reusable popup dialog with `md`/`lg`/`xl` sizes. |
| `CVSSCalculator.tsx` | **Real CVSS 3.1 scoring engine.** Adjust metrics (AV/AC/PR/UI/S/C/I/A) → computes score, rating, and vector string. |
| `SeverityBadge.tsx` | Colored badge for critical/high/medium/low/info. |
| `StatCard.tsx` | Dashboard metric card. |
| `SeverityCharts.tsx` | Dashboard severity charts (bar + donut via recharts). Lazy-loaded with `React.lazy` so recharts only downloads when the Dashboard renders. |
| `PhaseTracker.tsx` | Horizontal engagement phase progress tracker. |

---

### 3.6 MITRE data

| File | Purpose |
|---|---|
| `src/data/mitreAttack.ts` | Static dataset of all 14 MITRE ATT&CK tactics (`TA0043`, `TA0001`, ...) and key techniques (`T1595`, `T1190`, ...) with names, descriptions, and URLs. |

---

### 3.7 Session management (`src/hooks/`)

| File | Purpose |
|---|---|
| `useSessionState.ts` | **Drop-in replacement for `useState`** that also saves the value to `sessionStorage`. When you navigate to another page and come back (or refresh the tab), the previous value is restored automatically. Clears when the browser tab closes. |

**How it works:** `const [x, setX] = useSessionState('page.key', initialValue)` — it reads the saved value on first render, then writes every change under the key `ui_page.key` in `sessionStorage`. JSON serializes any value (objects, arrays, strings).

**What is session-persisted today:**
- Reconnaissance — selected target, selected tool, tool parameters, last scan result
- Findings — status filter, severity filter, search text
- Reports — report type
- MitreAttack — open tactic
- Simulation — playbook steps, active step, playbook name, console output

**Where to add it:** in any page, swap `useState` for `useSessionState` for the state you want to survive navigation. Use plain `useState` for temporary UI state (open/closed modals, typing-in-progress forms).

> **localStorage vs sessionStorage:** global app data (engagements, targets, findings, attack paths) persists forever in `localStorage` via `AppContext`. Session state only needs to survive *navigation within a tab*, so `sessionStorage` is the right fit — it never leaves stale data behind once the tab is closed.

---

### 3.8 Tool plugin system (`src/tools/`)

This is the app's **pluggable tool architecture** — each security tool is a "plugin."

| File | Purpose |
|---|---|
| `ToolRegistry.ts` | Central registry. Registers/unregisters tools, lists them, and has `executeTool()` which runs a tool against a target. |
| `builtin/index.ts` | Imports all built-in tools so they auto-register (side-effect imports). |
| `builtin/NmapTool.ts` | Nmap wrapper — sends request to backend `/api/tools/portscan`. |
| `builtin/NiktoTool.ts` | Nikto web vuln scanner wrapper → `/api/tools/nikto`. |
| `builtin/SQLMapTool.ts` | SQL injection tool wrapper → `/api/tools/sqlmap`. |
| `builtin/HydraTool.ts` | Password brute-forcer wrapper → `/api/tools/hydra`. |
| `builtin/DirBusterTool.ts` | Directory brute-force wrapper → `/api/tools/dirbuster`. |
| `builtin/SubfinderTool.ts` | Subdomain enum wrapper → `/api/tools/subdomain`. |
| `builtin/WhoisTool.ts` | WHOIS lookup wrapper → `/api/tools/whois`. |
| `builtin/DnsLookupTool.ts` | DNS record lookup wrapper → `/api/tools/dns`. |
| `builtin/HeaderAnalyzerTool.ts` | HTTP security header checker → `/api/tools/headers`. |
| `builtin/TechDetectTool.ts` | Technology detection wrapper → `/api/tools/techdetect`. |

> **Each tool file follows the same pattern:** define metadata (id, name, category, parameters), then an `execute()` function that calls the backend and converts the response into a `ToolResult`. To add a new tool, copy an existing one and change the id/params/endpoint.

---

### 3.8 API service (`src/services/`)

| File | Purpose |
|---|---|
| `api.ts` | Single place that talks to the backend. `checkBackendHealth()` and `executeBackendTool(endpoint, payload)` → POST to `/api/tools/<endpoint>`. Also DB persistence helpers: `loadStateFromDb()`, `saveStateToDb()`, `clearStateFromDb()`, `getDbInfo()`. |

---

### 3.10 Backend (`server/`)

| File | Purpose |
|---|---|
| `server/index.js` | **Backend entry point.** Express server on port 3001, CORS, JSON body parsing, `/api/health` endpoint (checks which tools are installed), mounts all tool routes. In production it also serves the built `dist/` folder statically with an SPA fallback, so one process handles the UI *and* the API. |
| `server/routes/portScanner.js` | Runs `nmap` and parses open ports. |
| `server/routes/nikto.js` | Runs `nikto -h <target>` and parses findings. |
| `server/routes/sqlmap.js` | Runs `sqlmap` against a URL. |
| `server/routes/hydra.js` | Runs `hydra` brute-force. |
| `server/routes/dirBuster.js` | Runs `gobuster`/`dirb` (with HTTP fallback). |
| `server/routes/subdomainEnum.js` | Runs `subfinder` (falls back to crt.sh HTTP). |
| `server/routes/whoisLookup.js` | Runs `whois` and parses key fields. |
| `server/routes/dnsLookup.js` | Runs `dig`/`nslookup` for DNS records. |
| `server/routes/headerAnalyzer.js` | Fetches HTTP headers and checks for security headers (custom, no external tool needed). |
| `server/routes/techDetect.js` | Runs `whatweb` for tech detection. |
| `server/db.js` | **SQLite database layer** (uses Node's built-in `node:sqlite`, zero deps). Creates `redteam.db` with one table per collection (`engagements`, `targets`, `findings`, `attack_paths`, `tool_results`, ...). Provides `loadState()` / `saveState()` / `clearState()` / `getDbInfo()`. The data dir defaults to `<project>/data` but can be overridden with the `REDTEAM_DATA_DIR` env var (used by Docker volumes). |
| `server/routes/dbRoutes.js` | REST API for persistence: `GET/POST/DELETE /api/db/state` and `GET /api/db/info`. |

> Each route file is a small Express router: read the JSON body, `spawn()` the real tool, capture stdout/stderr, parse it, return JSON. If the tool isn't installed, it returns a helpful error.

> **Persistence:** state lives in SQLite at `data/redteam.db`. On app start the frontend loads from the DB (falling back to `localStorage` if the backend is offline), and every change is debounce-synced back to the DB. `localStorage` is kept as an offline cache.

---

## 4. Data Flow (How a Tool Run Works)

1. User goes to **Reconnaissance** page, adds a target, picks a tool (e.g. Nmap), clicks Execute.
2. `Reconnaissance.tsx` calls `ToolRegistry.executeTool('nmap', params, target, engagementId)`.
3. `NmapTool.ts` `execute()` calls `executeBackendTool('portscan', {...})` in `api.ts`.
4. `api.ts` POSTs JSON to `/api/tools/portscan`.
5. `server/routes/portScanner.js` runs the real `nmap` binary, parses output, returns JSON.
6. `NmapTool.ts` wraps it into a `ToolResult` (with findings) → back to the page.
7. The result is displayed in the `Terminal`, saved to state (`ADD_TOOL_RESULT`), and auto-created findings are logged.

---

## 5. How to Make Changes (Guide)

### Add a new target/host
No code needed — use the **Reconnaissance** page → "Add Target Host".

### Add a new security tool (frontend + backend)
1. **Backend:** create `server/routes/yourTool.js` (copy `nikto.js`), run your command, parse output, export a router.
2. Register it in `server/index.js`: `app.use('/api/tools/yourtool', yourToolRouter)`.
3. **Frontend:** create `src/tools/builtin/YourTool.ts` (copy `NiktoTool.ts`), set `id`, parameters, and endpoint. Import it in `builtin/index.ts`.
4. Restart `npm run server` and refresh the frontend.

### Change the color theme / dark mode
Edit CSS variables in `src/index.css` (colors like the green `#9fef00` are used inline throughout pages as constants like `HTB`).

### Change data shapes (add a field to Finding, Target, etc.)
1. Edit the interface in `src/types/index.ts`.
2. Update the forms that create those objects (`Findings.tsx`, `Engagements.tsx`, etc.).
3. Old `localStorage` data may be missing the new field — add a migration in `AppContext.tsx` if needed.

### Add a new page
1. Create `src/pages/MyPage.tsx`.
2. Add a route in `src/App.tsx`.
3. Add a nav link in `src/components/Sidebar.tsx`.
4. If the page keeps important state (filters, selections, results), use `useSessionState` instead of `useState` so it survives navigation.

### Make page state survive navigation ("session management")
1. Import the hook: `import { useSessionState } from '../hooks/useSessionState';`
2. Replace `useState` with `useSessionState('myPage.stateName', defaultValue)`.
3. The value is now restored automatically when the user navigates back to the page.
4. Use it only for state worth remembering (selected items, filters, results) — not for transient things like open/closed modals or in-progress form typing.

### Reports
The HTML report is generated in `Reports.tsx` inside `buildHTML()` — all styling is inline there. The PDF option was intentionally removed.

### Simulations / attack paths
Both are fully custom in `Simulation.tsx` and `AttackPaths.tsx` — the UI lets you add/edit/remove steps, nodes, and edges without touching code.

---

## 6. Deployment & Running on a Linux Server

### Quickest path — Docker

1. Install Docker + Docker Compose on the server.
2. Get the code: `git clone https://github.com/BreachFinder777/Red-Team-Operation-Control-Center.git && cd Red-Team-Operation-Control-Center`.
3. Start it: `docker compose up -d --build`.
4. Open `http://<server-ip>:3001`.

### Without Docker (bare Node)

1. Install Node 22+: `curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt install -y nodejs`.
2. (Optional) install security tools: `sudo apt install nmap sqlmap nikto hydra gobuster dnsutils whois masscan sslscan ffuf hashcat john whatweb`.
3. `npm install && npm run build`.
4. Run: `npm run server` (or `nohup npm run server &` / a `systemd` service for persistence).
5. The single Express process serves the UI and the `/api` backend on port 3001.

> If a page fails to compile on Linux with *"Failed to resolve import .../data/mitreAttack"*, run `git pull` — that file lives in `src/data/` and was once excluded by an over-broad `.gitignore` entry. The fixed `.gitignore` (`/data`) no longer hides it.

---

## 7. Languages / Skills to Learn

To fully understand and extend this codebase, learn these in order:

### 1. JavaScript (ES6+) — **essential**
The whole backend (`server/`) and most logic is JavaScript. Learn: arrow functions, `import/export`, promises/`async/await`, array methods (`.map`, `.filter`, `.reduce`), template literals.

### 2. React (with Hooks) — **essential**
The frontend is React. Learn: components, JSX, `useState`, `useEffect`, `useMemo`, props, `useReducer` (used in `AppContext`).

### 3. TypeScript — **essential**
Frontend is written in TypeScript (`.tsx`). Learn: interfaces/types, generics, `as` type assertions. The file `src/types/index.ts` is the best starting point.

### 4. Node.js + Express — **essential**
The backend. Learn: creating Express servers, routes, `child_process.spawn` (used to run real tools), handling JSON requests/responses.

### 5. HTML & CSS / Tailwind — **important**
Understand layout, and the utility classes in `src/index.css`. The UI heavily uses Tailwind classes like `glass-panel`, `flex`, `grid`, `p-4`.

### 6. Git — **recommended**
For version control and understanding your own change history.

### Bonus (nice to have)
- **React Router** — page navigation (`App.tsx`).
- **Vite** — the build tool / dev server.
- **npm** — installing packages, running scripts.

### Suggested learning path
1. Read `src/types/index.ts` (all data models) → this is the app's backbone.
2. Read `src/store/AppContext.tsx` (state management) → how everything is stored.
3. Read one page, e.g. `Findings.tsx` → see how UI + state + types connect.
4. Read `server/routes/nikto.js` → see how a real tool gets executed.
5. Read one tool plugin, e.g. `src/tools/builtin/NiktoTool.ts` → see the frontend↔backend bridge.

---

## 8. Quick Answer Cheat-Sheet ("How did you make this?")

- **Stack:** React + TypeScript + Tailwind (frontend), Node.js + Express (backend), Vite (build tool), all in one project.
- **Security tools:** The backend shells out to real binaries (`nmap`, `nikto`, `gobuster`, `whois`, `sqlmap`, `hydra`, ...) via Node's `child_process`, parses output, returns JSON.
- **Tool system:** A plugin architecture — every tool is a `RedTeamTool` object registered in `ToolRegistry`, with metadata + an `execute()` function.
- **State:** React Context + useReducer, persisted to a **SQLite database** (`data/redteam.db`) on the backend with `localStorage` as an offline cache.
- **Session management:** page-level UI state (filters, selected target, last scan result, playbook steps) is saved to `sessionStorage` via the `useSessionState` hook, so nothing is lost when navigating between pages.
- **Data:** MITRE ATT&CK dataset is static (`mitreAttack.ts`); engagements/targets/findings are created through the UI.
- **Reports:** Generated as a self-contained dark-mode HTML file (and Markdown) from the current engagement data.
- **Professional features added:** CVSS 3.1 calculator, scope validation, team roles, custom attack path planner, custom playbook simulator, evidence management, MITRE coverage, KPI dashboard.
- **Packaging:** Multi-stage `Dockerfile` + `docker-compose.yml` for one-command Linux deployment; Express also serves the built frontend statically so a single process (port 3001) handles UI + API in production.

---

*Last updated: 2026-08-01*
