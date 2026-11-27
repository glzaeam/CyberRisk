"use client";
import React from "react";

export type BadgeVariant = "low" | "medium" | "high" | "critical" | "admin" | "analyst" | "open" | "in_progress" | "closed" | "planned" | "done";

const COLORS: Record<BadgeVariant, { bg: string; color: string }> = {
  low:         { bg: "rgba(34,197,94,0.15)",   color: "#22C55E" },
  medium:      { bg: "rgba(245,158,11,0.15)",  color: "#F59E0B" },
  high:        { bg: "rgba(249,115,22,0.15)",  color: "#F97316" },
  critical:    { bg: "rgba(239,68,68,0.15)",   color: "#EF4444" },
  admin:       { bg: "rgba(245,158,11,0.15)",  color: "#F59E0B" },
  analyst:     { bg: "rgba(34,197,94,0.15)",   color: "#22C55E" },
  open:        { bg: "rgba(249,115,22,0.15)",  color: "#F97316" },
  in_progress: { bg: "rgba(245,158,11,0.15)",  color: "#F59E0B" },
  closed:      { bg: "rgba(34,197,94,0.15)",   color: "#22C55E" },
  planned:     { bg: "rgba(163,163,163,0.15)", color: "#A3A3A3" },
  done:        { bg: "rgba(34,197,94,0.15)",   color: "#22C55E" },
};

interface BadgeProps { variant: BadgeVariant; label?: string; }

export function Badge({ variant, label }: BadgeProps) {
  const c = COLORS[variant] ?? COLORS.low;
  const text = label ?? variant.replace(/_/g, " ");
  return (
    <span style={{
      display: "inline-flex",
      alignItems: "center",
      padding: "2px 10px",
      borderRadius: 999,
      fontSize: "0.72rem",
      fontWeight: 600,
      backgroundColor: c.bg,
      color: c.color,
      whiteSpace: "nowrap",
      textTransform: "capitalize",
    }}>
      {text}
    </span>
  );
}
