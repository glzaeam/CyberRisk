"use client";
import React, { useState, useEffect, useMemo, useRef } from "react";
import { getRisks, addRisk, deleteRisk } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { Button, Input, Select, Modal, RoleGate } from "@/components/ui";
import type { Risk } from "@/lib/types";
import { formatDate } from "@/lib/utils";

const scaleOptions = [1, 2, 3, 4, 5].map(n => ({ value: String(n), label: String(n) }));
const PAGE_SIZE = 10;

const severityOptions = [
  { value: "all", label: "All severities" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
];

const statusOptions = [
  { value: "all", label: "All statuses" },
  { value: "open", label: "Open" },
  { value: "in_progress", label: "Mitigating" },
  { value: "accepted", label: "Accepted" },
  { value: "closed", label: "Closed" },
];

const statusLabel: Record<string, string> = {
  open: "Open",
  in_progress: "Mitigating",
  accepted: "Accepted",
  closed: "Closed",
};

const severityStyle: Record<string, { bg: string; color: string }> = {
  critical: { bg: "rgba(239,68,68,0.15)", color: "#ef4444" },
  high: { bg: "rgba(249,115,22,0.15)", color: "#f97316" },
  medium: { bg: "rgba(245,158,11,0.15)", color: "#f59e0b" },
  low: { bg: "rgba(34,197,94,0.15)", color: "#22c55e" },
};

function computePreviewScore(l: number, i: number) { return l * i; }

function capitalize(s: string) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

function controlPercent(v: number | undefined) {
  if (v === undefined || v === null || Number.isNaN(Number(v))) return "–";
  const n = Number(v);
  if (n <= 1) return `${Math.round(n * 100)}%`;
  if (n <= 5) return `${n * 20}%`;
  return `${Math.round(n)}%`;
}

/* ---------- small icons ---------- */
const SearchIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
  </svg>
);
const FilterIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 5h18l-7 8v6l-4 2v-8L3 5z" />
  </svg>
);
const EyeIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />
  </svg>
);
const PlusIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M12 5v14M5 12h14" />
  </svg>
);
const ChevronIcon = ({ dir }: { dir: "left" | "right" }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={dir === "left" ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"} />
  </svg>
);

/* ---------- filter icon button with hover name + dropdown ---------- */
function FilterIconButton({
  label, value, options, onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const active = value !== "all";
  const current = options.find(o => o.value === value)?.label ?? label;

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        type="button"
        aria-label={label}
        onClick={() => setOpen(o => !o)}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        style={{
          position: "relative",
          width: 42, height: 42,
          display: "grid", placeItems: "center",
          borderRadius: 12,
          border: "1px solid var(--color-border, #e4e4e7)",
          backgroundColor: active ? "#3f3f46" : "var(--color-surface, #fff)",
          color: active ? "#fff" : "var(--color-text-muted, #71717a)",
          cursor: "pointer",
          boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
        }}
      >
        <FilterIcon />
        {active && (
          <span style={{ position: "absolute", top: 7, right: 7, width: 7, height: 7, borderRadius: "50%", backgroundColor: "#22c55e", border: "1.5px solid #fff" }} />
        )}
      </button>

      {hover && !open && (
        <div
          role="tooltip"
          style={{
            position: "absolute", top: "calc(100% + 8px)", left: "50%", transform: "translateX(-50%)",
            padding: "5px 10px", borderRadius: 8, backgroundColor: "#27272a", color: "#fff",
            fontSize: "0.75rem", whiteSpace: "nowrap", zIndex: 30, pointerEvents: "none",
          }}
        >
          {active ? `${label}: ${current}` : label}
        </div>
      )}

      {open && (
        <div
          style={{
            position: "absolute", top: "calc(100% + 8px)", right: 0, minWidth: 170,
            padding: 6, borderRadius: 14, backgroundColor: "var(--color-surface, #fff)",
            border: "1px solid var(--color-border, #e4e4e7)",
            boxShadow: "0 12px 30px rgba(0,0,0,0.12)", zIndex: 40,
          }}
        >
          {options.map(o => (
            <button
              key={o.value}
              type="button"
              onClick={() => { onChange(o.value); setOpen(false); }}
              style={{
                display: "block", width: "100%", textAlign: "left",
                padding: "8px 12px", borderRadius: 8, border: "none",
                fontSize: "0.85rem", cursor: "pointer",
                backgroundColor: o.value === value ? "var(--color-surface-inset, #f4f4f5)" : "transparent",
                color: "var(--color-text, #18181b)",
                fontWeight: o.value === value ? 600 : 400,
              }}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- pills ---------- */
function SeverityPill({ severity, score }: { severity: string; score: number }) {
  const s = severityStyle[severity] ?? severityStyle.low;
  return (
    <span style={{
      display: "inline-block", padding: "4px 12px", borderRadius: 999,
      backgroundColor: s.bg, color: s.color, fontSize: "0.8rem", fontWeight: 500, whiteSpace: "nowrap",
    }}>
      {capitalize(severity)} · {score}
    </span>
  );
}

function StatusPill({ status }: { status: string }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 12px", borderRadius: 999,
      backgroundColor: "var(--color-surface-inset, #f7f7f8)", border: "1px solid var(--color-border, #e4e4e7)",
      color: "var(--color-text, #27272a)", fontSize: "0.8rem", whiteSpace: "nowrap",
    }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "#a1a1aa" }} />
      {statusLabel[status] ?? capitalize(status)}
    </span>
  );
}

const th: React.CSSProperties = {
  padding: "14px 12px", fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.08em",
  textTransform: "uppercase", color: "var(--color-text, #18181b)", textAlign: "center",
};
const td: React.CSSProperties = {
  padding: "18px 12px", textAlign: "center", fontSize: "0.92rem",
  color: "var(--color-text, #27272a)", borderTop: "1px solid var(--color-border, #eeeeef)",
};

export default function RiskRegisterPage() {
  const [risks, setRisks] = useState<Risk[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [showAdd, setShowAdd] = useState(false);
  const [showDetail, setShowDetail] = useState<Risk | null>(null);
  const [hoverId, setHoverId] = useState<string | number | null>(null);

  const [addForm, setAddForm] = useState({
    name: "", asset: "", category: "", description: "",
    likelihood: 3, impact: 3, assetValue: 3, controlStrength: 2,
  });
  const [addErrors, setAddErrors] = useState<Record<string, string>>({});
  const [addLoading, setAddLoading] = useState(false);

  const load = () => {
    setLoading(true);
    getRisks()
      .then(r => { setRisks(r); setError(null); })
      .catch(() => setError("Failed to load risks."))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);
  useEffect(() => { setPage(1); }, [search, severityFilter, statusFilter]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return risks
      .filter(r => {
        if (q && !r.name.toLowerCase().includes(q) &&
            !r.asset.toLowerCase().includes(q) &&
            !r.category.toLowerCase().includes(q)) return false;
        if (severityFilter !== "all" && r.residualSeverity !== severityFilter) return false;
        if (statusFilter !== "all" && r.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => (b.residualScore ?? 0) - (a.residualScore ?? 0));
  }, [risks, search, severityFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(start, start + PAGE_SIZE);

  const handleDelete = async (r: Risk) => {
    if (!window.confirm(`Delete risk "${r.name}"? This cannot be undone.`)) return;
    try {
      await deleteRisk(r.id);
      setShowDetail(null);
      load();
    } catch {
      alert("Failed to delete risk.");
    }
  };

  const validateAdd = () => {
    const errs: Record<string, string> = {};
    if (!addForm.name.trim()) errs.name = "Risk name is required.";
    if (!addForm.asset.trim()) errs.asset = "Asset is required.";
    return errs;
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateAdd();
    if (Object.keys(errs).length > 0) { setAddErrors(errs); return; }
    setAddErrors({});
    setAddLoading(true);
    try {
      const session = getSession();
      await addRisk({
        name: addForm.name.trim(),
        description: addForm.description.trim(),
        asset: addForm.asset.trim(),
        category: addForm.category.trim() || "General",
        likelihood: addForm.likelihood,
        impact: addForm.impact,
        assetValue: addForm.assetValue,
        controlStrength: addForm.controlStrength,
        ownerId: session?.userId,
      });
      setShowAdd(false);
      setAddForm({ name: "", asset: "", category: "", description: "", likelihood: 3, impact: 3, assetValue: 3, controlStrength: 2 });
      load();
    } catch {
      alert("Failed to add risk.");
    } finally {
      setAddLoading(false);
    }
  };

  const previewScore = computePreviewScore(addForm.likelihood, addForm.impact);

  const pagerBtn = (disabled: boolean): React.CSSProperties => ({
    width: 38, height: 38, display: "grid", placeItems: "center", borderRadius: 10,
    border: "1px solid var(--color-border, #e4e4e7)",
    backgroundColor: disabled ? "transparent" : "var(--color-surface, #fff)",
    color: "var(--color-text-muted, #71717a)", cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.45 : 1,
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Top bar: search left, filters + add right */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div style={{ position: "relative", width: "100%", maxWidth: 480 }}>
          <span style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: "var(--color-text-muted, #71717a)", display: "flex" }}>
            <SearchIcon />
          </span>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by risk, category or asset…"
            style={{
              width: "100%", height: 46, padding: "0 16px 0 44px", fontSize: "0.95rem",
              color: "var(--color-text, #18181b)", backgroundColor: "var(--color-surface, #fff)",
              border: "1px solid var(--color-border, #e4e4e7)", borderRadius: 14, outline: "none",
              boxShadow: "0 1px 2px rgba(0,0,0,0.04)", boxSizing: "border-box",
            }}
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <FilterIconButton label="All severities" value={severityFilter} options={severityOptions} onChange={setSeverityFilter} />
          <FilterIconButton label="All statuses" value={statusFilter} options={statusOptions} onChange={setStatusFilter} />
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            style={{
              height: 46, padding: "0 20px", display: "inline-flex", alignItems: "center", gap: 8,
              borderRadius: 12, border: "none", backgroundColor: "#3f3f46", color: "#fff",
              fontSize: "0.95rem", fontWeight: 500, cursor: "pointer",
              boxShadow: "0 4px 10px rgba(0,0,0,0.18)",
            }}
          >
            <PlusIcon /> Add risk
          </button>
        </div>
      </div>

      {/* Table card */}
      <div style={{
        backgroundColor: "var(--color-surface, #fff)", borderRadius: 24, padding: 24,
        boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
      }}>
        {loading ? (
          <div style={{ padding: 48, textAlign: "center", color: "var(--color-text-muted, #71717a)" }}>Loading risks…</div>
        ) : error ? (
          <div style={{ padding: 48, textAlign: "center", color: "var(--color-risk-critical, #ef4444)" }}>{error}</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 48, textAlign: "center" }}>
            <div style={{ fontWeight: 600, color: "var(--color-text, #18181b)" }}>No risks found</div>
            <div style={{ fontSize: "0.85rem", color: "var(--color-text-muted, #71717a)", marginTop: 4 }}>
              Adjust your filters or scan a system to add risks.
            </div>
          </div>
        ) : (
          <div style={{ borderRadius: 14, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 860 }}>
                <thead>
                  <tr style={{ backgroundColor: "var(--color-surface-inset, #f7f7f8)" }}>
                    <th style={th}>Risk</th>
                    <th style={th}>Asset</th>
                    <th style={th}>L × I × A</th>
                    <th style={th}>Controls</th>
                    <th style={th}>Inherent</th>
                    <th style={th}>Residual</th>
                    <th style={th}>Status</th>
                    <th style={{ ...th, width: 56 }} />
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map(r => {
                    const hovered = hoverId === r.id;
                    return (
                      <tr
                        key={r.id}
                        onMouseEnter={() => setHoverId(r.id)}
                        onMouseLeave={() => setHoverId(null)}
                        style={{
                          backgroundColor: hovered ? "var(--color-surface-inset, #f5f5f6)" : "transparent",
                          transition: "background-color 120ms ease",
                        }}
                      >
                        <td style={td}>
                          <div style={{ fontSize: "0.98rem", fontWeight: 500 }}>{r.name}</div>
                          <div style={{ fontSize: "0.8rem", color: "var(--color-text-muted, #71717a)", marginTop: 3 }}>{r.category}</div>
                        </td>
                        <td style={td}>{r.asset}</td>
                        <td style={{ ...td, fontSize: "0.82rem", color: "var(--color-text-muted, #52525b)" }}>
                          {r.likelihood} <span style={{ opacity: 0.6 }}>×</span> {r.impact} <span style={{ opacity: 0.6 }}>×</span> {(r as any).assetValue ?? "–"}
                        </td>
                        <td style={td}>{controlPercent(r.controlStrength as number)}</td>
                        <td style={td}><SeverityPill severity={r.inherentSeverity} score={r.inherentScore} /></td>
                        <td style={td}><SeverityPill severity={r.residualSeverity} score={r.residualScore} /></td>
                        <td style={td}><StatusPill status={r.status} /></td>
                        <td style={td}>
                          <button
                            type="button"
                            aria-label={`View ${r.name}`}
                            title="View"
                            onClick={() => setShowDetail(r)}
                            style={{
                              background: "none", border: "none", cursor: "pointer", padding: 6,
                              display: "grid", placeItems: "center",
                              color: hovered ? "var(--color-text, #18181b)" : "var(--color-text-muted, #a1a1aa)",
                              transition: "color 120ms ease",
                            }}
                          >
                            <EyeIcon />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Footer — joined to the table as a grey band */}
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              padding: "14px 20px",
              backgroundColor: "var(--color-surface-inset, #f7f7f8)",
              borderTop: "1px solid var(--color-border, #eeeeef)",
            }}>
              <span style={{ fontSize: "0.9rem", color: "var(--color-text-muted, #71717a)" }}>
                Showing <strong style={{ color: "var(--color-text, #18181b)" }}>{start + 1}–{Math.min(start + PAGE_SIZE, filtered.length)}</strong> of {filtered.length}
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: "0.82rem", color: "var(--color-text-muted, #71717a)" }}>
                  Page {safePage} of {totalPages}
                </span>
                <button type="button" aria-label="Previous page" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)} style={pagerBtn(safePage <= 1)}>
                  <ChevronIcon dir="left" />
                </button>
                <button type="button" aria-label="Next page" disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)} style={pagerBtn(safePage >= totalPages)}>
                  <ChevronIcon dir="right" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add Risk Modal */}
      <Modal open={showAdd} onClose={() => { setShowAdd(false); setAddErrors({}); }} title="Add Risk" maxWidth={560}>
        <form onSubmit={handleAddSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Input label="Risk Name" value={addForm.name} onChange={e => setAddForm(f => ({ ...f, name: e.target.value }))} error={addErrors.name} required />
          <Input label="Asset" value={addForm.asset} onChange={e => setAddForm(f => ({ ...f, asset: e.target.value }))} error={addErrors.asset} required />
          <Input label="Category" value={addForm.category} onChange={e => setAddForm(f => ({ ...f, category: e.target.value }))} placeholder="e.g. Injection, XSS, Misconfiguration" />

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Select label="Likelihood (1–5)" value={String(addForm.likelihood)} onChange={e => setAddForm(f => ({ ...f, likelihood: Number(e.target.value) }))} options={scaleOptions} />
            <Select label="Impact (1–5)" value={String(addForm.impact)} onChange={e => setAddForm(f => ({ ...f, impact: Number(e.target.value) }))} options={scaleOptions} />
            <Select label="Asset Value (1–5)" value={String(addForm.assetValue)} onChange={e => setAddForm(f => ({ ...f, assetValue: Number(e.target.value) }))} options={scaleOptions} />
            <Select label="Control Strength (1–5)" value={String(addForm.controlStrength)} onChange={e => setAddForm(f => ({ ...f, controlStrength: Number(e.target.value) }))} options={scaleOptions} />
          </div>

          <div style={{ padding: "10px 14px", borderRadius: 10, backgroundColor: "var(--color-surface-inset)", fontSize: "0.85rem", color: "var(--color-text)" }}>
            Inherent Score: <strong>{previewScore}</strong>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <label style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>Description</label>
            <textarea
              value={addForm.description}
              onChange={e => setAddForm(f => ({ ...f, description: e.target.value }))}
              rows={3}
              placeholder="Describe the risk and its potential impact…"
              style={{
                padding: "9px 12px", fontSize: "0.9rem", color: "var(--color-text)",
                backgroundColor: "var(--color-surface-inset)", border: "1px solid var(--color-border)",
                borderRadius: "0.75rem", outline: "none", resize: "vertical", fontFamily: "inherit",
              }}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
            <Button variant="secondary" type="button" onClick={() => { setShowAdd(false); setAddErrors({}); }}>Cancel</Button>
            <Button type="submit" loading={addLoading}>Add Risk</Button>
          </div>
        </form>
      </Modal>

      {/* Detail Modal */}
      {showDetail && (
        <Modal open={!!showDetail} onClose={() => setShowDetail(null)} title="Risk Detail" maxWidth={600}>
          <dl style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px 20px", margin: 0 }}>
            {[
              ["Name", showDetail.name],
              ["Asset", showDetail.asset],
              ["Category", showDetail.category],
              ["Likelihood", showDetail.likelihood],
              ["Impact", showDetail.impact],
              ["Inherent Score", showDetail.inherentScore],
              ["Residual Score", showDetail.residualScore],
              ["Inherent Severity", showDetail.inherentSeverity],
              ["Residual Severity", showDetail.residualSeverity],
              ["Status", statusLabel[showDetail.status] ?? showDetail.status],
              ["Control Strength", showDetail.controlStrength],
              ["Created At", formatDate(showDetail.createdAt)],
            ].map(([k, v]) => (
              <div key={k as string}>
                <dt style={{ fontSize: "0.72rem", color: "var(--color-text-muted)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 2 }}>{k}</dt>
                <dd style={{ margin: 0, fontSize: "0.9rem", color: "var(--color-text)", fontWeight: 500 }}>{v as string}</dd>
              </div>
            ))}
            {showDetail.description && (
              <div style={{ gridColumn: "1 / -1" }}>
                <dt style={{ fontSize: "0.72rem", color: "var(--color-text-muted)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 2 }}>Description</dt>
                <dd style={{ margin: 0, fontSize: "0.88rem", color: "var(--color-text)", lineHeight: 1.5 }}>{showDetail.description}</dd>
              </div>
            )}
            {showDetail.accepted && (
              <>
                <div style={{ gridColumn: "1 / -1" }}>
                  <dt style={{ fontSize: "0.72rem", color: "var(--color-text-muted)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 2 }}>Acceptance Reason</dt>
                  <dd style={{ margin: 0, fontSize: "0.88rem", color: "var(--color-text)", lineHeight: 1.5 }}>{showDetail.acceptanceReason}</dd>
                </div>
                <div>
                  <dt style={{ fontSize: "0.72rem", color: "var(--color-text-muted)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 2 }}>Accepted By</dt>
                  <dd style={{ margin: 0, fontSize: "0.9rem", color: "var(--color-text)", fontWeight: 500 }}>{showDetail.acceptedBy}</dd>
                </div>
                <div>
                  <dt style={{ fontSize: "0.72rem", color: "var(--color-text-muted)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 2 }}>Accepted At</dt>
                  <dd style={{ margin: 0, fontSize: "0.9rem", color: "var(--color-text)", fontWeight: 500 }}>{showDetail.acceptedAt ? formatDate(showDetail.acceptedAt) : "—"}</dd>
                </div>
              </>
            )}
          </dl>

          <RoleGate allow={["admin"]}>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 20 }}>
              <Button
                variant="ghost"
                onClick={() => handleDelete(showDetail)}
                style={{ color: "var(--color-risk-critical)", border: "1px solid rgba(239,68,68,0.3)" }}
              >
                Delete risk
              </Button>
            </div>
          </RoleGate>
        </Modal>
      )}
    </div>
  );
}