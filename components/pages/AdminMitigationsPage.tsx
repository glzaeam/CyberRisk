"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { getMitigations, getRisks, reviewMitigations } from "@/lib/api";
import { Button, Modal } from "@/components/ui";
import type { Risk } from "@/lib/types";
import type { ApprovalMitigation } from "@/lib/approval-types";
import { Banner, Empty, Panel, Pill, SmallButton, StatTile, Table, cell, checkbox, fmt, rowStyle, statGrid, textarea } from "./approval-ui";

/** ADMIN mitigations page: approve or reject planned fixes. Approved fixes move to In Progress. Read-only otherwise. */
export default function AdminMitigationsPage() {
  const [mits, setMits] = useState<ApprovalMitigation[]>([]);
  const [risks, setRisks] = useState<Risk[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [rejecting, setRejecting] = useState<string[] | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [m, r] = await Promise.all([getMitigations(), getRisks()]);
      setMits(m); setRisks(r); setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load mitigations.");
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const risk = useMemo(() => new Map(risks.map(r => [r.id, r])), [risks]);
  const riskName = (id: string) => risk.get(id)?.name ?? id;
  const system = (id: string) => risk.get(id)?.asset ?? "–";

  const pending = mits.filter(m => m.approval === "pending");
  const active = mits.filter(m => m.approval === "approved" && m.status === "in_progress");
  const done = mits.filter(m => m.approval === "approved" && m.status === "done");
  const rejected = mits.filter(m => m.approval === "rejected");
  const allPicked = pending.length > 0 && picked.length === pending.length;
  const toggle = (id: string) => setPicked(p => (p.includes(id) ? p.filter(x => x !== id) : [...p, id]));
  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const approve = async (ids: string[]) => {
    setBusy(true); setError(""); setOk("");
    try {
      const r = await reviewMitigations(ids, "approve");
      setOk(`${r.updated.length} mitigation(s) approved and moved to In Progress.`);
      setPicked([]); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Approval failed."); }
    finally { setBusy(false); }
  };

  const reject = async () => {
    if (!rejecting) return;
    if (note.trim().length < 3) { setError("Please give a reason (at least 3 characters)."); return; }
    setBusy(true); setError(""); setOk("");
    try {
      const r = await reviewMitigations(rejecting, "reject", note.trim());
      setOk(`${r.updated.length} mitigation(s) rejected and returned to the Analyst as Planned.`);
      setRejecting(null); setNote(""); setPicked([]); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Rejection failed."); }
    finally { setBusy(false); }
  };

  const gain = (m: ApprovalMitigation) => `+${m.controlsGain}`;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <Banner kind="info">
        Analysts propose fixes (<b>Planned</b>). Approve a fix to move it to <b>In Progress</b>; the Analyst then carries it out and marks it Done.
      </Banner>
      {error && <Banner kind="error">{error}</Banner>}
      {ok && <Banner kind="ok">{ok}</Banner>}

      <div style={statGrid}>
        <StatTile label="Awaiting approval" value={pending.length} onClick={() => scrollToSection("pending-mitigations")} />
        <StatTile label="In progress" value={active.length} onClick={() => scrollToSection("active-mitigations")} />
        <StatTile label="Done" value={done.length} onClick={() => scrollToSection("done-mitigations")} />
        <StatTile label="Rejected" value={rejected.length} onClick={() => scrollToSection("rejected-mitigations")} />
      </div>

      <Panel id="pending-mitigations" title="Planned: awaiting your approval" count={pending.length}>
        {pending.length > 0 && (
          <div style={{ display: "flex", gap: 10, padding: "14px 24px", borderBottom: "1px solid var(--color-border)", flexWrap: "wrap" }}>
            <SmallButton tone="ok" disabled={busy || picked.length === 0} onClick={() => approve(picked)}>Approve selected ({picked.length})</SmallButton>
            <SmallButton tone="bad" disabled={busy || picked.length === 0} onClick={() => { setNote(""); setRejecting(picked); }}>Reject selected</SmallButton>
          </div>
        )}
        {loading ? <Empty heading="Loading…" /> : pending.length === 0 ? (
          <Empty heading="Nothing waiting" desc="Fixes the Analysts submit for approval appear here." />
        ) : (
          <Table heads={["", "Fix", "For risk", "System", "Residual", "Controls gain", "Due", "Submitted by", "Submitted", "Decision"]}>
            {pending.map(m => (
              <tr key={m.id} style={rowStyle}>
                <td style={cell}><input type="checkbox" style={checkbox} checked={picked.includes(m.id)} onChange={() => toggle(m.id)} aria-label={`Select ${m.title}`} /></td>
                <td style={cell}>{m.title}</td>
                <td style={cell}>{riskName(m.riskId)}</td>
                <td style={cell}>{system(m.riskId)}</td>
                <td style={cell}>{risk.get(m.riskId) ? <Pill value={risk.get(m.riskId)!.residualSeverity} label={`${risk.get(m.riskId)!.residualScore}`} /> : "–"}</td>
                <td style={cell}>{gain(m)}</td>
                <td style={cell}>{String(m.dueDate).slice(0, 10) || "–"}</td>
                <td style={cell}>{m.submittedBy ?? "–"}</td>
                <td style={cell}>{fmt(m.submittedAt)}</td>
                <td style={cell}>
                  <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                    <SmallButton tone="ok" disabled={busy} onClick={() => approve([m.id])}>Approve</SmallButton>
                    <SmallButton tone="bad" disabled={busy} onClick={() => { setNote(""); setRejecting([m.id]); }}>Reject</SmallButton>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        )}
        {pending.length > 0 && (
          <label style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 24px", borderTop: "1px solid var(--color-border)", fontSize: "0.85rem", color: "var(--color-text-muted)" }}>
            <input type="checkbox" style={checkbox} checked={allPicked} onChange={() => setPicked(allPicked ? [] : pending.map(m => m.id))} />
            Select all
          </label>
        )}
      </Panel>

      <Panel id="active-mitigations" title="In progress" count={active.length}>
        {active.length === 0 ? <Empty heading="Nothing in progress" /> : (
          <Table heads={["Fix", "For risk", "System", "Due", "Approved by", "Approved"]}>
            {active.map(m => (
              <tr key={m.id} style={rowStyle}>
                <td style={cell}>{m.title}</td><td style={cell}>{riskName(m.riskId)}</td><td style={cell}>{system(m.riskId)}</td>
                <td style={cell}>{String(m.dueDate).slice(0, 10) || "–"}</td><td style={cell}>{m.reviewedBy ?? "–"}</td><td style={cell}>{fmt(m.reviewedAt)}</td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>

      <Panel id="done-mitigations" title="Done" count={done.length}>
        {done.length === 0 ? <Empty heading="Nothing completed yet" /> : (
          <Table heads={["Fix", "For risk", "System", "Controls gain", "Approved by"]}>
            {done.map(m => (
              <tr key={m.id} style={rowStyle}>
                <td style={cell}>{m.title}</td><td style={cell}>{riskName(m.riskId)}</td><td style={cell}>{system(m.riskId)}</td>
                <td style={cell}>{gain(m)}</td><td style={cell}>{m.reviewedBy ?? "–"}</td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>

      <Panel id="rejected-mitigations" title="Rejected (back with the Analyst)" count={rejected.length}>
        {rejected.length === 0 ? <Empty heading="No rejected fixes" /> : (
          <Table heads={["Fix", "For risk", "Rejected by", "Reason"]}>
            {rejected.map(m => (
              <tr key={m.id} style={rowStyle}>
                <td style={cell}>{m.title}</td><td style={cell}>{riskName(m.riskId)}</td><td style={cell}>{m.reviewedBy ?? "–"}</td>
                <td style={{ ...cell, fontSize: "0.82rem", color: "var(--color-text-muted)" }}>{m.reviewNote || "–"}</td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>

      <Modal open={rejecting !== null} onClose={() => setRejecting(null)} title="Reject mitigation(s)" maxWidth={480}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <label style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>Reason (the Analyst will see this)</label>
          <textarea rows={4} value={note} onChange={e => setNote(e.target.value)} style={textarea} placeholder="e.g. Too costly for this quarter, pick a cheaper control." />
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <Button variant="secondary" type="button" onClick={() => setRejecting(null)}>Cancel</Button>
            <Button type="button" loading={busy} onClick={reject}>Reject</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
