import React, { useState } from 'react';
import { useApp } from '../store/AppContext';
import { Engagement, EngagementPhase, EngagementStatus, TeamRole, ScopeItem, TeamMember } from '../types/index';
import { Plus, Target, Trash2, Calendar, User, Shield, Users, Crosshair, Pencil, Check, Copy } from 'lucide-react';
import { Modal } from '../components/Modal';
import { PhaseTracker } from '../components/PhaseTracker';
import { v4 as uuidv4 } from 'uuid';

const HTB = '#7dd33b';
const HTB_DARK_BG = '#11161f';
const HTB_BORDER = '#1f2937';

const ROLES: TeamRole[] = ['lead', 'operator', 'analyst', 'reporter', 'observer'];
const STATUSES: EngagementStatus[] = ['draft', 'active', 'paused', 'complete', 'archived'];
const SCOPE_TYPES: ScopeItem['type'][] = ['cidr', 'ip-range', 'domain', 'url', 'api', 'application', 'physical'];

interface EngagementForm {
  name: string;
  client: string;
  description: string;
  scope: string;
  rulesOfEngagement: string;
  startDate: string;
  endDate: string;
  teamMembers: string;
  scopeItems: ScopeItem[];
}

const emptyForm = (): EngagementForm => ({
  name: '',
  client: '',
  description: '',
  scope: '',
  rulesOfEngagement: '',
  startDate: new Date().toISOString().split('T')[0],
  endDate: '',
  teamMembers: '',
  scopeItems: [],
});

const RoleBadge: React.FC<{ role: TeamRole }> = ({ role }) => {
  const map: Record<TeamRole, string> = {
    lead: HTB,
    operator: '#5da7ff',
    analyst: '#a78bfa',
    reporter: '#f0a65a',
    observer: '#64748b',
  };
  return (
    <span
      className="px-1.5 py-0.5 rounded text-[9px] font-mono uppercase font-bold"
      style={{ background: `${map[role]}18`, color: map[role], border: `1px solid ${map[role]}40` }}
    >
      {role}
    </span>
  );
};

export const Engagements: React.FC = () => {
  const { state, dispatch, activeEngagement } = useApp();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<EngagementForm>(emptyForm());

  const openCreate = () => { setEditingId(null); setFormData(emptyForm()); setIsModalOpen(true); };

  const openEdit = (eng: Engagement) => {
    setEditingId(eng.id);
    setFormData({
      name: eng.name,
      client: eng.client,
      description: eng.description,
      scope: eng.scope,
      rulesOfEngagement: eng.rulesOfEngagement,
      startDate: eng.startDate,
      endDate: eng.endDate,
      teamMembers: eng.teamMembers.map((m) => m.name).join(', '),
      scopeItems: eng.scopeItems || [],
    });
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();

    const teamMembers: TeamMember[] = formData.teamMembers
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name, i) => ({
        id: uuidv4(),
        name,
        role: (['lead', 'operator', 'analyst', 'reporter', 'observer'][i] as TeamRole) || 'operator',
      }));

    const scopeItems: ScopeItem[] = formData.scopeItems;

    if (editingId) {
      const existing = state.engagements.find((e) => e.id === editingId);
      if (!existing) return;
      const updated: Engagement = {
        ...existing,
        name: formData.name,
        client: formData.client,
        description: formData.description,
        scope: formData.scope,
        scopeItems,
        rulesOfEngagement: formData.rulesOfEngagement,
        startDate: formData.startDate,
        endDate: formData.endDate || formData.startDate,
        teamMembers,
        updatedAt: now,
      };
      dispatch({ type: 'UPDATE_ENGAGEMENT', payload: updated });
      dispatch({ type: 'ADD_ACTIVITY', payload: { engagementId: editingId, action: 'Updated Engagement', details: `Updated "${updated.name}"`, user: 'Operator', category: 'engagement' } });
    } else {
      const newEng: Engagement = {
        id: uuidv4(),
        name: formData.name,
        client: formData.client,
        description: formData.description,
        scope: formData.scope,
        scopeItems,
        rulesOfEngagement: formData.rulesOfEngagement,
        status: 'active',
        phase: 'planning',
        startDate: formData.startDate,
        endDate: formData.endDate || formData.startDate,
        teamMembers,
        targetIds: [],
        findingIds: [],
        createdAt: now,
        updatedAt: now,
      };

      dispatch({ type: 'ADD_ENGAGEMENT', payload: newEng });
      dispatch({
        type: 'ADD_ACTIVITY',
        payload: { engagementId: newEng.id, action: 'Created Engagement', details: `Created operation "${newEng.name}" for ${newEng.client}`, user: 'Operator', category: 'engagement' },
      });
    }

    setIsModalOpen(false);
    setFormData(emptyForm());
  };

  const handlePhaseChange = (phase: EngagementPhase) => {
    if (!activeEngagement) return;
    const updated = { ...activeEngagement, phase, updatedAt: new Date().toISOString() };
    dispatch({ type: 'UPDATE_ENGAGEMENT', payload: updated });
    dispatch({ type: 'ADD_ACTIVITY', payload: { engagementId: activeEngagement.id, action: 'Phase Changed', details: `Moved to ${phase}`, user: 'Operator', category: 'engagement' } });
  };

  const handleStatusChange = (eng: Engagement, status: EngagementStatus) => {
    dispatch({ type: 'UPDATE_ENGAGEMENT', payload: { ...eng, status, updatedAt: new Date().toISOString() } });
  };

  const addScopeItem = () => {
    setFormData({
      ...formData,
      scopeItems: [...formData.scopeItems, { id: uuidv4(), type: 'cidr', value: '', inScope: true }],
    });
  };

  const inScopeCount = (eng: Engagement) => (eng.scopeItems || []).filter((s) => s.inScope).length;
  const outScopeCount = (eng: Engagement) => (eng.scopeItems || []).filter((s) => !s.inScope).length;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex items-center justify-between glass-panel p-5">
        <div>
          <h1 className="text-xl font-bold font-mono text-slate-100 flex items-center gap-2">
            <Target className="w-5 h-5" style={{ color: HTB }} />
            Operation & Engagement Manager
          </h1>
          <p className="text-xs text-slate-400">Define operational scope, rules of engagement, team, and track lifecycle phases.</p>
        </div>
        <button onClick={openCreate} className="btn btn-primary">
          <Plus className="w-4 h-4" /> New Engagement
        </button>
      </div>

      {/* Active Phase Tracker Banner */}
      {activeEngagement && (
        <div className="space-y-2">
          <div className="text-xs font-mono text-slate-400 px-1">ACTIVE ENGAGEMENT PHASE:</div>
          <PhaseTracker currentPhase={activeEngagement.phase} onPhaseChange={handlePhaseChange} />
        </div>
      )}

      {/* Engagement Cards List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {state.engagements.length === 0 && (
          <div className="glass-panel p-10 text-center text-slate-500 col-span-2">
            <Target className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No engagements yet. Create one to begin operations.</p>
          </div>
        )}
        {state.engagements.map((eng) => {
          const isActive = eng.id === state.activeEngagementId;
          const targets = state.targets.filter((t) => t.engagementId === eng.id);
          const findings = state.findings.filter((f) => f.engagementId === eng.id);
          const paths = state.attackPaths.filter((p) => p.engagementId === eng.id);
          const critical = findings.filter((f) => f.severity === 'critical').length + findings.filter((f) => f.severity === 'high').length;
          return (
            <div
              key={eng.id}
              className="glass-panel p-6 space-y-4 transition-all"
              style={{
                border: isActive ? `1px solid rgba(125,211,59,0.4)` : `1px solid ${HTB_BORDER}`,
              }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-100 text-lg">{eng.name}</h3>
                    {isActive && (
                      <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded font-bold" style={{ background: 'rgba(125,211,59,0.12)', color: HTB, border: `1px solid rgba(125,211,59,0.4)` }}>
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-mono mt-0.5" style={{ color: HTB }}>Client: {eng.client}</p>
                </div>

                <div className="flex items-center gap-2">
                  {!isActive && (
                    <button onClick={() => dispatch({ type: 'SET_ACTIVE_ENGAGEMENT', payload: eng.id })} className="btn btn-outline text-xs py-1">
                      Select
                    </button>
                  )}
                  <button onClick={() => openEdit(eng)} className="text-slate-500 hover:text-slate-200 p-1" title="Edit">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button onClick={() => dispatch({ type: 'DELETE_ENGAGEMENT', payload: eng.id })} className="text-slate-500 hover:text-red-400 p-1" title="Delete">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">{eng.description}</p>

              {/* Status & KPI strip */}
              <div className="grid grid-cols-4 gap-2 text-center font-mono" style={{ borderBottom: `1px solid ${HTB_BORDER}`, paddingBottom: '12px' }}>
                <div>
                  <div className="text-base font-bold" style={{ color: HTB }}>{targets.length}</div>
                  <div className="text-[9px] text-slate-500 uppercase">Targets</div>
                </div>
                <div>
                  <div className="text-base font-bold text-slate-200">{findings.length}</div>
                  <div className="text-[9px] text-slate-500 uppercase">Findings</div>
                </div>
                <div>
                  <div className="text-base font-bold" style={{ color: '#f47070' }}>{critical}</div>
                  <div className="text-[9px] text-slate-500 uppercase">Crit/High</div>
                </div>
                <div>
                  <div className="text-base font-bold" style={{ color: '#a78bfa' }}>{paths.length}</div>
                  <div className="text-[9px] text-slate-500 uppercase">Paths</div>
                </div>
              </div>

              {/* Scope & Details */}
              <div className="grid grid-cols-2 gap-3 text-xs p-3 rounded-lg font-mono" style={{ background: HTB_DARK_BG, border: `1px solid ${HTB_BORDER}` }}>
                <div>
                  <span className="text-slate-500 block">SCOPE:</span>
                  <span className="text-slate-300 truncate block">{eng.scope || 'N/A'}</span>
                  {(eng.scopeItems?.length > 0) && (
                    <span className="text-slate-500 block mt-1">
                      <span style={{ color: HTB }}>{inScopeCount(eng)} in</span> / {outScopeCount(eng)} out
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-slate-500 block">DATES:</span>
                  <span className="text-slate-300 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-slate-500" />
                    {eng.startDate} → {eng.endDate}
                  </span>
                  <span className="text-slate-500 block mt-1">STATUS:
                    <select
                      className="bg-transparent border-none text-slate-300 ml-1 focus:outline-none cursor-pointer"
                      value={eng.status}
                      onChange={(e) => handleStatusChange(eng, e.target.value as EngagementStatus)}
                    >
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </span>
                </div>
              </div>

              {/* Team Members */}
              <div className="flex items-center justify-between text-xs text-slate-400 pt-2" style={{ borderTop: `1px solid ${HTB_BORDER}` }}>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Users className="w-3.5 h-3.5 text-slate-500" />
                  {eng.teamMembers.length === 0 ? (
                    <span className="text-slate-500">No operators</span>
                  ) : (
                    eng.teamMembers.map((m) => (
                      <span key={m.id} className="flex items-center gap-1">
                        <span className="text-slate-300">{m.name}</span>
                        <RoleBadge role={m.role} />
                      </span>
                    ))
                  )}
                </div>
                <span className="font-mono uppercase" style={{ color: HTB }}>{eng.phase}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal: New/Edit Engagement Form */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? 'Edit Engagement' : 'Create New Red Team Engagement'}>
        <form onSubmit={handleSave} className="space-y-4 text-xs max-h-[70vh] overflow-y-auto pr-2">
          <div>
            <label className="block text-slate-300 font-medium mb-1">Engagement Name *</label>
            <input type="text" required className="input-field" placeholder="e.g. Q3 Internal Network Security Ops" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Client / Organization *</label>
              <input type="text" required className="input-field" placeholder="e.g. Acme Financial Inc" value={formData.client} onChange={(e) => setFormData({ ...formData, client: e.target.value })} />
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">Team Members (comma separated)</label>
              <input type="text" className="input-field" placeholder="Alex, Sam, Jordan" value={formData.teamMembers} onChange={(e) => setFormData({ ...formData, teamMembers: e.target.value })} />
            </div>
          </div>

          {/* Structured Scope Items */}
          <div className="p-3 rounded-lg" style={{ background: HTB_DARK_BG, border: `1px solid ${HTB_BORDER}` }}>
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-slate-300 flex items-center gap-1.5">
                <Crosshair className="w-3.5 h-3.5" style={{ color: HTB }} /> Assessment Scope Items
              </span>
              <button type="button" onClick={addScopeItem} className="btn btn-outline text-[10px] py-1">
                <Plus className="w-3 h-3" /> Add Scope
              </button>
            </div>
            {formData.scopeItems.length === 0 && (
              <p className="text-[11px] text-slate-500">No structured scope items. Add IP ranges, domains, URLs, or APIs.</p>
            )}
            {formData.scopeItems.map((item, idx) => (
              <div key={item.id} className="flex items-center gap-2 mb-2">
                <select
                  className="input-field w-28 !py-1.5"
                  value={item.type}
                  onChange={(e) => {
                    const updated = [...formData.scopeItems];
                    updated[idx] = { ...item, type: e.target.value as ScopeItem['type'] };
                    setFormData({ ...formData, scopeItems: updated });
                  }}
                >
                  {SCOPE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                <input
                  type="text"
                  className="input-field flex-1 !py-1.5"
                  placeholder="10.10.0.0/24, example.com, https://app.example.com"
                  value={item.value}
                  onChange={(e) => {
                    const updated = [...formData.scopeItems];
                    updated[idx] = { ...item, value: e.target.value };
                    setFormData({ ...formData, scopeItems: updated });
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    const updated = [...formData.scopeItems];
                    updated[idx] = { ...item, inScope: !item.inScope };
                    setFormData({ ...formData, scopeItems: updated });
                  }}
                  className={`px-2 py-1.5 rounded text-[9px] font-mono font-bold whitespace-nowrap ${item.inScope ? '' : 'opacity-60'}`}
                  style={{ background: item.inScope ? 'rgba(125,211,59,0.12)' : 'rgba(244,112,112,0.12)', color: item.inScope ? HTB : '#f47070', border: `1px solid ${item.inScope ? 'rgba(125,211,59,0.4)' : 'rgba(244,112,112,0.4)'}` }}
                >
                  {item.inScope ? 'IN' : 'OUT'}
                </button>
                <button type="button" onClick={() => setFormData({ ...formData, scopeItems: formData.scopeItems.filter((s) => s.id !== item.id) })} className="text-slate-500 hover:text-red-400">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Operational Scope (free text)</label>
            <textarea className="input-field h-16" placeholder="Narrative scope description" value={formData.scope} onChange={(e) => setFormData({ ...formData, scope: e.target.value })} />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Rules of Engagement (RoE)</label>
            <textarea className="input-field h-16" placeholder="Allowed/disallowed techniques, notification triggers, exfiltration rules" value={formData.rulesOfEngagement} onChange={(e) => setFormData({ ...formData, rulesOfEngagement: e.target.value })} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Start Date</label>
              <input type="date" className="input-field" value={formData.startDate} onChange={(e) => setFormData({ ...formData, startDate: e.target.value })} />
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">End Date</label>
              <input type="date" className="input-field" value={formData.endDate} onChange={(e) => setFormData({ ...formData, endDate: e.target.value })} />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4" style={{ borderTop: `1px solid ${HTB_BORDER}` }}>
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-outline">Cancel</button>
            <button type="submit" className="btn btn-primary"><Check className="w-4 h-4" /> {editingId ? 'Update Engagement' : 'Create Engagement'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};