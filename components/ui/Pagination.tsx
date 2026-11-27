"use client";
import React from "react";
import { formatRange, pageCount } from "@/lib/utils";

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPage: (p: number) => void;
}

export function Pagination({ page, pageSize, total, onPage }: PaginationProps) {
  const count = pageCount(total, pageSize);

  const btnStyle = (active: boolean): React.CSSProperties => ({
    padding: "4px 10px",
    minWidth: 32,
    borderRadius: 8,
    border: "none",
    cursor: "pointer",
    fontSize: "0.82rem",
    fontWeight: active ? 600 : 400,
    backgroundColor: active ? "var(--color-surface-raised)" : "transparent",
    color: active ? "var(--color-text)" : "var(--color-text-muted)",
    boxShadow: active
      ? "2px 2px 5px var(--color-shadow-dark), -2px -2px 5px var(--color-shadow-light)"
      : "none",
  });

  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      padding: "14px 20px",
      backgroundColor: "var(--color-surface-inset)",
      borderTop: "1px solid var(--color-border)",
      flexWrap: "wrap",
    }}>
      <span style={{ fontSize: "0.9rem", color: "var(--color-text-muted)" }}>
        Showing <strong style={{ color: "var(--color-text)" }}>{formatRange(page, pageSize, total)}</strong> of {total}
      </span>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ fontSize: "0.82rem", color: "var(--color-text-muted)", whiteSpace: "nowrap" }}>
          Page {page} of {count}
        </span>
        <button onClick={() => onPage(page - 1)} disabled={page <= 1} style={btnStyle(false)}>‹</button>
        <button onClick={() => onPage(page + 1)} disabled={page >= count} style={btnStyle(false)}>›</button>
      </div>
    </div>
  );
}
