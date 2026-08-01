// ============================================================
// Red Team Platform - Core Type Definitions
// ============================================================

export type EngagementPhase =
  | 'planning'
  | 'reconnaissance'
  | 'vulnerability-analysis'
  | 'exploitation'
  | 'post-exploitation'
  | 'reporting'
  | 'complete';

export type EngagementStatus = 'draft' | 'active' | 'paused' | 'complete' | 'archived';

export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info';

export type FindingStatus = 'draft' | 'confirmed' | 'reported' | 'remediated' | 'accepted-risk';

export type ToolCategory =
  | 'recon'
  | 'vuln-scan'
  | 'exploit'
  | 'post-exploit'
  | 'social-eng'
  | 'brute-force'
  | 'web'
  | 'custom';

export type TeamRole = 'lead' | 'operator' | 'analyst' | 'reporter' | 'observer';

export interface TeamMember {
  id: string;
  name: string;
  role: TeamRole;
  email?: string;
}

export interface ScopeItem {
  id: string;
  type: 'ip-range' | 'domain' | 'url' | 'cidr' | 'physical' | 'api' | 'application';
  value: string;
  description?: string;
  inScope: boolean;
}

// ============================================================
// Engagement
// ============================================================

export interface Engagement {
  id: string;
  name: string;
  client: string;
  description: string;
  scope: string;
  scopeItems: ScopeItem[];
  rulesOfEngagement: string;
  status: EngagementStatus;
  phase: EngagementPhase;
  startDate: string;
  endDate: string;
  teamMembers: TeamMember[];
  targetIds: string[];
  findingIds: string[];
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// Target
// ============================================================

export interface TargetPort {
  port: number;
  protocol: 'tcp' | 'udp';
  service: string;
  version: string;
  state: 'open' | 'closed' | 'filtered';
}

export interface Target {
  id: string;
  engagementId: string;
  ip: string;
  hostname: string;
  os: string;
  ports: TargetPort[];
  services: string[];
  notes: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// Finding
// ============================================================

export interface Evidence {
  id: string;
  type: 'screenshot' | 'command-output' | 'log' | 'note' | 'file' | 'pcap' | 'request-response';
  title: string;
  content: string;
  timestamp: string;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
}

export interface CVSSVector {
  vectorString: string;
  version: '3.1';
  attackVector: 'N' | 'A' | 'L' | 'P';
  attackComplexity: 'L' | 'H';
  privilegesRequired: 'N' | 'L' | 'H';
  userInteraction: 'N' | 'R';
  scope: 'U' | 'C';
  confidentiality: 'H' | 'L' | 'N';
  integrity: 'H' | 'L' | 'N';
  availability: 'H' | 'L' | 'N';
}

export interface Finding {
  id: string;
  engagementId: string;
  targetId: string;
  title: string;
  description: string;
  severity: Severity;
  status: FindingStatus;
  cvssScore: number;
  cvssVector?: CVSSVector;
  cveIds: string[];
  mitretechniqueIds: string[];
  evidence: Evidence[];
  remediation: string;
  impact: string;
  stepsToReproduce: string;
  affectedAsset?: string;
  businessImpact?: string;
  technicalDetails?: string;
  references?: string[];
  createdAt: string;
  updatedAt: string;
  assignedTo?: string;
  verifiedBy?: string;
  verifiedAt?: string;
}

// ============================================================
// Vulnerability
// ============================================================

export interface Vulnerability {
  id: string;
  engagementId: string;
  targetId: string;
  title: string;
  description: string;
  severity: Severity;
  cvssScore: number;
  cveId: string;
  affectedComponent: string;
  exploitAvailable: boolean;
  mitretechniqueIds: string[];
  status: 'open' | 'exploited' | 'mitigated' | 'false-positive';
  createdAt: string;
}

// ============================================================
// Attack Path
// ============================================================

export interface AttackPathNode {
  id: string;
  type: 'entry' | 'target' | 'technique' | 'objective';
  label: string;
  x: number;
  y: number;
  data?: {
    targetId?: string;
    techniqueId?: string;
    severity?: Severity;
    findingId?: string;
    toolId?: string;
    description?: string;
  };
}

export interface AttackPathEdge {
  id: string;
  source: string;
  target: string;
  label: string;
  technique?: string;
  probability?: 'low' | 'medium' | 'high';
  effort?: 'low' | 'medium' | 'high';
}

export interface AttackPath {
  id: string;
  engagementId: string;
  name: string;
  description: string;
  nodes: AttackPathNode[];
  edges: AttackPathEdge[];
  riskLevel: Severity;
  mitreTactics: string[];
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// Simulation
// ============================================================

export interface SimulationStep {
  id: string;
  phase: string;
  mitreTactic: string;
  mitreTechnique: string;
  description: string;
  command: string;
  expectedOutput: string;
  actualOutput: string;
  status: 'pending' | 'running' | 'success' | 'failed' | 'skipped';
  evidence: Evidence[];
  timestamp: string;
}

export interface Simulation {
  id: string;
  engagementId: string;
  name: string;
  description: string;
  steps: SimulationStep[];
  status: 'draft' | 'running' | 'complete' | 'aborted';
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// Tool Plugin System
// ============================================================

export interface ToolParameter {
  name: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'boolean' | 'textarea';
  required: boolean;
  defaultValue: string | number | boolean;
  options?: { label: string; value: string }[];
  placeholder?: string;
  description?: string;
}

export interface ToolResult {
  id: string;
  toolId: string;
  toolName: string;
  engagementId: string;
  targetId: string;
  parameters: Record<string, unknown>;
  output: string;
  rawOutput: string;
  status: 'success' | 'error' | 'timeout';
  startTime: string;
  endTime: string;
  findings: Partial<Finding>[];
}

export interface RedTeamTool {
  id: string;
  name: string;
  category: ToolCategory;
  description: string;
  version: string;
  author: string;
  icon: string;
  enabled: boolean;
  parameters: ToolParameter[];
  execute: (
    params: Record<string, unknown>,
    target: Target,
    engagementId: string
  ) => Promise<ToolResult>;
}

// ============================================================
// MITRE ATT&CK
// ============================================================

export interface MitreTechnique {
  id: string;
  name: string;
  tacticIds: string[];
  description: string;
  url: string;
}

export interface MitreTactic {
  id: string;
  name: string;
  shortName: string;
  description: string;
  order: number;
}

// ============================================================
// Report
// ============================================================

export interface ReportTemplate {
  id: string;
  name: string;
  type: 'executive' | 'technical' | 'full';
  description: string;
}

export interface Report {
  id: string;
  engagementId: string;
  templateId: string;
  title: string;
  generatedAt: string;
  content: string;
  format: 'markdown' | 'html' | 'pdf';
  sections: string[];
}

// ============================================================
// Activity Log
// ============================================================

export interface ActivityLog {
  id: string;
  engagementId: string;
  action: string;
  details: string;
  user: string;
  timestamp: string;
  category: 'engagement' | 'recon' | 'exploit' | 'finding' | 'report' | 'tool' | 'system';
}

// ============================================================
// App State
// ============================================================

export interface AppState {
  engagements: Engagement[];
  targets: Target[];
  findings: Finding[];
  vulnerabilities: Vulnerability[];
  attackPaths: AttackPath[];
  simulations: Simulation[];
  toolResults: ToolResult[];
  activityLog: ActivityLog[];
  activeEngagementId: string | null;
}
