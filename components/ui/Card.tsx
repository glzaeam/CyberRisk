import React from "react";

interface CardProps {
  title?: string;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export function Card({ title, children, className = "", style }: CardProps) {
  return (
    <div className={`neu-raised ${className}`} style={{ overflow: "hidden", ...style }}>
      {title && (
        <div style={{
          padding: "12px 20px",
          borderBottom: "1px solid var(--color-border)",
          fontSize: "0.875rem",
          fontWeight: 600,
          color: "var(--color-text)",
        }}>
          {title}
        </div>
      )}
      <div style={{ padding: 20 }}>{children}</div>
    </div>
  );
}
