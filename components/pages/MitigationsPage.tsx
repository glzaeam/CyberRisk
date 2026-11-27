"use client";
import React, { useEffect, useState, useMemo } from "react";
import { getMitigations, getRisks, updateMitigation, addMitigationToPlan } from "@/lib/api";
import { Button, Modal, Input, Select } from "@/components/ui";
import type { Mitigation, Risk } from "@/lib/types";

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
  const [mitigations, setMitigations] = useState<Mitigation[]>([]);
  const [risks, setRisks] = useState<Risk[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);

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

  const recommended = useMemo(
    () => [...mitigations].filter(m => m.status === "planned").sort((a, b) => b.controlsGain - a.controlsGain),
    [mitigations]
  );

  const plan = useMemo(
    () => mitigations.filter(m => m.status === "in_progress" || m.status === "done"),
    [mitigations]
  );

  const handleStatusChange = async (id: string, status: Mitigation["status"]) => {
    try {
      const updated = await updateMitigation(id, { status });
      setMitigations(prev => prev.map(m => m.id === id ? updated : m));
    } catch {
      alert("Failed to update mitigation status.");
    }
  };

  const handlePromote = async (m: Mitigation) => {
    await handleStatusChange(m.id, "in_progress");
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
      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", flexWrap: "wrap", gap: 12 }}>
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
        <Panel title="Recommended (highest priority first)">
          {loading ? (
            <EmptyState heading="Loading…" desc="" />
          ) : recommended.length === 0 ? (
            <EmptyState heading="No planned mitigations" desc="All mitigations are in progress or done." />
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
                </div>

                <button
                  type="button"
                  aria-label={`Add "${m.title}" to plan`}
                  title="Add to plan"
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
        <Panel title="Mitigation plan">
          {loading ? (
            <EmptyState heading="Loading…" desc="" />
          ) : plan.length === 0 ? (
            <EmptyState heading="No active mitigations" desc="Promote planned mitigations to start tracking them." />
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
                  <option value="planned">Planned</option>
                  <option value="in_progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
              </div>
            ))
          )}
        </Panel>
      </div>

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
              Add Mitigation
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}