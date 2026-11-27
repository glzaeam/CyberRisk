import React from "react";

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  icon: React.ReactNode;
  hint?: string;
}

export function StatCard({ label, value, icon, hint }: StatCardProps) {
  return (
    <div
      className="neu-raised"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "24px",
        gap: 16,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ color: "var(--color-text-muted)", display: "flex" }}>{icon}</span>
          <span style={{ fontSize: "0.82rem", color: "var(--color-text-muted)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
            {label}
          </span>
        </div>
        {hint && <span style={{ fontSize: "0.72rem", color: "var(--color-text-muted)" }}>{hint}</span>}
      </div>
      <span style={{ fontSize: "2.4rem", fontWeight: 700, color: "var(--color-text)", lineHeight: 1, flexShrink: 0 }}>
        {value}
      </span>
    </div>
  );
}
