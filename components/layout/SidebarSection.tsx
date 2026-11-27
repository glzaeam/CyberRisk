import React from "react";

export function SidebarSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 4 }}>
      <p style={{
        margin: 0,
        fontSize: "0.62rem",
        fontWeight: 700,
        letterSpacing: "0.1em",
        textTransform: "uppercase",
        color: "var(--color-text-muted)",
        padding: "8px 12px 2px",
      }}>
        {title}
      </p>
      {children}
    </div>
  );
}
