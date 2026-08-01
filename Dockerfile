# ============================================================
# Red Team Platform — multi-stage Docker build
# Stage 1: build the React/Vite frontend
# Stage 2: runtime — Debian + Node + security tools, serves
#          both the built UI and the /api backend on port 3001
# ============================================================

# ── Stage 1: build frontend ────────────────────────────────
FROM node:22-bookworm-slim AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json vite.config.ts tailwind.config.js postcss.config.js index.html ./
COPY src ./src
COPY public ./public

RUN npm run build

# ── Stage 2: runtime ───────────────────────────────────────
FROM node:22-bookworm-slim

# Install common security tools (Debian-packaged set).
# Tools NOT in Debian (metasploit, bloodhound, gvm/openvas, wpscan…)
# can be added later — the UI degrades gracefully when absent.
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates \
      curl \
      dnsutils \
      nmap \
      sqlmap \
      nikto \
      hydra \
      gobuster \
      dirb \
      whois \
      masscan \
      sslscan \
      ffuf \
      hashcat \
      john \
      whatweb \
      iputils-ping \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# Python-based tools via pip
RUN pip3 install --no-cache-dir \
      sslyze \
      fierce \
      theHarvester \
      netexec \
      impacket

WORKDIR /app

# Production dependencies only (Express + server deps)
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Server code + pre-built frontend
COPY server ./server
COPY --from=builder /app/dist ./dist

# Persistent SQLite data (mount a volume here)
ENV REDTEAM_DATA_DIR=/data
RUN mkdir -p /data

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -fs http://localhost:3001/api/health || exit 1

CMD ["node", "server/index.js"]
