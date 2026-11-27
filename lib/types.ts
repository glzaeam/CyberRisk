export type Level = "Low" | "Medium" | "High" | "Critical";
export type Category = "Phishing" | "Ransomware" | "Unpatched Systems" | "Access Control" | "Service Disruption";
export type Effort = "Low" | "Medium" | "High";
export type Role = "admin" | "analyst";
export type Severity = "low" | "medium" | "high" | "critical";
export type RiskStatus = "open" | "in_progress" | "closed";
export type MitigationStatus = "planned" | "in_progress" | "done";

export interface Fix {
  action: string;
  effort: Effort;
  gain: number;
}

export interface Risk {
  id: string;
  name: string;
  category: string;
  description: string;
  asset: string;
  assetValue: number;
  likelihood: number;
  impact: number;
  controlStrength: number;
  inherentScore: number;
  residualScore: number;
  inherentSeverity: Severity;
  residualSeverity: Severity;
  status: RiskStatus;
  ownerId: string;
  createdAt: string;
  accepted: boolean;
  acceptanceReason?: string;
  acceptedBy?: string;
  acceptedAt?: string;
  mitigationIds: string[];
}

export interface RiskInput {
  name: string;
  category: string;
  description: string;
  asset: string;
  assetValue: number;
  likelihood: number;
  impact: number;
  controlStrength: number;
  ownerId?: string;
}

export interface Mitigation {
  id: string;
  riskId: string;
  title: string;
  description: string;
  status: MitigationStatus;
  dueDate: string;
  effort: number;
  riskReduction: number;
  controlsGain: number;
  assignedTo?: string;
}

export interface Recommendation {
  riskId: string;
  riskTitle: string;
  action: string;
  effort: Effort;
  expectedGain: number;
  priority: number;
}

export interface Finding {
  id: string;
  templateId: string;
  url: string;
  priority: number;
  riskName: string;
  attackType: string;
  severity: Severity;
  evidence: string;
  suggestedFix: string;
}

export interface ScanResult {
  url: string;
  finalUrl: string;
  scannedAt: string;
  durationMs: number;
  status: number | null;
  findings: Finding[];
  passed: string[];
  notes: string[];
}

export interface Session {
  userId: string;
  username: string;
  role: Role;
  name: string;
}

export type NeoRisk = Risk;

export interface FindingTemplate {
  id: string;
  name: string;
  attackType: string;
  defaultSeverity: Severity;
  evidence: string;
  suggestedFix: string;
}

export type NeoFinding = Finding;

export type NeoMitigation = Mitigation;

export interface User {
  id: string;
  username: string;
  password: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  createdAt: string;
}

export interface AuditEntry {
  id: string;
  action: string;
  target: string;
  userId: string;
  username: string;
  timestamp: string;
}

export interface RiskAppetite {
  maxAcceptableScore: number;
  maxAcceptableSeverity: Severity;
  updatedBy: string;
  updatedAt: string;
}

export interface PaginationState {
  page: number;
  pageSize: number;
  total: number;
}

export interface ApiResponse<T> {
  data: T;
  error?: string;
}
