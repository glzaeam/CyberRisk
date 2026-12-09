"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, Filter } from "lucide-react";
import { getScans, getScanFindings, reviewFindings } from "@/lib/api";
import { Button, Modal } from "@/components/ui";
import type { ScanFinding, ScanRecord } from "@/lib/approval-types";
import { Banner, Empty, Panel, Pill, SmallButton, StatTile, Table, cell, checkbox, fmt, rowStyle, statGrid, textarea } from "./approval-ui";

/** ADMIN scanner page: validation only. No scan form, only tables. */
export default function ScanReviewPage() {
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [findings, setFindings] = useState<ScanFinding[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [rejecting, setRejecting] = useState<string[] | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<"all" | "approved" | "rejected" | "new">("all");

  const load = useCallback(async () => {
    try {
      const [s, f] = await Promise.all([getScans(), getScanFindings()]);
      setScans(s); setFindings(f); setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load scans.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const pending = useMemo(() => findings.filter(f => f.status === "pending").sort((a, b) => a.priority - b.priority), [findings]);
  const history = useMemo(
    () => findings.filter(f => f.status !== "pending" && (filter === "all" || f.status === filter)),
    [findings, filter]
  );
  const count = (s: string) => findings.filter(f => f.status === s).length;
  const allPicked = pending.length > 0 && picked.length === pending.length;
  const toggle = (id: string) => setPicked(p => (p.includes(id) ? p.filter(x => x !== id) : [...p, id]));

  const approve = async (ids: string[]) => {
    setBusy(true); setError(""); setOk("");
    try {
      const r = await reviewFindings(ids, "approve");
      setOk(`${r.updated.length} finding(s) approved. ${r.risks.length} risk(s) added to the register with suggested fixes.`);
      setPicked([]); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Approval failed."); }
    finally { setBusy(false); }
  };

  const reject = async () => {
    if (!rejecting) return;
    if (note.trim().length < 3) { setError("Please give a reason (at least 3 characters)."); return; }
    setBusy(true); setError(""); setOk("");
    try {
      const r = await reviewFindings(rejecting, "reject", note.trim());
      setOk(`${r.updated.length} finding(s) rejected and sent back to the Analyst.`);
      setRejecting(null); setNote(""); setPicked([]); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Rejection failed."); }
    finally { setBusy(false); }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <Banner kind="info">
        Analysts run the scans. Review each finding here: <b>Approve</b> adds it to the Risk Register with suggested fixes, <b>Reject</b> sends it back with a reason.
      </Banner>
      {error && <Banner kind="error">{error}</Banner>}
      {ok && <Banner kind="ok">{ok}</Banner>}

      <div style={statGrid}>
        <StatTile label="Awaiting approval" value={pending.length} />
        <StatTile label="Approved" value={count("approved")} />
        <StatTile label="Rejected" value={count("rejected")} />
        <StatTile label="Scans run" value={scans.length} />
      </div>

      <Panel title="Awaiting your approval" count={pending.length}>
        {pending.length > 0 && (
          <div style={{ display: "flex", gap: 10, padding: "14px 24px", borderBottom: "1px solid var(--color-border)", flexWrap: "wrap" }}>
            <SmallButton tone="ok" disabled={busy || picked.length === 0} onClick={() => approve(picked)}>Approve selected ({picked.length})</SmallButton>
            <SmallButton tone="bad" disabled={busy || picked.length === 0} onClick={() => { setNote(""); setRejecting(picked); }}>Reject selected</SmallButton>
          </div>
        )}
        {loading ? <Empty heading="Loading…" /> : pending.length === 0 ? (
          <Empty heading="Nothing waiting" desc="When an Analyst submits scan findings, they appear here." />
        ) : (
          <Table heads={["", "Finding", "System", "Severity", "Type", "Evidence", "Submitted by", "Submitted", "Decision"]}>
            {pending.map(f => (
              <tr key={f.id} style={rowStyle}>
                <td style={cell}>
                  <input type="checkbox" style={checkbox} checked={picked.includes(f.id)} onChange={() => toggle(f.id)} aria-label={`Select ${f.riskName}`} />
                </td>
                <td style={cell}>{f.riskName}{f.alreadyInRegister && <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)" }}>already in register</div>}</td>
                <td style={cell}>{f.host}</td>
                <td style={cell}><Pill value={f.severity} /></td>
                <td style={cell}>{f.attackType}</td>
                <td style={{ ...cell, maxWidth: 260, fontSize: "0.82rem", color: "var(--color-text-muted)" }}>{f.evidence}</td>
                <td style={cell}>{f.submittedBy ?? f.scannedBy}</td>
                <td style={cell}>{fmt(f.submittedAt)}</td>
                <td style={cell}>
                  <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                    <SmallButton tone="ok" disabled={busy} onClick={() => approve([f.id])}>Approve</SmallButton>
                    <SmallButton tone="bad" disabled={busy} onClick={() => { setNote(""); setRejecting([f.id]); }}>Reject</SmallButton>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        )}
        {pending.length > 0 && (
          <label style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 24px", borderTop: "1px solid var(--color-border)", fontSize: "0.85rem", color: "var(--color-text-muted)" }}>
            <input type="checkbox" style={checkbox} checked={allPicked} onChange={() => setPicked(allPicked ? [] : pending.map(f => f.id))} />
            Select all
          </label>
        )}
      </Panel>

      <Panel title="Scan history" count={scans.length}>
        {scans.length === 0 ? <Empty heading="No scans yet" /> : (
          <Table heads={["Scan", "System", "Importance", "Run by", "Date", "Findings", "Awaiting", "Approved", "Rejected"]}>
            {scans.map(s => (
              <tr key={s.id} style={rowStyle}>
                <td style={cell}>{s.id}</td>
                <td style={cell}>{s.host}</td>
                <td style={cell}>{s.importance}/5</td>
                <td style={cell}>{s.scannedBy}</td>
                <td style={cell}>{fmt(s.scannedAt)}</td>
                <td style={cell}>{s.counts.total}</td>
                <td style={cell}>{s.counts.pending}</td>
                <td style={cell}>{s.counts.approved}</td>
                <td style={cell}>{s.counts.rejected}</td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>

      <Panel title="Reviewed and unsubmitted findings" count={history.length}>
        <div style={{ padding: "10px 24px", borderBottom: "1px solid var(--color-border)", display: "flex", justifyContent: "flex-end" }}>
          <label style={{ position: "relative", display: "inline-flex", alignItems: "center" }}>
            <Filter size={16} aria-hidden="true" style={{ position: "absolute", left: 12, color: "var(--color-text-muted)", pointerEvents: "none" }} />
            <select
              aria-label="Filter findings by status"
              value={filter}
              onChange={e => setFilter(e.target.value as typeof filter)}
              style={{
                appearance: "none", padding: "8px 34px 8px 36px", borderRadius: 10,
                border: "1px solid var(--color-border)", color: "var(--color-text)",
                backgroundColor: "var(--color-surface-raised)", fontSize: "0.85rem",
                cursor: "pointer",
              }}
            >
              <option value="all">All</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="new">Not submitted</option>
            </select>
            <ChevronDown size={15} aria-hidden="true" style={{ position: "absolute", right: 11, color: "var(--color-text-muted)", pointerEvents: "none" }} />
          </label>
        </div>
        {history.length === 0 ? <Empty heading="No findings in this view" /> : (
          <Table heads={["Finding", "System", "Severity", "Status", "Reviewed by", "Reviewed", "Reason", "Risk"]}>
            {history.map(f => (
              <tr key={f.id} style={rowStyle}>
                <td style={cell}>{f.riskName}</td>
                <td style={cell}>{f.host}</td>
                <td style={cell}><Pill value={f.severity} /></td>
                <td style={cell}><Pill value={f.status} /></td>
                <td style={cell}>{f.reviewedBy ?? "–"}</td>
                <td style={cell}>{fmt(f.reviewedAt)}</td>
                <td style={{ ...cell, maxWidth: 220, fontSize: "0.82rem", color: "var(--color-text-muted)" }}>{f.reviewNote || "–"}</td>
                <td style={cell}>{f.riskId ?? "–"}</td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>

      <Modal open={rejecting !== null} onClose={() => setRejecting(null)} title="Reject finding(s)" maxWidth={480}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <label style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>Reason (the Analyst will see this)</label>
          <textarea rows={4} value={note} onChange={e => setNote(e.target.value)} style={textarea} placeholder="e.g. False positive, header is set by the CDN." />
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <Button variant="secondary" type="button" onClick={() => setRejecting(null)}>Cancel</Button>
            <Button type="button" loading={busy} onClick={reject}>Reject</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
