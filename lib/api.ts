import { API_URL, getToken, signOut } from "./auth";
import type { AuditEntry, Mitigation, Risk, RiskAppetite, Severity, User } from "./types";
import type { ApprovalMitigation, Notifications, ScanFinding, ScanRecord, ScanRun } from "./approval-types";

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init.headers ?? {}),
      },
    });
  } catch {
    throw new Error("Cannot reach the server. Is the backend running on " + API_URL + "?");
  }
  if (res.status === 401 && typeof window !== "undefined") {
    signOut();
    window.location.href = "/login";
    throw new Error("Session expired. Please log in again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const d = (data as { detail?: unknown }).detail;
    throw new Error(
      typeof d === "string" ? d : Array.isArray(d) ? d.map((x: { msg?: string }) => x.msg).join(", ") : "Request failed"
    );
  }
  return data as T;
}

const json = (body: unknown) => JSON.stringify(body);

export const getRisks = () => call<Risk[]>("/risks");
export const getMitigations = () => call<ApprovalMitigation[]>("/mitigations");
export const getUsers = () => call<User[]>("/users");
export const getAuditLog = () => call<AuditEntry[]>("/audit?limit=100");
export const getRiskAppetite = () => call<RiskAppetite>("/risk-appetite");
export const getNotifications = () => call<Notifications>("/notifications");

// ---------- Scanner (Analyst scans, Admin approves) ----------
// The page already makes the user tick "I own this system or have permission to test it".
export const runScan = (url: string, importance: number) =>
  call<ScanRun>("/scan", { method: "POST", body: json({ url, importance, permission: true }) });

export const getScans = () => call<ScanRecord[]>("/scans");
export const getScanDetail = (id: string) =>
  call<{ scan: ScanRecord; findings: ScanFinding[] }>("/scans/" + encodeURIComponent(id));
export const getScanFindings = (status?: string) =>
  call<ScanFinding[]>("/scan-findings" + (status ? `?status=${encodeURIComponent(status)}` : ""));

// Analyst: send findings to the Admin for approval
export const submitFindings = (ids: string[]) =>
  call<{ updated: ScanFinding[]; skipped: unknown[] }>("/scan-findings/submit", { method: "POST", body: json({ ids }) });

// Admin: approve (creates the risk + suggested fixes) or reject (note required)
export const reviewFindings = (ids: string[], action: "approve" | "reject", note = "") =>
  call<{ updated: ScanFinding[]; skipped: unknown[]; risks: Risk[] }>("/scan-findings/review", {
    method: "POST",
    body: json({ ids, action, note }),
  });

export const addRisk = (input: {
  name: string;
  description: string;
  asset: string;
  category: string;
  likelihood: number;
  impact: number;
  assetValue: number;
  controlStrength: number;
  ownerId?: string;
}) => call<Risk>("/risks", { method: "POST", body: json(input) });

export async function deleteRisk(id: string): Promise<void> {
  await call("/risks/" + encodeURIComponent(id), { method: "DELETE" });
}

// acceptedBy is taken from the login token on the server, so it cannot be faked.
export const acceptRisk = (id: string, reason: string, _acceptedBy?: string) =>
  call<Risk>(`/risks/${encodeURIComponent(id)}/accept`, { method: "POST", body: json({ reason }) });

export const revokeRisk = (id: string) =>
  call<Risk>(`/risks/${encodeURIComponent(id)}/revoke`, { method: "POST" });

export const setRiskAppetite = (maxScore: number, maxSeverity: Severity) =>
  call<RiskAppetite>("/risk-appetite", {
    method: "PUT",
    body: json({ maxAcceptableScore: maxScore, maxAcceptableSeverity: maxSeverity }),
  });

// ---------- Mitigations (Analyst proposes, Admin approves) ----------
// New fixes start as "planned" + approval "pending" (server-enforced).
export const addMitigationToPlan = (mit: Omit<Mitigation, "id">) =>
  call<ApprovalMitigation>("/mitigations", { method: "POST", body: json(mit) });

// Analyst only. Status can change only after the Admin approved the fix.
export const updateMitigation = (id: string, patch: Partial<Mitigation>) =>
  call<ApprovalMitigation>("/mitigations/" + encodeURIComponent(id), { method: "PATCH", body: json(patch) });

export const submitMitigations = (ids: string[]) =>
  call<{ updated: ApprovalMitigation[]; skipped: unknown[] }>("/mitigations/submit", { method: "POST", body: json({ ids }) });

// Admin only. approve -> status becomes In Progress. reject -> back to Planned, note required.
export const reviewMitigations = (ids: string[], action: "approve" | "reject", note = "") =>
  call<{ updated: ApprovalMitigation[]; skipped: unknown[] }>("/mitigations/review", {
    method: "POST",
    body: json({ ids, action, note }),
  });

export const addUser = (user: Omit<User, "id" | "createdAt" | "active">) =>
  call<User>("/users", { method: "POST", body: json(user) });

export const updateUserRole = (id: string, role: "admin" | "analyst") =>
  call<User>(`/users/${encodeURIComponent(id)}/role`, { method: "PATCH", body: json({ role }) });

export const deactivateUser = (id: string) =>
  call<User>(`/users/${encodeURIComponent(id)}/deactivate`, { method: "POST" });
