import type { Mitigation, Severity } from "./types";

/** suggested = system recommendation, not yet sent · pending = waiting for Admin · approved / rejected = Admin decision */
export type Approval = "suggested" | "pending" | "approved" | "rejected";
export type FindingStatus = "new" | "pending" | "approved" | "rejected";

export type ApprovalMitigation = Mitigation & {
  approval: Approval;
  submittedBy?: string | null;
  submittedAt?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  reviewNote?: string | null;
};

export interface ScanFinding {
  id: string;
  scanId: string;
  url: string;
  host: string;
  priority: number;
  riskName: string;
  attackType: string;
  severity: Severity;
  evidence: string;
  suggestedFix: string;
  fixes: string[];
  status: FindingStatus;
  submittedBy?: string | null;
  submittedAt?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  reviewNote?: string | null;
  riskId?: string | null;
  scannedBy: string;
  scannedAt: string;
  alreadyInRegister: boolean;
}

export interface ScanRecord {
  id: string;
  url: string;
  host: string;
  importance: number;
  scannedBy: string;
  scannedAt: string;
  durationMs: number;
  passed: string[];
  counts: { total: number; new: number; pending: number; approved: number; rejected: number };
}

export interface ScanRun {
  scan: ScanRecord;
  findings: ScanFinding[];
  notes?: string[];
  httpStatus?: number | null;
}

export interface ReviewResult<T> {
  updated: T[];
  skipped: { id: string; reason: string }[] | string[];
  risks?: unknown[];
}

export interface Notifications {
  role: "admin" | "analyst";
  scanner: number;
  mitigations: number;
  total: number;
  meaning: string;
}
