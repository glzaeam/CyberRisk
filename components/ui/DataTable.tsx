"use client";
import React, { useState, useEffect } from "react";
import { EmptyState } from "./EmptyState";
import { Pagination } from "./Pagination";
import { Database } from "lucide-react";

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  width?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  loading?: boolean;
  error?: string | null;
  filterNode?: React.ReactNode;
  emptyHeading?: string;
  emptyDesc?: string;
  rowKey: (row: T) => string;
  rowLabel?: (row: T) => string;
  onRowClick?: (row: T) => void;
}

export function DataTable<T>({
  columns, data, loading, error, filterNode,
  emptyHeading = "No data", emptyDesc, rowKey, rowLabel, onRowClick,
}: DataTableProps<T>) {
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);

  useEffect(() => { setPage(1); }, [data.length]);

  const slice = data.slice((page - 1) * pageSize, page * pageSize);

  const thStyle: React.CSSProperties = {
    padding: "14px 12px",
    textAlign: "center",
    verticalAlign: "middle",
    fontSize: "0.72rem",
    fontWeight: 700,
    color: "var(--color-text)",
    textTransform: "uppercase",
    letterSpacing: "0.08em",
    backgroundColor: "var(--color-surface-inset)",
    borderBottom: "none",
    whiteSpace: "nowrap",
  };
  const tdStyle: React.CSSProperties = {
    padding: "18px 12px",
    textAlign: "center",
    verticalAlign: "middle",
    fontSize: "0.92rem",
    color: "var(--color-text)",
    borderTop: "1px solid var(--color-border)",
  };

  return (
    <div>
      {filterNode && <div style={{ marginBottom: 12 }}>{filterNode}</div>}
      <div style={{
        backgroundColor: "var(--color-surface)",
        borderRadius: 24,
        padding: 24,
        boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
      }}>
        <div style={{ borderRadius: 14, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 860 }}>
          <thead>
            <tr>
              {columns.map(c => (
                <th key={c.key} style={{ ...thStyle, width: c.width }}>{c.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {columns.map(c => (
                    <td key={c.key} style={tdStyle}>
                      <div style={{ height: 16, borderRadius: 4, backgroundColor: "var(--color-border)", opacity: 0.6 }} />
                    </td>
                  ))}
                </tr>
              ))
            ) : error ? (
              <tr>
                <td colSpan={columns.length}>
                  <EmptyState icon={<Database size={32} />} heading="Failed to load" description={error} />
                </td>
              </tr>
            ) : slice.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>
                  <EmptyState icon={<Database size={32} />} heading={emptyHeading} description={emptyDesc} />
                </td>
              </tr>
            ) : (
              slice.map(row => (
                <tr
                  key={rowKey(row)}
                  aria-label={onRowClick ? rowLabel?.(row) : undefined}
                  tabIndex={onRowClick ? 0 : undefined}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onKeyDown={onRowClick ? e => {
                    if (e.target !== e.currentTarget) return;
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onRowClick(row);
                    }
                  } : undefined}
                  onMouseEnter={e => { e.currentTarget.style.backgroundColor = "var(--color-surface-raised)"; }}
                  onMouseLeave={e => { e.currentTarget.style.backgroundColor = "transparent"; }}
                  style={{ transition: "background 150ms", cursor: onRowClick ? "pointer" : undefined }}
                >
                  {columns.map(c => (
                    <td key={c.key} style={tdStyle}>{c.render(row)}</td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {!loading && !error && (
        <Pagination
          page={page}
          pageSize={pageSize}
          total={data.length}
          onPage={setPage}
        />
      )}
    </div>
    </div>
    </div>
  );
}
