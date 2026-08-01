// ============================================================
// React App Context & Reducer State Management
// ============================================================

import React, { createContext, useContext, useReducer, useEffect, useRef, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { loadStateFromDb, saveStateToDb } from '../services/api';
import {
  AppState,
  Engagement,
  Target,
  Finding,
  Vulnerability,
  AttackPath,
  Simulation,
  ToolResult,
  ActivityLog,
} from '../types/index';

const STORAGE_KEY = 'redteam_platform_state_v1';

const initialState: AppState = {
  engagements: [],
  targets: [],
  findings: [],
  vulnerabilities: [],
  attackPaths: [],
  simulations: [],
  toolResults: [],
  activityLog: [],
  activeEngagementId: null,
};

type Action =
  | { type: 'SET_ACTIVE_ENGAGEMENT'; payload: string }
  | { type: 'ADD_ENGAGEMENT'; payload: Engagement }
  | { type: 'UPDATE_ENGAGEMENT'; payload: Engagement }
  | { type: 'DELETE_ENGAGEMENT'; payload: string }
  | { type: 'ADD_TARGET'; payload: Target }
  | { type: 'UPDATE_TARGET'; payload: Target }
  | { type: 'DELETE_TARGET'; payload: string }
  | { type: 'ADD_FINDING'; payload: Finding }
  | { type: 'UPDATE_FINDING'; payload: Finding }
  | { type: 'DELETE_FINDING'; payload: string }
  | { type: 'ADD_ATTACK_PATH'; payload: AttackPath }
  | { type: 'UPDATE_ATTACK_PATH'; payload: AttackPath }
  | { type: 'DELETE_ATTACK_PATH'; payload: string }
  | { type: 'ADD_TOOL_RESULT'; payload: ToolResult }
  | { type: 'ADD_SIMULATION'; payload: Simulation }
  | { type: 'UPDATE_SIMULATION'; payload: Simulation }
  | { type: 'ADD_ACTIVITY'; payload: Omit<ActivityLog, 'id' | 'timestamp'> }
  | { type: 'LOAD_STATE'; payload: AppState };

function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_ACTIVE_ENGAGEMENT':
      return { ...state, activeEngagementId: action.payload };

    case 'ADD_ENGAGEMENT':
      return {
        ...state,
        engagements: [action.payload, ...state.engagements],
        activeEngagementId: action.payload.id,
      };

    case 'UPDATE_ENGAGEMENT':
      return {
        ...state,
        engagements: state.engagements.map((e) => (e.id === action.payload.id ? action.payload : e)),
      };

    case 'DELETE_ENGAGEMENT': {
      const remaining = state.engagements.filter((e) => e.id !== action.payload);
      return {
        ...state,
        engagements: remaining,
        targets:   state.targets.filter((t) => t.engagementId !== action.payload),
        findings:  state.findings.filter((f) => f.engagementId !== action.payload),
        attackPaths: state.attackPaths.filter((a) => a.engagementId !== action.payload),
        simulations: state.simulations.filter((s) => s.engagementId !== action.payload),
        toolResults: state.toolResults.filter((r) => r.engagementId !== action.payload),
        activeEngagementId:
          state.activeEngagementId === action.payload
            ? remaining[0]?.id || null
            : state.activeEngagementId,
      };
    }

    case 'ADD_TARGET':
      return { ...state, targets: [action.payload, ...state.targets] };

    case 'UPDATE_TARGET':
      return {
        ...state,
        targets: state.targets.map((t) => (t.id === action.payload.id ? action.payload : t)),
      };

    case 'DELETE_TARGET':
      return { ...state, targets: state.targets.filter((t) => t.id !== action.payload) };

    case 'ADD_FINDING':
      return { ...state, findings: [action.payload, ...state.findings] };

    case 'UPDATE_FINDING':
      return {
        ...state,
        findings: state.findings.map((f) => (f.id === action.payload.id ? action.payload : f)),
      };

    case 'DELETE_FINDING':
      return { ...state, findings: state.findings.filter((f) => f.id !== action.payload) };

    case 'ADD_ATTACK_PATH':
      return { ...state, attackPaths: [action.payload, ...state.attackPaths] };

    case 'UPDATE_ATTACK_PATH':
      return {
        ...state,
        attackPaths: state.attackPaths.map((a) => (a.id === action.payload.id ? action.payload : a)),
      };

    case 'DELETE_ATTACK_PATH':
      return { ...state, attackPaths: state.attackPaths.filter((a) => a.id !== action.payload) };

    case 'ADD_TOOL_RESULT':
      return { ...state, toolResults: [action.payload, ...state.toolResults] };

    case 'ADD_SIMULATION':
      return { ...state, simulations: [action.payload, ...state.simulations] };

    case 'UPDATE_SIMULATION':
      return {
        ...state,
        simulations: state.simulations.map((s) => (s.id === action.payload.id ? action.payload : s)),
      };

    case 'ADD_ACTIVITY': {
      const newActivity: ActivityLog = {
        ...action.payload,
        id: uuidv4(),
        timestamp: new Date().toISOString(),
      };
      return { ...state, activityLog: [newActivity, ...state.activityLog] };
    }

    case 'LOAD_STATE':
      return action.payload;

    default:
      return state;
  }
}

interface AppContextType {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  activeEngagement: Engagement | undefined;
  activeTargets: Target[];
  activeFindings: Finding[];
  activeAttackPaths: AttackPath[];
  activeToolResults: ToolResult[];
  dbStatus: 'loading' | 'synced' | 'offline';
  hydrated: boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState, () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return migrateState(parsed);
      }
    } catch (e) {
      console.error('Failed to load state from localStorage:', e);
    }
    return initialState;
  });

  const [hydrated, setHydrated] = useState(false);
  const [dbStatus, setDbStatus] = useState<'loading' | 'synced' | 'offline'>('loading');
  const saveTimer = useRef<number | null>(null);

  // On first mount: prefer the server-side SQLite database as source of truth.
  // If the DB is empty but localStorage has data, migrate localStorage → DB.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const dbState = await loadStateFromDb();
        if (cancelled) return;
        if (dbState) {
          const merged = mergeStateWithLocal(migrateState(dbState), stateRef.current);
          dispatch({ type: 'LOAD_STATE', payload: merged });
          // Keep a local copy so the UI works even if backend is later offline
          localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
          // Ensure any records recovered from localStorage are re-pushed to the DB
          await saveStateToDb(merged);
          setDbStatus('synced');
        } else {
          // DB empty → push whatever localStorage holds (or empty state) into the DB
          const localRaw = localStorage.getItem(STORAGE_KEY);
          const current = localRaw ? JSON.parse(localRaw) : stateRef.current;
          await saveStateToDb(current);
          setDbStatus('synced');
        }
      } catch (e) {
        console.error('Failed to hydrate from DB:', e);
        setDbStatus('offline');
      } finally {
        setHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep a ref of the latest state so the hydration effect can read it.
  const stateRef = useRef(state);
  stateRef.current = state;

  // Debounced sync to the database whenever state changes (skip the very first hydrate).
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Failed saving state to localStorage:', e);
    }
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      saveStateToDb(stateRef.current).then((ok) => {
        setDbStatus(ok ? 'synced' : 'offline');
      });
    }, 400);
    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
    };
  }, [state, hydrated]);

  const activeEngagement = state.engagements.find((e) => e.id === state.activeEngagementId) || state.engagements[0];
  const activeTargets        = state.targets.filter((t) => t.engagementId === activeEngagement?.id);
  const activeFindings       = state.findings.filter((f) => f.engagementId === activeEngagement?.id);
  const activeAttackPaths    = state.attackPaths.filter((a) => a.engagementId === activeEngagement?.id);
  const activeToolResults    = state.toolResults.filter((r) => r.engagementId === activeEngagement?.id);

  return (
    <AppContext.Provider
      value={{
        state,
        dispatch,
        activeEngagement,
        activeTargets,
        activeFindings,
        activeAttackPaths,
        activeToolResults,
        dbStatus,
        hydrated,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextType {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
}

function mergeStateWithLocal(dbState: AppState, localState: AppState): AppState {
  const collections: (keyof AppState)[] = [
    'engagements', 'targets', 'findings', 'vulnerabilities',
    'attackPaths', 'simulations', 'toolResults', 'activityLog',
  ];
  const merged: AppState = { ...dbState };
  for (const key of collections) {
    const dbList = (dbState[key] as any[]) || [];
    const localList = (localState?.[key] as any[]) || [];
    const byId = new Map<string, any>();
    for (const item of [...dbList, ...localList]) {
      if (item && typeof item.id === 'string') byId.set(item.id, item);
    }
    (merged as any)[key] = Array.from(byId.values());
  }
  // toolResults / activityLog / findings are append-only logs; keep newest first.
  merged.toolResults = [...(merged.toolResults || [])].sort((a: any, b: any) =>
    new Date(b.endTime || b.startTime || 0).getTime() - new Date(a.endTime || a.startTime || 0).getTime()
  );
  merged.activityLog = [...(merged.activityLog || [])].sort((a: any, b: any) =>
    new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime()
  );
  merged.findings = [...(merged.findings || [])].sort((a: any, b: any) =>
    new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );
  return merged;
}

function migrateState(parsed: AppState): AppState {
  return {
    ...parsed,
    engagements: (parsed.engagements || []).map((e: any) => {
      let teamMembers = e.teamMembers;
      if (Array.isArray(teamMembers) && teamMembers.length > 0 && typeof teamMembers[0] === 'string') {
        teamMembers = teamMembers.map((name: string, i: number) => ({
          id: uuidv4(),
          name,
          role: (['lead', 'operator', 'analyst', 'reporter', 'observer'][i] as any) || 'operator',
        }));
      }
      return { ...e, teamMembers: teamMembers || [], scopeItems: e.scopeItems || [] };
    }),
  };
}
