import React from "react";
import Link from "next/link";

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  icon: React.ReactNode;
  hint?: string;
  href?: string;
}

export function StatCard({ label, value, icon, hint, href }: StatCardProps) {
  const card = (
    <div
      className="neu-raised"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "24px",
        gap: 16,
        cursor: href ? "pointer" : undefined,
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

  return href ? (
    <Link href={href} style={{ display: "block", color: "inherit", textDecoration: "none" }}>
      {card}
    </Link>
  ) : card;
}
