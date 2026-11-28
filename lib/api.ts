import { API_URL, getToken, signOut } from "./auth";
import type { AuditEntry, Finding, Mitigation, Risk, RiskAppetite, Severity, User } from "./types";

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
export const getMitigations = () => call<Mitigation[]>("/mitigations");
export const getUsers = () => call<User[]>("/users");
export const getAuditLog = () => call<AuditEntry[]>("/audit?limit=100");
export const getRiskAppetite = () => call<RiskAppetite>("/risk-appetite");

// The page already makes the user tick "I own this system or have permission to test it".
export const runScan = (url: string, importance: number) =>
  call<Finding[]>("/scan", { method: "POST", body: json({ url, importance, permission: true }) });

export const addFindingsToRegister = (findings: Finding[]) =>
  call<Risk[]>("/scan/add", { method: "POST", body: json({ findings }) });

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

export const addMitigationToPlan = (mit: Omit<Mitigation, "id">) =>
  call<Mitigation>("/mitigations", { method: "POST", body: json(mit) });

export const updateMitigation = (id: string, patch: Partial<Mitigation>) =>
  call<Mitigation>("/mitigations/" + encodeURIComponent(id), { method: "PATCH", body: json(patch) });

export const addUser = (user: Omit<User, "id" | "createdAt" | "active">) =>
  call<User>("/users", { method: "POST", body: json(user) });

export const updateUserRole = (id: string, role: "admin" | "analyst") =>
  call<User>(`/users/${encodeURIComponent(id)}/role`, { method: "PATCH", body: json({ role }) });

export const deactivateUser = (id: string) =>
  call<User>(`/users/${encodeURIComponent(id)}/deactivate`, { method: "POST" });
