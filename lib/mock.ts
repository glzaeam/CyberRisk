import type { AuditEntry, FindingTemplate, Mitigation, Risk, RiskAppetite, User } from "./types";
import { computeScore, computeResidualScore, severityFor } from "./utils";

export const SESSION_KEY = "cyberrisk.session";

function makeRisk(
  id: string, name: string, description: string, asset: string, category: string,
  likelihood: number, impact: number, assetValue: number, controlStrength: number,
  status: Risk["status"], ownerId: string, createdDaysAgo: number,
  accepted = false, acceptanceReason?: string, acceptedBy?: string
): Risk {
  const inh = computeScore(likelihood, impact);
  const res = computeResidualScore(inh, controlStrength);
  return {
    id, name, description, asset, category, likelihood, impact, assetValue, controlStrength,
    inherentScore: inh, residualScore: res,
    inherentSeverity: severityFor(inh), residualSeverity: severityFor(res),
    status, ownerId,
    createdAt: new Date(Date.now() - createdDaysAgo * 86400000).toISOString(),
    accepted, acceptanceReason, acceptedBy,
    acceptedAt: accepted ? new Date(Date.now() - 2 * 86400000).toISOString() : undefined,
    mitigationIds: [],
  };
}

function futureDate(days: number): string {
  return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
}

const ADMIN_ID = "user-001";
const ANALYST_ID = "user-002";

export const findingTemplates: FindingTemplate[] = [
  {
    id: "ft-001",
    name: "SQL Injection",
    attackType: "Injection",
    defaultSeverity: "critical",
    evidence: "User-supplied input passed directly to SQL query without parameterization. Detected via error-based and union-based probing.",
    suggestedFix: "Use parameterized queries or prepared statements. Implement an ORM. Validate and sanitize all user inputs server-side.",
  },
  {
    id: "ft-002",
    name: "Cross-Site Scripting (XSS)",
    attackType: "XSS",
    defaultSeverity: "high",
    evidence: "Reflected XSS detected in search parameter. Script tags and event handlers not escaped in HTTP response.",
    suggestedFix: "Encode all output using context-aware escaping. Implement a strict Content Security Policy (CSP). Use modern frameworks that auto-escape.",
  },
  {
    id: "ft-003",
    name: "Outdated TLS Version",
    attackType: "Cryptographic Weakness",
    defaultSeverity: "high",
    evidence: "Server accepts TLS 1.0 and TLS 1.1 connections. These protocols are vulnerable to POODLE and BEAST attacks.",
    suggestedFix: "Disable TLS 1.0 and TLS 1.1. Configure server to accept only TLS 1.2 and TLS 1.3 with strong cipher suites.",
  },
  {
    id: "ft-004",
    name: "Missing Security Headers",
    attackType: "Misconfiguration",
    defaultSeverity: "medium",
    evidence: "HTTP response missing X-Frame-Options, X-Content-Type-Options, and Strict-Transport-Security headers.",
    suggestedFix: "Add security headers: Strict-Transport-Security, X-Frame-Options: DENY, X-Content-Type-Options: nosniff, Referrer-Policy, and Content-Security-Policy.",
  },
  {
    id: "ft-005",
    name: "Open Admin Port",
    attackType: "Network Exposure",
    defaultSeverity: "high",
    evidence: "Port 8080 (admin panel) is publicly accessible without IP allowlisting or VPN requirement.",
    suggestedFix: "Restrict admin interfaces to internal networks or VPN only. Implement IP allowlisting. Use firewall rules to block external access.",
  },
  {
    id: "ft-006",
    name: "Default Credentials",
    attackType: "Authentication Weakness",
    defaultSeverity: "critical",
    evidence: "Device or service accessible using vendor default username/password combinations (admin/admin, admin/password).",
    suggestedFix: "Immediately change all default credentials. Enforce strong password policies. Implement multi-factor authentication on administrative interfaces.",
  },
  {
    id: "ft-007",
    name: "Insecure Direct Object Reference (IDOR)",
    attackType: "Broken Access Control",
    defaultSeverity: "high",
    evidence: "File download endpoint exposes sequential IDs. Modifying the ID parameter allows access to other users' files without authorization.",
    suggestedFix: "Implement server-side authorization checks on every resource request. Use non-sequential, unpredictable identifiers (UUIDs). Never rely on client-side access control.",
  },
  {
    id: "ft-008",
    name: "Weak Password Policy",
    attackType: "Authentication Weakness",
    defaultSeverity: "medium",
    evidence: "Application accepts passwords as short as 4 characters with no complexity requirements. No account lockout after failed attempts.",
    suggestedFix: "Enforce minimum 12-character passwords with complexity requirements. Implement account lockout after 5 failed attempts. Consider passphrase policies aligned with NIST 800-63B.",
  },
  {
    id: "ft-009",
    name: "Unpatched Framework Version",
    attackType: "Known Vulnerability",
    defaultSeverity: "high",
    evidence: "Application running framework version with published CVEs. Version fingerprinted via HTTP headers and error pages.",
    suggestedFix: "Update to the latest stable framework version. Implement a patch management process. Subscribe to security advisories for all dependencies.",
  },
  {
    id: "ft-010",
    name: "Information Disclosure in Error Messages",
    attackType: "Information Disclosure",
    defaultSeverity: "medium",
    evidence: "Detailed stack traces, database schema, and internal file paths exposed in HTTP 500 error responses.",
    suggestedFix: "Configure production error handling to return generic error messages. Log detailed errors server-side only. Disable debug mode in production environments.",
  },
  {
    id: "ft-011",
    name: "CSRF Token Missing",
    attackType: "Cross-Site Request Forgery",
    defaultSeverity: "medium",
    evidence: "State-changing POST requests lack CSRF token validation. Forms vulnerable to cross-origin request forgery attacks.",
    suggestedFix: "Implement synchronizer token pattern or double-submit cookie pattern. Use SameSite cookie attribute. Validate Origin and Referer headers as secondary defence.",
  },
  {
    id: "ft-012",
    name: "Directory Listing Enabled",
    attackType: "Information Disclosure",
    defaultSeverity: "low",
    evidence: "Web server returns directory listing for paths without index files, exposing file and folder structure.",
    suggestedFix: "Disable directory listing in web server configuration (Options -Indexes in Apache, autoindex off in Nginx). Ensure all directories have appropriate index files.",
  },
];

const seedUsers: User[] = [
  {
    id: ADMIN_ID,
    username: "admin",
    password: "Admin@123",
    name: "Admin User",
    email: "admin@cyberrisk.app",
    role: "admin",
    active: true,
    createdAt: new Date(Date.now() - 90 * 86400000).toISOString(),
  },
  {
    id: ANALYST_ID,
    username: "analyst",
    password: "Analyst@123",
    name: "Analyst User",
    email: "analyst@cyberrisk.app",
    role: "analyst",
    active: true,
    createdAt: new Date(Date.now() - 60 * 86400000).toISOString(),
  },
];

const seedRisks: Risk[] = [
  // Critical risks
  makeRisk("risk-001", "SQL Injection on Customer Portal", "User input passed directly to SQL queries in the customer login and search endpoints.", "Customer Portal", "Injection", 5, 5, 5, 1, "open", ADMIN_ID, 30),
  makeRisk("risk-002", "Default Credentials on Network Device", "Core network switch accessible with vendor default admin/admin credentials over public IP.", "Core Network Switch", "Authentication Weakness", 5, 4, 5, 1, "open", ADMIN_ID, 25),
  // High risks
  makeRisk("risk-003", "XSS in Support Ticket System", "Stored XSS in support ticket description field affecting all support staff.", "Support System", "XSS", 4, 4, 4, 2, "in_progress", ANALYST_ID, 20),
  makeRisk("risk-004", "Outdated TLS on API Gateway", "API gateway accepts TLS 1.0 connections exposing cryptographic weakness.", "API Gateway", "Cryptographic Weakness", 3, 4, 4, 2, "in_progress", ANALYST_ID, 18),
  makeRisk("risk-005", "Open Admin Port on Application Server", "Management port 8443 exposed to internet without access controls.", "Application Server", "Network Exposure", 4, 4, 3, 2, "open", ANALYST_ID, 15),
  makeRisk("risk-006", "IDOR in File Download Service", "Sequential file IDs allow unauthorized cross-account file access.", "File Download Service", "Broken Access Control", 3, 4, 4, 2, "open", ANALYST_ID, 12),
  // Medium risks
  makeRisk("risk-007", "Missing Security Headers on Web App", "Critical HTTP security headers absent from all application responses.", "Web Application", "Misconfiguration", 3, 3, 3, 3, "open", ANALYST_ID, 10),
  makeRisk("risk-008", "Weak Password Policy on Staff Portal", "Staff portal accepts 4-character passwords with no lockout mechanism.", "Staff Portal", "Authentication Weakness", 4, 3, 3, 2, "open", ANALYST_ID, 8),
  makeRisk("risk-009", "Verbose Error Pages in Production", "Full stack traces and database schema exposed in HTTP 500 responses.", "Production Web Server", "Information Disclosure", 3, 2, 3, 3, "open", ANALYST_ID, 6),
  // Closed/accepted
  makeRisk("risk-010", "Directory Listing on Static Server", "Static asset server exposes directory listings for non-index directories.", "Static Asset Server", "Information Disclosure", 2, 2, 2, 4, "closed", ANALYST_ID, 45, true, "Low impact — static assets only, no sensitive data exposed. Accepted as residual risk within appetite.", "admin"),
  makeRisk("risk-011", "CSRF on Legacy Registration Page", "Legacy registration page lacks CSRF token; page scheduled for decommission.", "Legacy Registration Page", "Cross-Site Request Forgery", 2, 2, 2, 3, "closed", ANALYST_ID, 40, true, "Page being decommissioned in next sprint. Risk accepted until removal is complete.", "admin"),
];

const seedMitigations: Mitigation[] = [
  {
    id: "mit-001",
    riskId: "risk-001",
    title: "Implement Parameterized Queries",
    description: "Refactor all database interaction layer to use parameterized queries and prepared statements. Remove any string concatenation in SQL.",
    status: "in_progress",
    dueDate: futureDate(7),
    effort: 4,
    riskReduction: 90,
    controlsGain: 5,
    assignedTo: ANALYST_ID,
  },
  {
    id: "mit-002",
    riskId: "risk-002",
    title: "Change Default Device Credentials",
    description: "Immediately rotate all default vendor credentials on network infrastructure. Enforce strong password policy for all devices.",
    status: "planned",
    dueDate: futureDate(3),
    effort: 1,
    riskReduction: 95,
    controlsGain: 5,
    assignedTo: ADMIN_ID,
  },
  {
    id: "mit-003",
    riskId: "risk-003",
    title: "Implement Output Encoding",
    description: "Apply context-aware HTML encoding to all user-supplied content in support ticket views. Add Content Security Policy header.",
    status: "in_progress",
    dueDate: futureDate(14),
    effort: 3,
    riskReduction: 85,
    controlsGain: 4,
    assignedTo: ANALYST_ID,
  },
  {
    id: "mit-004",
    riskId: "risk-004",
    title: "Disable Legacy TLS Versions",
    description: "Configure API gateway to reject TLS 1.0 and 1.1 connections. Enable only TLS 1.2 and 1.3 with approved cipher suites.",
    status: "planned",
    dueDate: futureDate(10),
    effort: 2,
    riskReduction: 80,
    controlsGain: 4,
    assignedTo: ADMIN_ID,
  },
  {
    id: "mit-005",
    riskId: "risk-005",
    title: "Restrict Admin Port via Firewall",
    description: "Add firewall rules to block external access to port 8443. Require VPN for all administrative access.",
    status: "done",
    dueDate: futureDate(-5),
    effort: 2,
    riskReduction: 75,
    controlsGain: 4,
    assignedTo: ADMIN_ID,
  },
  {
    id: "mit-006",
    riskId: "risk-007",
    title: "Add Security Response Headers",
    description: "Configure web server and application to return HSTS, X-Frame-Options, X-Content-Type-Options, and CSP headers on all responses.",
    status: "planned",
    dueDate: futureDate(21),
    effort: 2,
    riskReduction: 60,
    controlsGain: 3,
    assignedTo: ANALYST_ID,
  },
  {
    id: "mit-007",
    riskId: "risk-008",
    title: "Enforce Strong Password Policy",
    description: "Update staff portal to require 12+ character passwords. Implement account lockout after 5 failed attempts. Add MFA for privileged accounts.",
    status: "planned",
    dueDate: futureDate(30),
    effort: 3,
    riskReduction: 70,
    controlsGain: 4,
    assignedTo: ANALYST_ID,
  },
];

const seedRiskAppetite: RiskAppetite = {
  maxAcceptableScore: 12,
  maxAcceptableSeverity: "high",
  updatedBy: "admin",
  updatedAt: new Date(Date.now() - 14 * 86400000).toISOString(),
};

const seedAuditLog: AuditEntry[] = [
  { id: "audit-001", action: "USER_LOGIN", target: "admin", userId: ADMIN_ID, username: "admin", timestamp: new Date(Date.now() - 1 * 3600000).toISOString() },
  { id: "audit-002", action: "RISK_ACCEPTED", target: "risk-010 — Directory Listing on Static Server", userId: ADMIN_ID, username: "admin", timestamp: new Date(Date.now() - 2 * 86400000).toISOString() },
  { id: "audit-003", action: "RISK_ACCEPTED", target: "risk-011 — CSRF on Legacy Registration Page", userId: ADMIN_ID, username: "admin", timestamp: new Date(Date.now() - 2 * 86400000 + 3600000).toISOString() },
  { id: "audit-004", action: "MITIGATION_UPDATED", target: "mit-005", userId: ADMIN_ID, username: "admin", timestamp: new Date(Date.now() - 5 * 86400000).toISOString() },
  { id: "audit-005", action: "RISK_CREATED", target: "risk-009 — Verbose Error Pages in Production", userId: ANALYST_ID, username: "analyst", timestamp: new Date(Date.now() - 6 * 86400000).toISOString() },
  { id: "audit-006", action: "MITIGATION_ADDED", target: "mit-007 — Enforce Strong Password Policy", userId: ANALYST_ID, username: "analyst", timestamp: new Date(Date.now() - 8 * 86400000).toISOString() },
  { id: "audit-007", action: "RISK_APPETITE_UPDATED", target: "maxScore=12, maxSeverity=high", userId: ADMIN_ID, username: "admin", timestamp: new Date(Date.now() - 14 * 86400000).toISOString() },
  { id: "audit-008", action: "USER_LOGIN", target: "analyst", userId: ANALYST_ID, username: "analyst", timestamp: new Date(Date.now() - 15 * 86400000).toISOString() },
  { id: "audit-009", action: "RISK_CREATED", target: "risk-001 — SQL Injection on Customer Portal", userId: ADMIN_ID, username: "admin", timestamp: new Date(Date.now() - 30 * 86400000).toISOString() },
  { id: "audit-010", action: "USER_ADDED", target: `${ANALYST_ID} — Analyst User`, userId: ADMIN_ID, username: "admin", timestamp: new Date(Date.now() - 60 * 86400000).toISOString() },
];

function deepClone<T>(v: T): T { return JSON.parse(JSON.stringify(v)); }

function buildStore() {
  return {
    users: deepClone(seedUsers) as User[],
    risks: deepClone(seedRisks) as Risk[],
    mitigations: deepClone(seedMitigations) as Mitigation[],
    auditLog: deepClone(seedAuditLog) as AuditEntry[],
    riskAppetite: deepClone(seedRiskAppetite) as RiskAppetite,
    registeredUsers: [] as User[],
  };
}

export const store = buildStore();

export function logAudit(action: string, target: string): void {
  let userId = "system", username = "system";
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(SESSION_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s.userId) userId = s.userId;
        if (s.username) username = s.username;
      }
    } catch {}
  }
  store.auditLog.unshift({
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    action, target, userId, username,
    timestamp: new Date().toISOString(),
  });
}

export function resetStore(): void {
  const f = buildStore();
  store.users = f.users;
  store.risks = f.risks;
  store.mitigations = f.mitigations;
  store.auditLog = f.auditLog;
  store.riskAppetite = f.riskAppetite;
  store.registeredUsers = f.registeredUsers;
}
