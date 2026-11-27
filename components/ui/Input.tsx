"use client";
import React from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string | null;
}

export function Input({ label, error, id, style, ...rest }: InputProps) {
  const inputId = id ?? (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4, width: "100%" }}>
      {label && (
        <label htmlFor={inputId} style={{ fontSize: "0.78rem", color: "var(--color-text-muted)", userSelect: "none" }}>
          {label}
        </label>
      )}
      <input
        id={inputId}
        {...rest}
        style={{
          padding: "9px 12px",
          fontSize: "0.9rem",
          color: "var(--color-text)",
          backgroundColor: "var(--color-surface-inset)",
          border: `1px solid ${error ? "var(--color-risk-critical)" : "var(--color-border)"}`,
          borderRadius: "0.75rem",
          outline: "none",
          width: "100%",
          boxSizing: "border-box",
          ...style,
        }}
      />
      {error && <span style={{ fontSize: "0.75rem", color: "var(--color-risk-critical)" }}>{error}</span>}
    </div>
  );
}
