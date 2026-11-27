import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Risk, Severity, Mitigation } from "./types";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function computeScore(likelihood: number, impact: number): number {
  return likelihood * impact;
}

export function computeResidualScore(inherentScore: number, controlStrength: number): number {
  const reduction = (controlStrength - 1) / 8;
  return Math.max(1, Math.round(inherentScore * (1 - reduction)));
}

export function severityFor(score: number): Severity {
  if (score <= 4) return "low";
  if (score <= 9) return "medium";
  if (score <= 16) return "high";
  return "critical";
}

export function formatRange(page: number, pageSize: number, total: number): string {
  if (total === 0) return "0–0 of 0";
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  return `${start}–${end} of ${total}`;
}

export function pageCount(total: number, pageSize: number): number {
  if (total === 0) return 0;
  return Math.ceil(total / pageSize);
}

export function severityDistribution(risks: Risk[]): Record<Severity, number> {
  const dist: Record<Severity, number> = { low: 0, medium: 0, high: 0, critical: 0 };
  for (const r of risks) dist[r.residualSeverity] += 1;
  return dist;
}

export function topRisks(risks: Risk[], n: number): Risk[] {
  return [...risks].sort((a, b) => b.residualScore - a.residualScore).slice(0, n);
}

export function nextActions(plan: Mitigation[], n: number): Mitigation[] {
  return plan
    .filter(m => m.status !== "done")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, n);
}

export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  } catch {
    return iso;
  }
}

export function generateId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  }
  return Math.random().toString(36).slice(2, 14).padEnd(12, "0");
}

export function validateRequired(value: string, field: string): string | null {
  return !value || value.trim().length === 0 ? `${field} is required.` : null;
}

export function validateEmail(email: string): string | null {
  if (!email || !email.trim()) return "Email is required.";
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? null : "Enter a valid email address.";
}

export function validatePassword(pw: string): string | null {
  if (!pw) return "Password is required.";
  if (pw.length < 8) return "Password must be at least 8 characters.";
  if (!/[A-Z]/.test(pw)) return "Password must contain an uppercase letter.";
  if (!/[a-z]/.test(pw)) return "Password must contain a lowercase letter.";
  if (!/[0-9]/.test(pw)) return "Password must contain a number.";
  return null;
}
