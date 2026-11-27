import { store, logAudit, findingTemplates } from "./mock";
import { computeScore, computeResidualScore, severityFor, generateId } from "./utils";
import type { AuditEntry, Finding, Mitigation, Risk, RiskAppetite, Severity, User } from "./types";

const delay = () => new Promise<void>(r => setTimeout(r, 300));
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

export async function getRisks(): Promise<Risk[]> {
  await delay();
  return clone(store.risks);
}

export async function getMitigations(): Promise<Mitigation[]> {
  await delay();
  return clone(store.mitigations);
}

export async function getUsers(): Promise<User[]> {
  await delay();
  return clone([...store.users, ...store.registeredUsers]);
}

export async function getAuditLog(): Promise<AuditEntry[]> {
  await delay();
  return clone(store.auditLog);
}

export async function getRiskAppetite(): Promise<RiskAppetite> {
  await delay();
  return clone(store.riskAppetite);
}

export async function runScan(url: string, importance: number): Promise<Finding[]> {
  await delay();
  const count = 3 + Math.floor(Math.random() * 5); // 3–7
  const shuffled = [...findingTemplates].sort(() => Math.random() - 0.5).slice(0, count);
  return shuffled.map(t => ({
    id: generateId(),
    templateId: t.id,
    url,
    priority: Math.min(5, Math.max(1, Math.round(importance * (0.5 + Math.random())))),
    riskName: t.name,
    attackType: t.attackType,
    severity: t.defaultSeverity,
    evidence: t.evidence,
    suggestedFix: t.suggestedFix,
  }));
}

export async function addFindingsToRegister(findings: Finding[]): Promise<Risk[]> {
  await delay();
  const newRisks: Risk[] = [];
  for (const f of findings) {
    const severityToScore: Record<string, { l: number; i: number }> = {
      critical: { l: 5, i: 5 },
      high: { l: 4, i: 4 },
      medium: { l: 3, i: 3 },
      low: { l: 2, i: 2 },
    };
    const { l, i } = severityToScore[f.severity] ?? { l: 3, i: 3 };
    const inh = computeScore(l, i);
    const res = computeResidualScore(inh, 2);
    let hostname = f.url;
    try {
      hostname = new URL(f.url.startsWith("http") ? f.url : "https://" + f.url).hostname;
    } catch {}
    const risk: Risk = {
      id: generateId(),
      name: f.riskName,
      description: f.evidence,
      asset: hostname,
      category: f.attackType,
      likelihood: l,
      impact: i,
      assetValue: 3,
      controlStrength: 2,
      inherentScore: inh,
      residualScore: res,
      inherentSeverity: severityFor(inh),
      residualSeverity: severityFor(res),
      status: "open",
      ownerId: "system",
      createdAt: new Date().toISOString(),
      accepted: false,
      mitigationIds: [],
    };
    store.risks.unshift(risk);
    logAudit("RISK_CREATED", `${risk.id} — ${risk.name}`);
    newRisks.push(risk);
  }
  return clone(newRisks);
}

export async function addRisk(input: {
  name: string;
  description: string;
  asset: string;
  category: string;
  likelihood: number;
  impact: number;
  assetValue: number;
  controlStrength: number;
  ownerId?: string;
}): Promise<Risk> {
  await delay();
  const inh = computeScore(input.likelihood, input.impact);
  const res = computeResidualScore(inh, input.controlStrength);
  const risk: Risk = {
    id: generateId(),
    ...input,
    ownerId: input.ownerId ?? "system",
    inherentScore: inh,
    residualScore: res,
    inherentSeverity: severityFor(inh),
    residualSeverity: severityFor(res),
    status: "open",
    createdAt: new Date().toISOString(),
    accepted: false,
    mitigationIds: [],
  };
  store.risks.unshift(risk);
  logAudit("RISK_CREATED", `${risk.id} — ${risk.name}`);
  return clone(risk);
}

export async function deleteRisk(id: string): Promise<void> {
  await delay();
  store.risks = store.risks.filter(r => r.id !== id);
  store.mitigations = store.mitigations.filter(m => m.riskId !== id);
  logAudit("RISK_DELETED", id);
}

export async function acceptRisk(id: string, reason: string, acceptedBy: string): Promise<Risk> {
  await delay();
  const risk = store.risks.find(r => r.id === id);
  if (!risk) throw new Error("Risk not found");
  risk.accepted = true;
  risk.status = "closed";
  risk.acceptanceReason = reason;
  risk.acceptedBy = acceptedBy;
  risk.acceptedAt = new Date().toISOString();
  logAudit("RISK_ACCEPTED", `${id} — ${risk.name}`);
  return clone(risk);
}

export async function revokeRisk(id: string): Promise<Risk> {
  await delay();
  const risk = store.risks.find(r => r.id === id);
  if (!risk) throw new Error("Risk not found");
  risk.accepted = false;
  risk.status = "open";
  risk.acceptanceReason = undefined;
  risk.acceptedBy = undefined;
  risk.acceptedAt = undefined;
  logAudit("RISK_REVOKED", `${id} — ${risk.name}`);
  return clone(risk);
}

export async function setRiskAppetite(maxScore: number, maxSeverity: Severity): Promise<RiskAppetite> {
  await delay();
  store.riskAppetite = {
    maxAcceptableScore: maxScore,
    maxAcceptableSeverity: maxSeverity,
    updatedBy: "admin",
    updatedAt: new Date().toISOString(),
  };
  logAudit("RISK_APPETITE_UPDATED", `maxScore=${maxScore}, maxSeverity=${maxSeverity}`);
  return clone(store.riskAppetite);
}

export async function addMitigationToPlan(mit: Omit<Mitigation, "id">): Promise<Mitigation> {
  await delay();
  const newMit: Mitigation = { ...mit, id: generateId() };
  store.mitigations.push(newMit);
  logAudit("MITIGATION_ADDED", `${newMit.id} — ${newMit.title}`);
  return clone(newMit);
}

export async function updateMitigation(id: string, patch: Partial<Mitigation>): Promise<Mitigation> {
  await delay();
  const idx = store.mitigations.findIndex(m => m.id === id);
  if (idx === -1) throw new Error("Mitigation not found");
  store.mitigations[idx] = { ...store.mitigations[idx], ...patch };
  logAudit("MITIGATION_UPDATED", `${id}`);
  return clone(store.mitigations[idx]);
}

export async function addUser(user: Omit<User, "id" | "createdAt" | "active">): Promise<User> {
  await delay();
  const newUser: User = { ...user, id: generateId(), active: true, createdAt: new Date().toISOString() };
  store.users.push(newUser);
  logAudit("USER_ADDED", `${newUser.id} — ${newUser.name}`);
  return clone(newUser);
}

export async function updateUserRole(id: string, role: "admin" | "analyst"): Promise<User> {
  await delay();
  const all = [...store.users, ...store.registeredUsers];
  const user = all.find(u => u.id === id);
  if (!user) throw new Error("User not found");
  user.role = role;
  logAudit("USER_ROLE_UPDATED", `${id} → ${role}`);
  return clone(user);
}

export async function deactivateUser(id: string): Promise<User> {
  await delay();
  const all = [...store.users, ...store.registeredUsers];
  const user = all.find(u => u.id === id);
  if (!user) throw new Error("User not found");
  user.active = false;
  logAudit("USER_DEACTIVATED", `${id} — ${user.name}`);
  return clone(user);
}
