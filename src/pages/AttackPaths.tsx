import React, { useState } from 'react';
import { useApp } from '../store/AppContext';
import { GitMerge, Plus, ArrowRight, ShieldAlert, Server, Trash2, Pencil, Check, X, Workflow, Crosshair, Network } from 'lucide-react';
import { Modal } from '../components/Modal';
import { AttackPath, AttackPathNode, AttackPathEdge, Severity, MitreTactic } from '../types/index';
import { MITRE_TACTICS } from '../data/mitreAttack';
import { v4 as uuidv4 } from 'uuid';

const HTB = '#7dd33b';
const PURPLE = '#a78bfa';
const RED = '#f47070';
const AMBER = '#f0a65a';
const BLUE = '#5da7ff';
const BORDER = '#1f2937';
const DARK_BG = '#0a0e14';
const PANEL_BG2 = '#11161f';

type NodeType = AttackPathNode['type'];

const NODE_TYPES: { type: NodeType; label: string; color: string }[] = [
  { type: 'entry', label: 'Entry Point', color: BLUE },
  { type: 'target', label: 'Target / Asset', color: AMBER },
  { type: 'technique', label: 'Technique / Tactic', color: PURPLE },
  { type: 'objective', label: 'Objective / Crown Jewel', color: RED },
];

const RISKS: Severity[] = ['critical', 'high', 'medium', 'low', 'info'];

interface PlannerState {
  id: string | null;
  name: string;
  description: string;
  riskLevel: Severity;
  mitreTactics: string[];
  nodes: AttackPathNode[];
  edges: AttackPathEdge[];
}

const emptyPlanner = (): PlannerState => ({
  id: null,
  name: '',
  description: '',
  riskLevel: 'high',
  mitreTactics: ['TA0001'],
  nodes: [
    { id: 'n1', type: 'entry', label: 'Internet Attacker', x: 100, y: 100 },
    { id: 'n2', type: 'target', label: 'Web Gateway', x: 300, y: 100 },
    { id: 'n3', type: 'objective', label: 'Domain Controller (DC01)', x: 700, y: 100 },
  ],
  edges: [
    { id: 'e1', source: 'n1', target: 'n2', label: 'Initial Access' },
    { id: 'e2', source: 'n2', target: 'n3', label: 'Compromise' },
  ],
});

const nodeTypeMeta = (type: NodeType) => NODE_TYPES.find((n) => n.type === type) || NODE_TYPES[1];

export const AttackPaths: React.FC = () => {
  const { activeEngagement, activeAttackPaths, dispatch } = useApp();
  const [isPlannerOpen, setIsPlannerOpen] = useState(false);
  const [planner, setPlanner] = useState<PlannerState>(emptyPlanner());
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [isDeleteConfirm, setIsDeleteConfirm] = useState<string | null>(null);

  const openCreate = () => {
    setPlanner(emptyPlanner());
    setIsPlannerOpen(true);
  };

  const openEdit = (path: AttackPath) => {
    setPlanner({
      id: path.id,
      name: path.name,
      description: path.description,
      riskLevel: path.riskLevel,
      mitreTactics: path.mitreTactics || [],
      nodes: path.nodes.map((n) => ({ ...n })),
      edges: path.edges.map((e) => ({ ...e })),
    });
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setIsPlannerOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEngagement) return;
    if (!planner.name.trim()) return;
    if (planner.nodes.length < 2) return;

    const now = new Date().toISOString();

    if (planner.id) {
      const existing = activeAttackPaths.find((p) => p.id === planner.id);
      if (!existing) return;
      const updated: AttackPath = {
        ...existing,
        name: planner.name,
        description: planner.description,
        riskLevel: planner.riskLevel,
        mitreTactics: planner.mitreTactics,
        nodes: planner.nodes,
        edges: planner.edges,
        updatedAt: now,
      };
      dispatch({ type: 'UPDATE_ATTACK_PATH', payload: updated });
      dispatch({ type: 'ADD_ACTIVITY', payload: { engagementId: activeEngagement.id, action: 'Updated Attack Path', details: `Updated "${updated.name}"`, user: 'Operator', category: 'exploit' } });
    } else {
      const newPath: AttackPath = {
        id: uuidv4(),
        engagementId: activeEngagement.id,
        name: planner.name,
        description: planner.description,
        riskLevel: planner.riskLevel,
        mitreTactics: planner.mitreTactics,
        nodes: planner.nodes,
        edges: planner.edges,
        createdAt: now,
        updatedAt: now,
      };
      dispatch({ type: 'ADD_ATTACK_PATH', payload: newPath });
      dispatch({ type: 'ADD_ACTIVITY', payload: { engagementId: activeEngagement.id, action: 'Created Attack Path', details: `Mapped "${newPath.name}"`, user: 'Operator', category: 'exploit' } });
    }

    setIsPlannerOpen(false);
  };

  const handleDelete = (id: string) => {
    dispatch({ type: 'DELETE_ATTACK_PATH', payload: id });
    setIsDeleteConfirm(null);
  };

  // ── Node operations ──
  const addNode = () => {
    const idx = planner.nodes.length + 1;
    const node: AttackPathNode = {
      id: `n-${uuidv4().slice(0, 8)}`,
      type: 'technique',
      label: `New Stage ${idx}`,
      x: 100 + (planner.nodes.length % 5) * 150,
      y: 100,
    };
    setPlanner((prev) => ({ ...prev, nodes: [...prev.nodes, node] }));
    setSelectedNodeId(node.id);
  };

  const updateNode = (id: string, patch: Partial<AttackPathNode>) => {
    setPlanner((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
    }));
  };

  const removeNode = (id: string) => {
    setPlanner((prev) => ({
      ...prev,
      nodes: prev.nodes.filter((n) => n.id !== id),
      edges: prev.edges.filter((e) => e.source !== id && e.target !== id),
    }));
    if (selectedNodeId === id) setSelectedNodeId(null);
  };

  const moveNode = (id: string, dir: -1 | 1) => {
    setPlanner((prev) => {
      const idx = prev.nodes.findIndex((n) => n.id === id);
      const t = idx + dir;
      if (idx < 0 || t < 0 || t >= prev.nodes.length) return prev;
      const nodes = [...prev.nodes];
      [nodes[idx], nodes[t]] = [nodes[t], nodes[idx]];
      return { ...prev, nodes };
    });
  };

  // ── Edge operations ──
  const addEdge = () => {
    if (planner.nodes.length < 2) return;
    const edge: AttackPathEdge = {
      id: `e-${uuidv4().slice(0, 8)}`,
      source: planner.nodes[0].id,
      target: planner.nodes[planner.nodes.length - 1].id,
      label: 'Next Step',
      probability: 'medium',
      effort: 'medium',
    };
    setPlanner((prev) => ({ ...prev, edges: [...prev.edges, edge] }));
    setSelectedEdgeId(edge.id);
  };

  const updateEdge = (id: string, patch: Partial<AttackPathEdge>) => {
    setPlanner((prev) => ({
      ...prev,
      edges: prev.edges.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  };

  const removeEdge = (id: string) => {
    setPlanner((prev) => ({ ...prev, edges: prev.edges.filter((e) => e.id !== id) }));
    if (selectedEdgeId === id) setSelectedEdgeId(null);
  };

  const toggleTactic = (id: string) => {
    setPlanner((prev) => ({
      ...prev,
      mitreTactics: prev.mitreTactics.includes(id)
        ? prev.mitreTactics.filter((t) => t !== id)
        : [...prev.mitreTactics, id],
    }));
  };

  // Build ordered chain from edges for rendering (topological walk from entry)
  const orderedNodes = (path: AttackPath): AttackPathNode[] => {
    const nodes = path.nodes;
    const edges = path.edges;
    const entry = nodes.find((n) => n.type === 'entry');
    const order: AttackPathNode[] = [];
    const visited = new Set<string>();
    let current = entry || nodes[0];
    while (current && !visited.has(current.id)) {
      order.push(current);
      visited.add(current.id);
      const nextEdge = edges.find((e) => e.source === current.id && !visited.has(e.target));
      current = nextEdge ? nodes.find((n) => n.id === nextEdge.target)! : undefined as any;
    }
    // append any unvisited nodes
    nodes.forEach((n) => { if (!visited.has(n.id)) order.push(n); });
    return order;
  };

  const edgeBetween = (path: AttackPath, from: AttackPathNode, to: AttackPathNode) =>
    path.edges.find((e) => e.source === from.id && e.target === to.id) || path.edges.find((e) => e.source === to.id && e.target === from.id);

  const tacticLabel = (id: string) => MITRE_TACTICS.find((t) => t.id === id)?.name || id;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex items-center justify-between glass-panel p-5">
        <div>
          <h1 className="text-xl font-bold font-mono text-slate-100 flex items-center gap-2">
            <GitMerge className="w-5 h-5" style={{ color: PURPLE }} />
            Attack Path Planner & Graph Visualization
          </h1>
          <p className="text-xs text-slate-400">
            Design and edit custom multi-stage adversary attack chains — add, connect, and configure any number of stages.
          </p>
        </div>
        <button onClick={openCreate} className="btn btn-primary">
          <Plus className="w-4 h-4" /> Create Attack Path
        </button>
      </div>

      {/* Attack Paths List */}
      <div className="space-y-6">
        {activeAttackPaths.length === 0 ? (
          <div className="glass-panel p-10 text-center text-slate-500">
            <Workflow className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No attack paths designed yet. Click "Create Attack Path" to map a custom attack sequence.</p>
          </div>
        ) : (
          activeAttackPaths.map((path) => {
            const order = orderedNodes(path);
            const edgeLabels = order.slice(0, -1).map((n, i) => edgeBetween(path, n, order[i + 1])?.label || 'Next Step');
            return (
              <div key={path.id} className="glass-panel p-6 space-y-4" style={{ border: `1px solid ${BORDER}` }}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-bold text-slate-100 text-lg flex items-center gap-2">
                      {path.name}
                      <span className={`badge font-mono ${path.riskLevel === 'critical' ? 'badge-critical' : path.riskLevel === 'high' ? 'badge-high' : path.riskLevel === 'medium' ? 'badge-medium' : 'badge-low'}`}>{path.riskLevel}</span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">{path.description}</p>
                    {path.mitreTactics && path.mitreTactics.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {path.mitreTactics.map((t) => (
                          <span key={t} className="px-2 py-0.5 rounded text-[9px] font-mono" style={{ background: 'rgba(167,139,250,0.08)', color: PURPLE, border: `1px solid rgba(167,139,250,0.3)` }}>
                            {t} · {tacticLabel(t)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button onClick={() => openEdit(path)} className="btn btn-outline text-xs py-1">
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button onClick={() => setIsDeleteConfirm(path.id)} className="text-slate-500 hover:text-red-400 p-1.5">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Visual Sequence Flow */}
                <div className="p-6 rounded-xl overflow-x-auto" style={{ background: DARK_BG, border: `1px solid ${BORDER}` }}>
                  <div className="flex items-center justify-between min-w-max gap-4">
                    {order.map((node, index) => {
                      const meta = nodeTypeMeta(node.type);
                      return (
                        <React.Fragment key={node.id}>
                          <div className="flex-1 min-w-[150px] p-4 rounded-xl text-center space-y-2 relative shadow-lg" style={{ background: PANEL_BG2, border: `1px solid ${meta.color}55` }}>
                            <div className="w-8 h-8 mx-auto rounded-lg flex items-center justify-center" style={{ background: `${meta.color}14`, border: `1px solid ${meta.color}66` }}>
                              {node.type === 'entry' ? <Server className="w-4 h-4" style={{ color: meta.color }} />
                                : node.type === 'objective' ? <ShieldAlert className="w-4 h-4" style={{ color: meta.color }} />
                                : node.type === 'technique' ? <Workflow className="w-4 h-4" style={{ color: meta.color }} />
                                : <Crosshair className="w-4 h-4" style={{ color: meta.color }} />}
                            </div>
                            <div className="font-semibold text-slate-200 text-xs">{node.label}</div>
                            <div className="text-[9px] font-mono uppercase" style={{ color: meta.color }}>{meta.label}</div>
                            {node.data?.description && <div className="text-[9px] text-slate-500">{node.data.description}</div>}
                          </div>
                          {index < order.length - 1 && (
                            <div className="flex flex-col items-center justify-center">
                              <ArrowRight className="w-5 h-5" style={{ color: meta.color }} />
                              <span className="text-[9px] font-mono text-slate-500 mt-1">{edgeLabels[index]}</span>
                            </div>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Delete confirm */}
      <Modal isOpen={!!isDeleteConfirm} onClose={() => setIsDeleteConfirm(null)} title="Delete Attack Path?">
        <div className="space-y-4 text-xs">
          <p className="text-slate-300">This will permanently remove the attack path and its node/edge mapping. This action cannot be undone.</p>
          <div className="flex justify-end gap-3 pt-4" style={{ borderTop: `1px solid ${BORDER}` }}>
            <button onClick={() => setIsDeleteConfirm(null)} className="btn btn-outline">Cancel</button>
            <button onClick={() => isDeleteConfirm && handleDelete(isDeleteConfirm)} className="btn" style={{ background: 'rgba(244,112,112,0.15)', color: RED, border: `1px solid ${RED}55` }}>
              <Trash2 className="w-4 h-4" /> Delete Path
            </button>
          </div>
        </div>
      </Modal>

      {/* Planner Modal */}
      <Modal isOpen={isPlannerOpen} onClose={() => setIsPlannerOpen(false)} title={planner.id ? 'Edit Attack Path' : 'Create Custom Attack Path'} size="lg">
        <form onSubmit={handleSave} className="space-y-4 text-xs max-h-[75vh] overflow-y-auto pr-2">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-slate-300 font-medium mb-1">Attack Path Name *</label>
              <input type="text" required className="input-field" placeholder="e.g. Web RCE to Active Directory Domain Admin" value={planner.name} onChange={(e) => setPlanner({ ...planner, name: e.target.value })} />
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">Overall Risk Level</label>
              <select className="input-field" value={planner.riskLevel} onChange={(e) => setPlanner({ ...planner, riskLevel: e.target.value as Severity })}>
                {RISKS.map((r) => <option key={r} value={r}>{r.toUpperCase()}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Path Description</label>
            <textarea className="input-field h-14" placeholder="Explain how the adversary moves through the chain" value={planner.description} onChange={(e) => setPlanner({ ...planner, description: e.target.value })} />
          </div>

          {/* MITRE Tactics */}
          <div className="p-3 rounded-lg" style={{ background: PANEL_BG2, border: `1px solid ${BORDER}` }}>
            <span className="font-bold text-slate-300 mb-2 block">MITRE TACTICS INVOLVED</span>
            <div className="flex flex-wrap gap-1.5">
              {MITRE_TACTICS.map((t) => {
                const on = planner.mitreTactics.includes(t.id);
                return (
                  <button
                    type="button"
                    key={t.id}
                    onClick={() => toggleTactic(t.id)}
                    className="px-2 py-1 rounded-lg text-[10px] font-mono transition-all"
                    style={on
                      ? { background: 'rgba(167,139,250,0.12)', color: PURPLE, border: `1px solid rgba(167,139,250,0.4)` }
                      : { background: DARK_BG, color: '#64748b', border: `1px solid ${BORDER}` }}
                  >
                    {t.id} · {t.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Nodes + Edges Editor */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Nodes */}
            <div className="p-3 rounded-lg" style={{ background: PANEL_BG2, border: `1px solid ${BORDER}` }}>
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-slate-300 flex items-center gap-1.5">
                  <Crosshair className="w-3.5 h-3.5" style={{ color: HTB }} /> NODES ({planner.nodes.length})
                </span>
                <button type="button" onClick={addNode} className="btn btn-outline text-[10px] py-1">
                  <Plus className="w-3 h-3" /> Add Node
                </button>
              </div>
              {planner.nodes.length === 0 && <p className="text-[11px] text-slate-500">No nodes. Add at least 2 to build a chain.</p>}
              <div className="space-y-2">
                {planner.nodes.map((node, idx) => {
                  const meta = nodeTypeMeta(node.type);
                  const isSelected = selectedNodeId === node.id;
                  return (
                    <div key={node.id} className="p-2 rounded-lg" style={{ background: DARK_BG, border: `1px solid ${isSelected ? meta.color : BORDER}` }}>
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <span className="text-[9px] font-mono text-slate-500 w-6">N{idx + 1}</span>
                        <select className="input-field !py-0.5 flex-1" value={node.type} onChange={(e) => updateNode(node.id, { type: e.target.value as NodeType })}>
                          {NODE_TYPES.map((nt) => <option key={nt.type} value={nt.type}>{nt.label}</option>)}
                        </select>
                        <button type="button" onClick={() => moveNode(node.id, -1)} className="text-slate-500 hover:text-slate-200 px-0.5" title="Up">▲</button>
                        <button type="button" onClick={() => moveNode(node.id, 1)} className="text-slate-500 hover:text-slate-200 px-0.5" title="Down">▼</button>
                        <button type="button" onClick={() => removeNode(node.id)} className="text-slate-500 hover:text-red-400 px-0.5" title="Remove">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <input type="text" className="input-field !py-1" placeholder="Node label" value={node.label} onChange={(e) => updateNode(node.id, { label: e.target.value })} />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Edges */}
            <div className="p-3 rounded-lg" style={{ background: PANEL_BG2, border: `1px solid ${BORDER}` }}>
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-slate-300 flex items-center gap-1.5">
                  <Network className="w-3.5 h-3.5" style={{ color: PURPLE }} /> CONNECTIONS ({planner.edges.length})
                </span>
                <button type="button" onClick={addEdge} className="btn btn-outline text-[10px] py-1">
                  <Plus className="w-3 h-3" /> Link Nodes
                </button>
              </div>
              {planner.edges.length === 0 && <p className="text-[11px] text-slate-500">Connect nodes with edges to define the chain direction.</p>}
              <div className="space-y-2">
                {planner.edges.map((edge) => (
                  <div key={edge.id} className="p-2 rounded-lg" style={{ background: DARK_BG, border: `1px solid ${BORDER}` }}>
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <select className="input-field !py-0.5 flex-1" value={edge.source} onChange={(e) => updateEdge(edge.id, { source: e.target.value })}>
                        {planner.nodes.map((n, i) => <option key={n.id} value={n.id}>{`N${i + 1} · ${n.label}`}</option>)}
                      </select>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                      <select className="input-field !py-0.5 flex-1" value={edge.target} onChange={(e) => updateEdge(edge.id, { target: e.target.value })}>
                        {planner.nodes.map((n, i) => <option key={n.id} value={n.id}>{`N${i + 1} · ${n.label}`}</option>)}
                      </select>
                      <button type="button" onClick={() => removeEdge(edge.id)} className="text-slate-500 hover:text-red-400 px-0.5" title="Remove">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input type="text" className="input-field !py-1 flex-1" placeholder="Edge label (e.g. Exploit)" value={edge.label || ''} onChange={(e) => updateEdge(edge.id, { label: e.target.value })} />
                      <select className="input-field !py-1 w-24" value={edge.probability || 'medium'} onChange={(e) => updateEdge(edge.id, { probability: e.target.value as any })} title="Success probability">
                        <option value="high">P: High</option>
                        <option value="medium">P: Med</option>
                        <option value="low">P: Low</option>
                      </select>
                      <select className="input-field !py-1 w-24" value={edge.effort || 'medium'} onChange={(e) => updateEdge(edge.id, { effort: e.target.value as any })} title="Effort required">
                        <option value="low">E: Low</option>
                        <option value="medium">E: Med</option>
                        <option value="high">E: High</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {planner.nodes.length < 2 && (
            <p className="text-[11px] text-red-400">Add at least 2 nodes before saving.</p>
          )}

          <div className="flex justify-end gap-3 pt-4" style={{ borderTop: `1px solid ${BORDER}` }}>
            <button type="button" onClick={() => setIsPlannerOpen(false)} className="btn btn-outline">Cancel</button>
            <button type="submit" disabled={planner.nodes.length < 2} className="btn btn-primary">
              <Check className="w-4 h-4" /> {planner.id ? 'Update Attack Path' : 'Save Attack Path'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};