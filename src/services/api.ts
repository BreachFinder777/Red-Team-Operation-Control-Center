// ============================================================
// API Service for communicating with backend security tools server
// ============================================================

// Use relative URL so Vite dev proxy routes to backend (port 3001).
// In production, the backend must serve static files or a reverse proxy handles routing.
const API_BASE_URL = '/api';

export interface ToolHealthStatus {
  status: string;
  tools: Record<string, boolean>;
}

export async function checkBackendHealth(): Promise<ToolHealthStatus | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/health`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function executeBackendTool<T = any>(endpoint: string, payload: Record<string, any>): Promise<T> {
  const response = await fetch(`${API_BASE_URL}/tools/${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || `Server error: ${response.statusText}`);
  }
  return data;
}

// ============================================================
// SQLite persistence (server-side database)
// ============================================================

export interface AppState {
  engagements: any[];
  targets: any[];
  findings: any[];
  vulnerabilities: any[];
  attackPaths: any[];
  simulations: any[];
  toolResults: any[];
  activityLog: any[];
  activeEngagementId: string | null;
}

export async function loadStateFromDb(): Promise<AppState | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/db/state`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.ok ? (data.state ?? null) : null;
  } catch {
    return null;
  }
}

export async function saveStateToDb(state: AppState): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/db/state`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function clearStateFromDb(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/db/state`, { method: 'DELETE' });
    return res.ok;
  } catch {
    return false;
  }
}

export async function getDbInfo(): Promise<any | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/db/info`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.ok ? data.db : null;
  } catch {
    return null;
  }
}
