"use client";
import React from "react";

/* Small self-contained pieces shared by the approval pages (no dependency on other UI files). */

export const cell: React.CSSProperties = { padding: "14px 16px", textAlign: "center", verticalAlign: "middle" };

export function Panel({ title, count, children, id }: { title: string; count?: number; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="neu-raised" style={{ borderRadius: 24, overflow: "hidden", padding: 0, scrollMarginTop: 16 }}>
      <header style={{
        padding: "18px 26px", fontSize: "1rem", fontWeight: 600, color: "var(--color-text)",
        backgroundColor: "var(--color-surface-inset)", borderBottom: "1px solid var(--color-border)",
        display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12,
      }}>
        <span>{title}</span>
        {count !== undefined && <span style={{ fontSize: "0.82rem", color: "var(--color-text-muted)" }}>{count}</span>}
      </header>
      {children}
    </section>
  );
}

export function Empty({ heading, desc }: { heading: string; desc?: string }) {
  return (
    <div style={{ padding: "32px 12px", textAlign: "center" }}>
      <div style={{ fontWeight: 600, color: "var(--color-text)" }}>{heading}</div>
      {desc && <div style={{ fontSize: "0.85rem", color: "var(--color-text-muted)", marginTop: 4 }}>{desc}</div>}
    </div>
  );
}

export function Table({ heads, children }: { heads: string[]; children: React.ReactNode }) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
        <thead>
          <tr style={{ color: "var(--color-text-muted)", fontSize: "0.75rem", letterSpacing: "0.06em", textTransform: "uppercase" }}>
            {heads.map((h, i) => <th key={h + i} style={{ ...cell, fontWeight: 600 }}>{h}</th>)}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export const rowStyle: React.CSSProperties = { borderTop: "1px solid var(--color-border)", color: "var(--color-text)" };

const TONES: Record<string, string> = {
  critical: "var(--color-risk-critical, #ef4444)", high: "#f97316", medium: "#eab308", low: "#22c55e",
  pending: "#eab308", approved: "#22c55e", rejected: "#ef4444", new: "#60a5fa", suggested: "#a1a1aa",
  planned: "#a1a1aa", in_progress: "#60a5fa", done: "#22c55e",
};
const LABELS: Record<string, string> = {
  in_progress: "In Progress", new: "Not submitted", suggested: "Suggested", pending: "Awaiting approval",
};

export function Pill({ value, label }: { value: string; label?: string }) {
  const c = TONES[value] ?? "#a1a1aa";
  const text = label ?? LABELS[value] ?? value.charAt(0).toUpperCase() + value.slice(1);
  return (
    <span style={{
      display: "inline-block", padding: "3px 12px", borderRadius: 999, fontSize: "0.78rem", fontWeight: 600,
      color: c, border: `1px solid ${c}`, backgroundColor: "transparent", whiteSpace: "nowrap",
    }}>{text}</span>
  );
}

export function StatTile({ label, value, hint, onClick }: { label: string; value: number | string; hint?: string; onClick?: () => void }) {
  const content = (
    <>
      <div style={{ fontSize: "0.75rem", letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--color-text-muted)" }}>{label}</div>
      <div style={{ fontSize: "1.9rem", fontWeight: 700, color: "var(--color-text)", marginTop: 4 }}>{value}</div>
      {hint && <div style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>{hint}</div>}
    </>
  );
  const style: React.CSSProperties = {
    borderRadius: 20,
    padding: "18px 22px",
    ...(onClick ? {
      width: "100%",
      border: "none",
      color: "inherit",
      textAlign: "left",
      cursor: "pointer",
      font: "inherit",
    } : {}),
  };

  return onClick ? (
    <button type="button" className="neu-raised" onClick={onClick} style={style}>
      {content}
    </button>
  ) : (
    <div className="neu-raised" style={style}>
      {content}
    </div>
  );
}

export const statGrid: React.CSSProperties = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 18 };

export function SmallButton({ children, onClick, disabled, tone }: {
  children: React.ReactNode; onClick?: () => void; disabled?: boolean; tone?: "ok" | "bad" | "plain";
}) {
  const color = tone === "ok" ? "#22c55e" : tone === "bad" ? "#ef4444" : "var(--color-text)";
  return (
    <button type="button" onClick={onClick} disabled={disabled} style={{
      padding: "7px 16px", borderRadius: 10, fontSize: "0.85rem", fontWeight: 600, cursor: disabled ? "not-allowed" : "pointer",
      color, backgroundColor: "var(--color-surface-raised, var(--color-surface))",
      border: `1px solid ${tone && tone !== "plain" ? color : "var(--color-border)"}`, opacity: disabled ? 0.45 : 1,
    }}>{children}</button>
  );
}

export function Banner({ kind, children }: { kind: "info" | "error" | "ok"; children: React.ReactNode }) {
  const c = kind === "error" ? "#ef4444" : kind === "ok" ? "#22c55e" : "#60a5fa";
  return (
    <div role={kind === "error" ? "alert" : "status"} style={{
      padding: "12px 18px", borderRadius: 14, fontSize: "0.9rem", color: "var(--color-text)",
      border: `1px solid ${c}`, backgroundColor: "var(--color-surface-inset)",
    }}>{children}</div>
  );
}

export const fmt = (s?: string | null) => (s ? String(s).replace("T", " ").slice(0, 16) : "–");

export const checkbox: React.CSSProperties = { width: 17, height: 17, cursor: "pointer", accentColor: "#3f3f46" };

export const textarea: React.CSSProperties = {
  padding: "9px 12px", fontSize: "0.9rem", color: "var(--color-text)", backgroundColor: "var(--color-surface-inset)",
  border: "1px solid var(--color-border)", borderRadius: "0.75rem", outline: "none", resize: "vertical", fontFamily: "inherit",
};
