"use client";
import React, { useEffect, useState, useMemo } from "react";
import { getMitigations, getRisks, updateMitigation, addMitigationToPlan, submitMitigations } from "@/lib/api";
import { Button, Modal, Input, Select } from "@/components/ui";
import type { Mitigation, Risk } from "@/lib/types";
import type { ApprovalMitigation } from "@/lib/approval-types";
import { Pill } from "./approval-ui";

function futureDate(days: number): string {
  return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
}

function effortLabel(n: number) {
  if (n <= 2) return "Low";
  if (n === 3) return "Medium";
  return "High";
}

function gainPercent(v: number | undefined) {
  if (v === undefined || v === null || Number.isNaN(Number(v))) return "–";
  const n = Number(v);
  if (n <= 1) return `+${Math.round(n * 100)}%`;
  if (n <= 5) return `+${n * 20}%`;
  return `+${Math.round(n)}%`;
}

const PlusIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
    <path d="M12 5v14M5 12h14" />
  </svg>
);

/* ---------- shared pieces ---------- */
function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="neu-raised" style={{ borderRadius: 24, overflow: "hidden", alignSelf: "start", padding: 0 }}>
      <header style={{
        padding: "18px 26px", fontSize: "1rem", fontWeight: 600,
        color: "var(--color-text, #18181b)",
        backgroundColor: "var(--color-surface-inset, #f7f7f8)",
        borderBottom: "1px solid var(--color-border, #eeeeef)",
      }}>
        {title}
      </header>
      <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 14 }}>
        {children}
      </div>
    </section>
  );
}

const itemStyle: React.CSSProperties = {
  display: "flex", alignItems: "center", gap: 16,
  padding: "16px 20px", borderRadius: 16,
  border: "1px solid var(--color-border, #e4e4e7)",
  backgroundColor: "var(--color-surface-inset, #fafafa)",
};

const titleStyle: React.CSSProperties = {
  fontSize: "1rem", fontWeight: 500, color: "var(--color-text, #18181b)", lineHeight: 1.35,
};
const metaStyle: React.CSSProperties = {
  fontSize: "0.82rem", color: "var(--color-text-muted, #71717a)", lineHeight: 1.45,
};

function EmptyState({ heading, desc }: { heading: string; desc: string }) {
  return (
    <div style={{ padding: "32px 12px", textAlign: "center" }}>
      <div style={{ fontWeight: 600, color: "var(--color-text, #18181b)" }}>{heading}</div>
      <div style={{ fontSize: "0.85rem", color: "var(--color-text-muted, #71717a)", marginTop: 4 }}>{desc}</div>
    </div>
  );
}

export default function MitigationsPage() {
  const [mitigations, setMitigations] = useState<ApprovalMitigation[]>([]);
  const [risks, setRisks] = useState<Risk[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [selectedSystem, setSelectedSystem] = useState<string | null>(null);
  const [otherPage, setOtherPage] = useState(1);
  const [otherSize, setOtherSize] = useState(5);

  const [addForm, setAddForm] = useState({
    title: "", description: "", riskId: "",
    effort: 2, dueDate: "",
    controlsGain: 3, riskReduction: 50,
  });
  const [addErrors, setAddErrors] = useState<Record<string, string>>({});
  const [addLoading, setAddLoading] = useState(false);

  const riskName = (id: string) => risks.find(r => r.id === id)?.name ?? id;

  const load = () => {
    Promise.all([getMitigations(), getRisks()]).then(([m, r]) => {
      setMitigations(m);
      setRisks(r);
      setLoading(false);
    });
  };

  useEffect(() => { load(); }, []);

  const ALL = "__all__";
  const riskById = useMemo(() => new Map(risks.map(r => [r.id, r])), [risks]);
  const systemOf = (m: ApprovalMitigation) => riskById.get(m.riskId)?.asset ?? "";

  // systems = distinct assets; default = asset of the most recently created risk (your latest scan)
  const systems = useMemo(() => Array.from(new Set(risks.map(r => r.asset).filter(Boolean))).sort(), [risks]);
  const latestSystem = useMemo(() => {
    if (risks.length === 0) return null;
    return [...risks].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0].asset || null;
  }, [risks]);
  const activeSystem = selectedSystem ?? latestSystem ?? ALL;

  const byPriority = (a: ApprovalMitigation, b: ApprovalMitigation) =>
    (riskById.get(b.riskId)?.residualScore ?? 0) - (riskById.get(a.riskId)?.residualScore ?? 0) ||
    b.controlsGain - a.controlsGain;

  // Not yet sent to the Admin: system suggestions and fixes the Admin rejected
  const planned = useMemo(
    () => mitigations.filter(m => m.status === "planned" && (m.approval === "suggested" || m.approval === "rejected")),
    [mitigations]
  );
  // Sent to the Admin, waiting for a decision
  const waiting = useMemo(
    () => mitigations.filter(m => m.status === "planned" && m.approval === "pending"),
    [mitigations]
  );

  // Recommended: only fixes for the selected system
  const recommended = useMemo(
    () => planned.filter(m => activeSystem === ALL || systemOf(m) === activeSystem).sort(byPriority),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [planned, activeSystem, riskById]
  );

  // Other pending fixes: still Planned, but for other systems
  const otherPending = useMemo(
    () => planned.filter(m => activeSystem !== ALL && systemOf(m) !== activeSystem).sort(byPriority),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [planned, activeSystem, riskById]
  );
  const otherPages = Math.max(1, Math.ceil(otherPending.length / otherSize));
  const otherPageSafe = Math.min(otherPage, otherPages);
  const otherRows = otherPending.slice((otherPageSafe - 1) * otherSize, otherPageSafe * otherSize);
  const otherFrom = otherPending.length === 0 ? 0 : (otherPageSafe - 1) * otherSize + 1;
  const otherTo = Math.min(otherPageSafe * otherSize, otherPending.length);

  const plan = useMemo(
    () => mitigations.filter(m => m.approval === "approved" && (m.status === "in_progress" || m.status === "done")),
    [mitigations]
  );

  const handleStatusChange = async (id: string, status: Mitigation["status"]) => {
    try {
      const updated = await updateMitigation(id, { status });
      setMitigations(prev => prev.map(m => m.id === id ? updated : m));
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to update mitigation status.");
    }
  };

  // "+" now means "send to the Admin for approval"
  const handlePromote = async (m: ApprovalMitigation) => {
    try {
      const r = await submitMitigations([m.id]);
      setMitigations(prev => prev.map(x => r.updated.find(u => u.id === x.id) ?? x));
    } catch (e) {
      alert(e instanceof Error ? e.message : "Could not submit for approval.");
    }
  };

  const validateAdd = () => {
    const errs: Record<string, string> = {};
    if (!addForm.title.trim()) errs.title = "Title is required.";
    if (!addForm.riskId) errs.riskId = "Risk is required.";
    return errs;
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateAdd();
    if (Object.keys(errs).length > 0) { setAddErrors(errs); return; }
    setAddErrors({});
    setAddLoading(true);
    try {
      await addMitigationToPlan({
        riskId: addForm.riskId,
        title: addForm.title.trim(),
        description: addForm.description.trim(),
        status: "planned",
        dueDate: addForm.dueDate,
        effort: addForm.effort,
        riskReduction: addForm.riskReduction,
        controlsGain: addForm.controlsGain,
      });
      setShowAdd(false);
      setAddForm({ title: "", description: "", riskId: "", effort: 2, dueDate: futureDate(14), controlsGain: 3, riskReduction: 50 });
      load();
    } catch {
      alert("Failed to add mitigation.");
    } finally {
      setAddLoading(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div style={{ minWidth: 260 }}>
          <Select
            label="System"
            value={activeSystem}
            onChange={e => { setSelectedSystem(e.target.value); setOtherPage(1); }}
            options={[
              { value: ALL, label: "All systems" },
              ...systems.map(s => ({ value: s, label: s })),
            ]}
          />
        </div>
        <Button
          onClick={() => {
            setAddForm(form => ({ ...form, dueDate: form.dueDate || futureDate(14) }));
            setShowAdd(true);
          }}
        >
          + Add Mitigation
        </Button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 28 }}>
        {/* Recommended */}
        <Panel title="Recommended: send to Admin for approval">
          {loading ? (
            <EmptyState heading="Loading…" desc="" />
          ) : recommended.length === 0 ? (
            <EmptyState heading="No planned mitigations for this system" desc="Scan a system and add its findings, or pick another system." />
          ) : (
            recommended.map((m, i) => (
              <div key={m.id} style={itemStyle}>
                <span style={{
                  flexShrink: 0, width: 32, height: 32, display: "grid", placeItems: "center",
                  borderRadius: "50%", backgroundColor: "var(--color-surface, #fff)",
                  boxShadow: "0 2px 6px rgba(0,0,0,0.1)",
                  fontSize: "0.85rem", fontWeight: 600, color: "var(--color-text, #18181b)",
                }}>
                  {i + 1}
                </span>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={titleStyle}>{m.title}</div>
                  <div style={metaStyle}>For: {riskName(m.riskId)}</div>
                  <div style={metaStyle}>
                    Effort: {effortLabel(m.effort)} · Raises controls by {gainPercent(m.controlsGain)}
                  </div>
                  {m.approval === "rejected" && (
                    <div style={{ ...metaStyle, color: "#ef4444" }}>
                      Rejected by {m.reviewedBy ?? "Admin"}: {m.reviewNote || "no reason given"}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  aria-label={`Submit "${m.title}" for approval`}
                  title="Send to Admin for approval"
                  onClick={() => handlePromote(m)}
                  style={{
                    flexShrink: 0, width: 40, height: 40, display: "grid", placeItems: "center",
                    borderRadius: 10, border: "none", cursor: "pointer",
                    backgroundColor: "#3f3f46", color: "#fff",
                    boxShadow: "0 4px 10px rgba(0,0,0,0.18)",
                  }}
                >
                  <PlusIcon />
                </button>
              </div>
            ))
          )}
        </Panel>

        {/* Plan */}
        <Panel title="Mitigation plan (approved by Admin)">
          {loading ? (
            <EmptyState heading="Loading…" desc="" />
          ) : plan.length === 0 ? (
            <EmptyState heading="No active mitigations" desc="Once the Admin approves a fix it appears here as In Progress." />
          ) : (
            plan.map(m => (
              <div key={m.id} style={{ ...itemStyle, justifyContent: "space-between", backgroundColor: "transparent" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={titleStyle}>{m.title}</div>
                  <div style={metaStyle}>
                    {riskName(m.riskId)} · due {String(m.dueDate).slice(0, 10)}
                  </div>
                </div>
                <select
                  value={m.status}
                  onChange={e => handleStatusChange(m.id, e.target.value as Mitigation["status"])}
                  aria-label={`Status for ${m.title}`}
                  style={{
                    flexShrink: 0,
                    padding: "7px 12px", fontSize: "0.88rem", cursor: "pointer",
                    backgroundColor: "var(--color-surface-inset, #f7f7f8)",
                    color: "var(--color-text, #27272a)",
                    border: "1px solid var(--color-border, #e4e4e7)",
                    borderRadius: 10,
                  }}
                >
                  <option value="in_progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
              </div>
            ))
          )}
        </Panel>
      </div>

      {/* Waiting for the Admin */}
      {!loading && waiting.length > 0 && (
        <Panel title={`Waiting for Admin approval (${waiting.length})`}>
          {waiting.map(m => (
            <div key={m.id} style={{ ...itemStyle, justifyContent: "space-between" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={titleStyle}>{m.title}</div>
                <div style={metaStyle}>{riskName(m.riskId)} · submitted {String(m.submittedAt ?? "").slice(0, 10)}</div>
              </div>
              <Pill value="pending" />
            </div>
          ))}
        </Panel>
      )}

      {/* Other pending fixes (still Planned, other systems) */}
      {!loading && otherPending.length > 0 && (
        <section className="neu-raised" style={{ borderRadius: 24, overflow: "hidden", padding: 0 }}>
          <header style={{
            padding: "18px 26px", fontSize: "1rem", fontWeight: 600,
            color: "var(--color-text)", backgroundColor: "var(--color-surface-inset)",
            borderBottom: "1px solid var(--color-border)",
          }}>
            Other suggested fixes ({otherPending.length})
          </header>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "center", fontSize: "0.9rem" }}>
              <thead>
                <tr style={{ color: "var(--color-text-muted)", fontSize: "0.75rem", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                  {["Fix", "For", "System", "Controls gain", ""].map(h => (
                    <th key={h} style={{ padding: "14px 16px", fontWeight: 600, textAlign: "center" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {otherRows.map(m => (
                  <tr key={m.id} style={{ borderTop: "1px solid var(--color-border)", color: "var(--color-text)" }}>
                    <td style={{ padding: "14px 16px", textAlign: "center" }}>{m.title}</td>
                    <td style={{ padding: "14px 16px", textAlign: "center" }}>{riskName(m.riskId)}</td>
                    <td style={{ padding: "14px 16px", textAlign: "center" }}>{systemOf(m) || "–"}</td>
                    <td style={{ padding: "14px 16px", textAlign: "center" }}>{gainPercent(m.controlsGain)}</td>
                    <td style={{ padding: "14px 16px", textAlign: "center" }}>
                      <button
                        type="button"
                        aria-label={`Submit "${m.title}" for approval`}
                        title="Send to Admin for approval"
                        onClick={() => handlePromote(m)}
                        style={{
                          width: 36, height: 36, display: "inline-grid", placeItems: "center",
                          borderRadius: 10, border: "none", cursor: "pointer",
                          backgroundColor: "var(--color-surface-raised)", color: "var(--color-text)",
                        }}
                      >
                        <PlusIcon />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{
            display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 16, flexWrap: "wrap",
            padding: "14px 24px", borderTop: "1px solid var(--color-border)",
            color: "var(--color-text-muted)", fontSize: "0.85rem",
          }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
              Rows per page
              <select
                value={otherSize}
                onChange={e => { setOtherSize(Number(e.target.value)); setOtherPage(1); }}
                style={{
                  padding: "4px 8px", borderRadius: 8, cursor: "pointer",
                  color: "var(--color-text)", backgroundColor: "var(--color-surface-inset)",
                  border: "1px solid var(--color-border)",
                }}
              >
                {[5, 10, 20].map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <span>{otherFrom}–{otherTo} of {otherPending.length}</span>
            <button type="button" disabled={otherPageSafe <= 1} onClick={() => setOtherPage(otherPageSafe - 1)}
              style={{
                padding: "6px 14px", borderRadius: 10, border: "1px solid var(--color-border)", cursor: "pointer",
                color: "var(--color-text)", backgroundColor: "var(--color-surface-raised)",
                opacity: otherPageSafe <= 1 ? 0.4 : 1,
              }}>
              Previous
            </button>
            <button type="button" disabled={otherPageSafe >= otherPages} onClick={() => setOtherPage(otherPageSafe + 1)}
              style={{
                padding: "6px 14px", borderRadius: 10, border: "1px solid var(--color-border)", cursor: "pointer",
                color: "var(--color-text)", backgroundColor: "var(--color-surface-raised)",
                opacity: otherPageSafe >= otherPages ? 0.4 : 1,
              }}>
              Next
            </button>
          </div>
        </section>
      )}

      {/* Add Mitigation Modal */}
      <Modal open={showAdd} onClose={() => { setShowAdd(false); setAddErrors({}); }} title="Add Mitigation" maxWidth={520}>
        <form onSubmit={handleAddSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Input
            label="Title"
            value={addForm.title}
            onChange={e => setAddForm(f => ({ ...f, title: e.target.value }))}
            error={addErrors.title}
            required
          />

          <Select
            label="Related Risk"
            value={addForm.riskId}
            onChange={e => setAddForm(f => ({ ...f, riskId: e.target.value }))}
            error={addErrors.riskId}
            options={[
              { value: "", label: "— Select a risk —" },
              ...risks.map(r => ({ value: r.id, label: r.name })),
            ]}
          />

          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <label style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>Description</label>
            <textarea
              value={addForm.description}
              onChange={e => setAddForm(f => ({ ...f, description: e.target.value }))}
              rows={3}
              placeholder="Describe the remediation steps…"
              style={{
                padding: "9px 12px", fontSize: "0.9rem",
                color: "var(--color-text)",
                backgroundColor: "var(--color-surface-inset)",
                border: "1px solid var(--color-border)",
                borderRadius: "0.75rem", outline: "none",
                resize: "vertical", fontFamily: "inherit",
              }}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Select
              label="Effort (1–5)"
              value={String(addForm.effort)}
              onChange={e => setAddForm(f => ({ ...f, effort: Number(e.target.value) }))}
              options={[1, 2, 3, 4, 5].map(n => ({ value: String(n), label: String(n) }))}
            />
            <Select
              label="Controls Gain (1–5)"
              value={String(addForm.controlsGain)}
              onChange={e => setAddForm(f => ({ ...f, controlsGain: Number(e.target.value) }))}
              options={[1, 2, 3, 4, 5].map(n => ({ value: String(n), label: String(n) }))}
            />
          </div>

          <Input
            label="Due Date"
            type="date"
            value={addForm.dueDate}
            onChange={e => setAddForm(f => ({ ...f, dueDate: e.target.value }))}
          />

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
            <Button variant="secondary" type="button" onClick={() => { setShowAdd(false); setAddErrors({}); }}>
              Cancel
            </Button>
            <Button type="submit" loading={addLoading}>
              Submit for approval
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}