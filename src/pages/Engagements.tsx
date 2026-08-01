import React, { useState } from 'react';
import { useApp } from '../store/AppContext';
import { Engagement, EngagementPhase, EngagementStatus, TeamRole, ScopeItem, TeamMember } from '../types/index';
import { Plus, Target, Trash2, Calendar, User, Shield, Users, Crosshair, Pencil, Check } from 'lucide-react';
import { Modal } from '../components/Modal';
import { PhaseTracker } from '../components/PhaseTracker';
import { v4 as uuidv4 } from 'uuid';
import { colors, sev, rating } from '../theme';

const ROLES: TeamRole[] = ['lead', 'operator', 'analyst', 'reporter', 'observer'];
const STATUSES: EngagementStatus[] = ['draft', 'active', 'paused', 'complete', 'archived'];
const SCOPE_TYPES: ScopeItem['type'][] = ['cidr', 'ip-range', 'domain', 'url', 'api', 'application', 'physical'];

const statusColor: Record<EngagementStatus, string> = {
  draft: colors.faint,
  active: colors.signal,
  paused: sev.medium,
  complete: sev.low,
  archived: colors.mute,
};

const RoleBadge: React.FC<{ role: TeamRole }> = ({ role }) => {
  const map: Record<TeamRole, string> = {
    lead: colors.signal,
    operator: colors.paper,
    analyst: colors.mute,
    reporter: sev.medium,
    observer: colors.faint,
  };
  const c = map[role];
  return (
    <span className="badge text-[9px]" style={{ color: c, borderColor: c, background: `${c}14` }}>
      {role}
    </span>
  );
};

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
    <div className="space-y-8">
      {/* Structural page header — not a card */}
      <div className="flex items-end justify-between gap-4 pb-6 border-b border-edge">
        <div>
          <h1 className="text-2xl font-semibold flex items-center gap-2" style={{ color: colors.paper }}>
            <Target className="w-5 h-5" style={{ color: colors.signal }} />
            Operation & Engagement Manager
          </h1>
          <p className="text-sm text-mute mt-1">Define operational scope, rules of engagement, team, and track lifecycle phases.</p>
        </div>
        <button onClick={openCreate} className="btn btn-primary">
          <Plus className="w-4 h-4" /> New Engagement
        </button>
      </div>

      {/* Active Phase Tracker Banner */}
      {activeEngagement && (
        <div className="space-y-3">
          <div className="text-[10px] font-mono uppercase tracking-widest text-mute">Active Engagement Phase</div>
          <PhaseTracker currentPhase={activeEngagement.phase} onPhaseChange={handlePhaseChange} />
        </div>
      )}

      {/* Engagement Cards List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {state.engagements.length === 0 && (
          <div className="border border-edge bg-panel px-6 py-10 text-center text-mute col-span-2">
            <Target className="w-8 h-8 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No engagements yet. Create one to begin operations.</p>
          </div>
        )}
        {state.engagements.map((eng) => {
          const isActive = eng.id === state.activeEngagementId;
          const targets = state.targets.filter((t) => t.engagementId === eng.id);
          const findings = state.findings.filter((f) => f.engagementId === eng.id);
          const paths = state.attackPaths.filter((p) => p.engagementId === eng.id);
          const critical = findings.filter((f) => f.severity === 'critical' || f.severity === 'high').length;
          return (
            <div
              key={eng.id}
              className="border bg-panel p-6 space-y-4 transition-colors duration-100"
              style={{ borderColor: isActive ? colors.signal : colors.edge }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-base" style={{ color: colors.paper }}>{eng.name}</h3>
                    {isActive && (
                      <span className="badge text-[9px]" style={{ color: colors.signal, borderColor: colors.signal, background: `${colors.signal}14` }}>
                        Active
                      </span>
                    )}
                    <span className="badge text-[9px]" style={{ color: statusColor[eng.status], borderColor: statusColor[eng.status], background: `${statusColor[eng.status]}14` }}>
                      {eng.status}
                    </span>
                  </div>
                  <p className="text-xs font-mono mt-1 flex items-center gap-1" style={{ color: colors.signal }}>
                    <Shield className="w-3 h-3" /> Client: {eng.client}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {!isActive && (
                    <button onClick={() => dispatch({ type: 'SET_ACTIVE_ENGAGEMENT', payload: eng.id })} className="btn btn-outline text-[11px] !h-7 !px-2 font-mono">
                      Select
                    </button>
                  )}
                  <button onClick={() => openEdit(eng)} className="btn btn-ghost !h-7 !w-7 !px-0" title="Edit">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button onClick={() => dispatch({ type: 'DELETE_ENGAGEMENT', payload: eng.id })} className="btn btn-ghost !h-7 !w-7 !px-0 text-sev-critical" title="Delete">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-mute line-clamp-2">{eng.description}</p>

              {/* Status & KPI strip */}
              <div className="grid grid-cols-4 gap-2 text-center font-mono py-3 border-y border-edge">
                <div>
                  <div className="text-base font-semibold" style={{ color: colors.signal }}>{targets.length}</div>
                  <div className="text-[9px] text-faint uppercase tracking-widest">Targets</div>
                </div>
                <div>
                  <div className="text-base font-semibold" style={{ color: colors.paper }}>{findings.length}</div>
                  <div className="text-[9px] text-faint uppercase tracking-widest">Findings</div>
                </div>
                <div>
                  <div className="text-base font-semibold" style={{ color: sev.critical }}>{critical}</div>
                  <div className="text-[9px] text-faint uppercase tracking-widest">Crit/High</div>
                </div>
                <div>
                  <div className="text-base font-semibold" style={{ color: colors.mute }}>{paths.length}</div>
                  <div className="text-[9px] text-faint uppercase tracking-widest">Paths</div>
                </div>
              </div>

              {/* Scope & Details */}
              <div className="grid grid-cols-2 gap-4 text-xs font-mono px-3 py-3 bg-ink border border-edge">
                <div>
                  <span className="section-label block">Scope</span>
                  <span className="text-mute truncate block">{eng.scope || 'N/A'}</span>
                  {(eng.scopeItems?.length > 0) && (
                    <span className="text-faint block mt-1">
                      <span style={{ color: colors.signal }}>{inScopeCount(eng)} in</span> / {outScopeCount(eng)} out
                    </span>
                  )}
                </div>
                <div>
                  <span className="section-label block">Dates</span>
                  <span className="text-mute flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-faint" />
                    {eng.startDate} → {eng.endDate}
                  </span>
                  <span className="text-faint block mt-1">Status:
                    <select
                      className="bg-ink border border-edge text-paper ml-1 px-1 py-0.5 text-[11px] cursor-pointer focus:outline-none"
                      value={eng.status}
                      onChange={(e) => handleStatusChange(eng, e.target.value as EngagementStatus)}
                    >
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </span>
                </div>
              </div>

              {/* Team Members */}
              <div className="flex items-center justify-between text-xs pt-3 text-mute border-t border-edge">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Users className="w-3.5 h-3.5 text-faint" />
                  {eng.teamMembers.length === 0 ? (
                    <span className="text-faint">No operators</span>
                  ) : (
                    eng.teamMembers.map((m) => (
                      <span key={m.id} className="flex items-center gap-1">
                        <span className="text-paper">{m.name}</span>
                        <RoleBadge role={m.role} />
                      </span>
                    ))
                  )}
                </div>
                <span className="font-mono uppercase text-[10px] flex items-center gap-1" style={{ color: colors.signal }}>
                  <User className="w-3 h-3" /> {eng.phase}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal: New/Edit Engagement Form */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? 'Edit Engagement' : 'Create New Red Team Engagement'}>
        <form onSubmit={handleSave} className="space-y-4 text-xs max-h-[70vh] overflow-y-auto pr-2">
          <div>
            <label className="block text-paper font-medium mb-1">Engagement Name *</label>
            <input type="text" required className="input-field" placeholder="e.g. Q3 Internal Network Security Ops" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-paper font-medium mb-1">Client / Organization *</label>
              <input type="text" required className="input-field" placeholder="e.g. Acme Financial Inc" value={formData.client} onChange={(e) => setFormData({ ...formData, client: e.target.value })} />
            </div>
            <div>
              <label className="block text-paper font-medium mb-1">Team Members (comma separated)</label>
              <input type="text" className="input-field" placeholder="Alex, Sam, Jordan" value={formData.teamMembers} onChange={(e) => setFormData({ ...formData, teamMembers: e.target.value })} />
            </div>
          </div>

          {/* Structured Scope Items */}
          <div className="px-3 py-3 bg-panel border border-edge">
            <div className="flex items-center justify-between mb-3">
              <span className="font-medium text-paper flex items-center gap-1.5">
                <Crosshair className="w-3.5 h-3.5" style={{ color: colors.signal }} /> Assessment Scope Items
              </span>
              <button type="button" onClick={addScopeItem} className="btn btn-outline text-[10px] !h-6 !px-2">
                <Plus className="w-3 h-3" /> Add Scope
              </button>
            </div>
            {formData.scopeItems.length === 0 && (
              <p className="text-[11px] text-mute">No structured scope items. Add IP ranges, domains, URLs, or APIs.</p>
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
                  className="input-field flex-1 !py-1.5 font-mono"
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
                  className="badge text-[9px] whitespace-nowrap cursor-pointer"
                  style={{
                    color: item.inScope ? colors.signal : sev.critical,
                    borderColor: item.inScope ? colors.signal : sev.critical,
                    background: item.inScope ? `${colors.signal}14` : `${sev.critical}14`,
                  }}
                >
                  {item.inScope ? 'IN' : 'OUT'}
                </button>
                <button type="button" onClick={() => setFormData({ ...formData, scopeItems: formData.scopeItems.filter((s) => s.id !== item.id) })} className="btn btn-ghost !h-6 !w-6 !px-0 text-sev-critical">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-paper font-medium mb-1">Operational Scope (free text)</label>
            <textarea className="input-field h-16" placeholder="Narrative scope description" value={formData.scope} onChange={(e) => setFormData({ ...formData, scope: e.target.value })} />
          </div>

          <div>
            <label className="block text-paper font-medium mb-1">Rules of Engagement (RoE)</label>
            <textarea className="input-field h-16" placeholder="Allowed/disallowed techniques, notification triggers, exfiltration rules" value={formData.rulesOfEngagement} onChange={(e) => setFormData({ ...formData, rulesOfEngagement: e.target.value })} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-paper font-medium mb-1">Start Date</label>
              <input type="date" className="input-field" value={formData.startDate} onChange={(e) => setFormData({ ...formData, startDate: e.target.value })} />
            </div>
            <div>
              <label className="block text-paper font-medium mb-1">End Date</label>
              <input type="date" className="input-field" value={formData.endDate} onChange={(e) => setFormData({ ...formData, endDate: e.target.value })} />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-edge">
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-outline">Cancel</button>
            <button type="submit" className="btn btn-primary"><Check className="w-4 h-4" /> {editingId ? 'Update Engagement' : 'Create Engagement'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Engagements;
