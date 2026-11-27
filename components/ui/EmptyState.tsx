import React from "react";

interface EmptyStateProps {
  icon?: React.ReactNode;
  heading: string;
  description?: string;
}

export function EmptyState({ icon, heading, description }: EmptyStateProps) {
  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: "48px 24px",
      gap: 10,
      color: "var(--color-text-muted)",
      textAlign: "center",
    }}>
      {icon && <span style={{ fontSize: "2rem", opacity: 0.4, display: "flex" }}>{icon}</span>}
      <p style={{ margin: 0, fontWeight: 600, color: "var(--color-text)", fontSize: "0.95rem" }}>{heading}</p>
      {description && <p style={{ margin: 0, fontSize: "0.82rem" }}>{description}</p>}
    </div>
  );
}
