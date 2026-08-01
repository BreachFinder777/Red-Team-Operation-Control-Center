import React, { useState } from 'react';
import { useApp } from '../store/AppContext';
import { GitMerge, Plus, ArrowRight, ShieldAlert, Server, Trash2, Pencil, Check, X, Workflow, Crosshair, Network } from 'lucide-react';
import { Modal } from '../components/Modal';
import { AttackPath, AttackPathNode, AttackPathEdge, Severity } from '../types/index';
import { MITRE_TACTICS } from '../data/mitreAttack';
import { v4 as uuidv4 } from 'uuid';
import { colors, sev, rating } from '../theme';

type NodeType = AttackPathNode['type'];

const NODE_TYPES: { type: NodeType; label: string; color: string }[] = [
  { type: 'entry', label: 'Entry Point', color: sev.low },
  { type: 'target', label: 'Target / Asset', color: sev.medium },
  { type: 'technique', label: 'Technique / Tactic', color: colors.mute },
  { type: 'objective', label: 'Objective / Crown Jewel', color: sev.critical },
];

const RISKS: Severity[] = ['critical', 'high', 'medium', 'low', 'info'];

const edgeMeta = (probability: string) => {
  switch (probability) {
    case 'high': return sev.low;
    case 'low': return sev.critical;
    default: return sev.medium;
  }
};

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
    <div className="space-y-8">
      {/* Structural page header — not a card */}
      <div className="flex items-end justify-between gap-4 pb-6 border-b border-edge">
        <div>
          <h1 className="text-2xl font-semibold flex items-center gap-2" style={{ color: colors.paper }}>
            <GitMerge className="w-5 h-5" style={{ color: colors.signal }} />
            Attack Path Planner & Graph Visualization
          </h1>
          <p className="text-sm text-mute mt-1">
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
          <div className="border border-edge bg-panel px-6 py-10 text-center text-mute">
            <Workflow className="w-8 h-8 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No attack paths designed yet. Click "Create Attack Path" to map a custom attack sequence.</p>
          </div>
        ) : (
          activeAttackPaths.map((path) => {
            const order = orderedNodes(path);
            const edgeLabels = order.slice(0, -1).map((n, i) => edgeBetween(path, n, order[i + 1])?.label || 'Next Step');
            return (
              <div key={path.id} className="border border-edge bg-panel p-6 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-semibold text-base flex items-center gap-2" style={{ color: colors.paper }}>
                      {path.name}
                      <span className="badge text-[9px] font-mono" style={{ color: rating[path.riskLevel], borderColor: rating[path.riskLevel], background: `${rating[path.riskLevel]}14` }}>
                        {path.riskLevel}
                      </span>
                    </h3>
                    <p className="text-xs text-mute mt-1">{path.description}</p>
                    {path.mitreTactics && path.mitreTactics.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {path.mitreTactics.map((t) => (
                          <span key={t} className="badge text-[9px]" style={{ color: sev.info, borderColor: sev.info, background: `${sev.info}14` }}>
                            {t} · {tacticLabel(t)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button onClick={() => openEdit(path)} className="btn btn-outline text-[11px] !h-7 !px-2 font-mono">
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button onClick={() => setIsDeleteConfirm(path.id)} className="btn btn-ghost !h-7 !w-7 !px-0 text-sev-critical" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Visual Sequence Flow */}
                <div className="px-6 py-6 overflow-x-auto bg-ink border border-edge">
                  <div className="flex items-center justify-between min-w-max gap-4">
                    {order.map((node, index) => {
                      const meta = nodeTypeMeta(node.type);
                      return (
                        <React.Fragment key={node.id}>
                          <div className="flex-1 min-w-[150px] p-4 text-center space-y-2 relative border" style={{ background: colors.raised, borderColor: meta.color }}>
                            <div className="w-8 h-8 mx-auto flex items-center justify-center border" style={{ background: `${meta.color}14`, borderColor: meta.color }}>
                              {node.type === 'entry' ? <Server className="w-4 h-4" style={{ color: meta.color }} />
                                : node.type === 'objective' ? <ShieldAlert className="w-4 h-4" style={{ color: meta.color }} />
                                : node.type === 'technique' ? <Workflow className="w-4 h-4" style={{ color: meta.color }} />
                                : <Crosshair className="w-4 h-4" style={{ color: meta.color }} />}
                            </div>
                            <div className="font-semibold text-xs" style={{ color: colors.paper }}>{node.label}</div>
                            <div className="text-[9px] font-mono uppercase tracking-widest" style={{ color: meta.color }}>{meta.label}</div>
                            {node.data?.description && <div className="text-[9px] text-faint">{node.data.description}</div>}
                          </div>
                          {index < order.length - 1 && (
                            <div className="flex flex-col items-center justify-center">
                              <ArrowRight className="w-5 h-5" style={{ color: colors.signal }} />
                              <span className="text-[9px] font-mono text-mute mt-1">{edgeLabels[index]}</span>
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
          <p className="text-mute">This will permanently remove the attack path and its node/edge mapping. This action cannot be undone.</p>
          <div className="flex justify-end gap-3 pt-4 border-t border-edge">
            <button onClick={() => setIsDeleteConfirm(null)} className="btn btn-outline">Cancel</button>
            <button onClick={() => isDeleteConfirm && handleDelete(isDeleteConfirm)} className="btn btn-danger">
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
              <label className="block text-paper font-medium mb-1">Attack Path Name *</label>
              <input type="text" required className="input-field" placeholder="e.g. Web RCE to Active Directory Domain Admin" value={planner.name} onChange={(e) => setPlanner({ ...planner, name: e.target.value })} />
            </div>
            <div>
              <label className="block text-paper font-medium mb-1">Overall Risk Level</label>
              <select className="input-field" value={planner.riskLevel} onChange={(e) => setPlanner({ ...planner, riskLevel: e.target.value as Severity })}>
                {RISKS.map((r) => <option key={r} value={r}>{r.toUpperCase()}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-paper font-medium mb-1">Path Description</label>
            <textarea className="input-field h-14" placeholder="Explain how the adversary moves through the chain" value={planner.description} onChange={(e) => setPlanner({ ...planner, description: e.target.value })} />
          </div>

          {/* MITRE Tactics */}
          <div className="px-3 py-3 bg-panel border border-edge">
            <span className="section-label block mb-2">MITRE Tactics Involved</span>
            <div className="flex flex-wrap gap-1.5">
              {MITRE_TACTICS.map((t) => {
                const on = planner.mitreTactics.includes(t.id);
                return (
                  <button
                    type="button"
                    key={t.id}
                    onClick={() => toggleTactic(t.id)}
                    className="badge text-[10px] cursor-pointer transition-colors duration-100"
                    style={on
                      ? { color: colors.signal, borderColor: colors.signal, background: `${colors.signal}14` }
                      : { color: colors.mute, borderColor: colors.edge, background: colors.ink }}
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
            <div className="px-3 py-3 bg-panel border border-edge">
              <div className="flex items-center justify-between mb-2">
                <span className="section-label flex items-center gap-1.5">
                  <Crosshair className="w-3.5 h-3.5" style={{ color: colors.signal }} /> Nodes ({planner.nodes.length})
                </span>
                <button type="button" onClick={addNode} className="btn btn-outline text-[10px] !h-6 !px-2">
                  <Plus className="w-3 h-3" /> Add Node
                </button>
              </div>
              {planner.nodes.length === 0 && <p className="text-[11px] text-mute">No nodes. Add at least 2 to build a chain.</p>}
              <div className="space-y-2">
                {planner.nodes.map((node, idx) => {
                  const meta = nodeTypeMeta(node.type);
                  const isSelected = selectedNodeId === node.id;
                  return (
                    <div key={node.id} className="px-2 py-2 bg-ink border" style={{ borderColor: isSelected ? meta.color : colors.edge }}>
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <span className="text-[9px] font-mono text-faint w-6">N{idx + 1}</span>
                        <select className="input-field !py-0.5 flex-1" value={node.type} onChange={(e) => updateNode(node.id, { type: e.target.value as NodeType })}>
                          {NODE_TYPES.map((nt) => <option key={nt.type} value={nt.type}>{nt.label}</option>)}
                        </select>
                        <button type="button" onClick={() => moveNode(node.id, -1)} className="text-faint hover:text-paper px-0.5" title="Up">▲</button>
                        <button type="button" onClick={() => moveNode(node.id, 1)} className="text-faint hover:text-paper px-0.5" title="Down">▼</button>
                        <button type="button" onClick={() => removeNode(node.id)} className="text-faint hover:text-sev-critical px-0.5" title="Remove">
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
            <div className="px-3 py-3 bg-panel border border-edge">
              <div className="flex items-center justify-between mb-2">
                <span className="section-label flex items-center gap-1.5">
                  <Network className="w-3.5 h-3.5" style={{ color: colors.signal }} /> Connections ({planner.edges.length})
                </span>
                <button type="button" onClick={addEdge} className="btn btn-outline text-[10px] !h-6 !px-2">
                  <Plus className="w-3 h-3" /> Link Nodes
                </button>
              </div>
              {planner.edges.length === 0 && <p className="text-[11px] text-mute">Connect nodes with edges to define the chain direction.</p>}
              <div className="space-y-2">
                {planner.edges.map((edge) => (
                  <div key={edge.id} className="px-2 py-2 bg-ink border border-edge">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <select className="input-field !py-0.5 flex-1" value={edge.source} onChange={(e) => updateEdge(edge.id, { source: e.target.value })}>
                        {planner.nodes.map((n, i) => <option key={n.id} value={n.id}>{`N${i + 1} · ${n.label}`}</option>)}
                      </select>
                      <ArrowRight className="w-3.5 h-3.5 text-faint flex-shrink-0" />
                      <select className="input-field !py-0.5 flex-1" value={edge.target} onChange={(e) => updateEdge(edge.id, { target: e.target.value })}>
                        {planner.nodes.map((n, i) => <option key={n.id} value={n.id}>{`N${i + 1} · ${n.label}`}</option>)}
                      </select>
                      <button type="button" onClick={() => removeEdge(edge.id)} className="text-faint hover:text-sev-critical px-0.5" title="Remove">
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
            <p className="text-[11px] text-sev-critical">Add at least 2 nodes before saving.</p>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t border-edge">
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

export default AttackPaths;
