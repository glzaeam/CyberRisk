"use client";
import React from "react";
import { formatRange, pageCount } from "@/lib/utils";

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPage: (p: number) => void;
  onPageSize: (ps: number) => void;
}

export function Pagination({ page, pageSize, total, onPage, onPageSize }: PaginationProps) {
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

  const pages = Array.from({ length: Math.min(count, 7) }, (_, i) => i + 1);

  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "flex-end",
      gap: 8,
      padding: "12px 4px",
      flexWrap: "wrap",
    }}>
      <select
        value={pageSize}
        onChange={e => { onPageSize(Number(e.target.value)); onPage(1); }}
        style={{
          padding: "4px 8px",
          fontSize: "0.8rem",
          backgroundColor: "var(--color-surface-inset)",
          color: "var(--color-text)",
          border: "1px solid var(--color-border)",
          borderRadius: 8,
          cursor: "pointer",
        }}
      >
        {[5, 10, 20].map(n => <option key={n} value={n}>{n} / page</option>)}
      </select>
      <span style={{ fontSize: "0.82rem", color: "var(--color-text-muted)", whiteSpace: "nowrap" }}>
        {formatRange(page, pageSize, total)}
      </span>
      <div style={{ display: "flex", gap: 2 }}>
        <button onClick={() => onPage(page - 1)} disabled={page <= 1} style={btnStyle(false)}>‹</button>
        {pages.map(p => (
          <button key={p} onClick={() => onPage(p)} style={btnStyle(p === page)}>{p}</button>
        ))}
        <button onClick={() => onPage(page + 1)} disabled={page >= count} style={btnStyle(false)}>›</button>
      </div>
    </div>
  );
}
