"use client";
import React from "react";

interface SelectOption { value: string; label: string; }
interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string | null;
  options: SelectOption[];
}

export function Select({ label, error, options, id, style, ...rest }: SelectProps) {
  const selectId = id ?? (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4, width: "100%" }}>
      {label && (
        <label htmlFor={selectId} style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>
          {label}
        </label>
      )}
      <select
        id={selectId}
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
          boxSizing: "border-box" as const,
          ...style,
        }}
      >
        {options.map(o => (
          <option key={o.value} value={o.value} style={{ backgroundColor: "var(--color-surface-inset)" }}>
            {o.label}
          </option>
        ))}
      </select>
      {error && <span style={{ fontSize: "0.75rem", color: "var(--color-risk-critical)" }}>{error}</span>}
    </div>
  );
}
