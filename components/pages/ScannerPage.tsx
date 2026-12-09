"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { getScans, getScanFindings, runScan, submitFindings } from "@/lib/api";
import { Button, Input, Select } from "@/components/ui";
import type { ScanFinding, ScanRecord, ScanRun } from "@/lib/approval-types";
import { Banner, Empty, Panel, Pill, SmallButton, Table, cell, checkbox, fmt, rowStyle } from "./approval-ui";

/** ANALYST scanner page: run a scan, then send findings to the Admin for approval. */
export default function ScannerPage() {
  const [url, setUrl] = useState("");
  const [importance, setImportance] = useState(3);
  const [permission, setPermission] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [last, setLast] = useState<ScanRun | null>(null);
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [findings, setFindings] = useState<ScanFinding[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, f] = await Promise.all([getScans(), getScanFindings()]);
      setScans(s); setFindings(f);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load scans."); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const onScan = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setOk("");
    if (!url.trim()) { setError("Enter the website address to scan."); return; }
    if (!permission) { setError("Please confirm you own this system or have permission to test it."); return; }
    setScanning(true);
    try {
      const run = await runScan(url.trim(), importance);
      setLast(run);
      setPicked(run.findings.filter(f => f.status === "new" || f.status === "rejected").map(f => f.id));
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Scan failed."); }
    finally { setScanning(false); }
  };

  // keep the latest results table in sync with the database status
  const byId = useMemo(() => new Map(findings.map(f => [f.id, f])), [findings]);
  const latest = useMemo(() => (last ? last.findings.map(f => byId.get(f.id) ?? f) : []), [last, byId]);
  const canSubmit = (f: ScanFinding) => f.status === "new" || f.status === "rejected";
  const toggle = (id: string) => setPicked(p => (p.includes(id) ? p.filter(x => x !== id) : [...p, id]));

  const submit = async (ids: string[]) => {
    if (ids.length === 0) return;
    setBusy(true); setError(""); setOk("");
    try {
      const r = await submitFindings(ids);
      setOk(`${r.updated.length} finding(s) sent to the Admin for approval.`);
      setPicked([]); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not submit."); }
    finally { setBusy(false); }
  };

  const mine = useMemo(() => findings.filter(f => f.status !== "new" || !last || f.scanId !== last.scan.id), [findings, last]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <Panel title="Scan a website">
        <form onSubmit={onScan} noValidate style={{ padding: 24, display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
            <Input label="Website address" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://example.edu" />
            <Select
              label="How important is this system?"
              value={String(importance)}
              onChange={e => setImportance(Number(e.target.value))}
              options={[
                { value: "1", label: "1 - Not important" },
                { value: "2", label: "2 - Slightly important" },
                { value: "3", label: "3 - Moderately important" },
                { value: "4", label: "4 - Important" },
                { value: "5", label: "5 - Very important" },
              ]}
            />
          </div>
          <label style={{ display: "flex", gap: 10, alignItems: "center", fontSize: "0.9rem", color: "var(--color-text)" }}>
            <input type="checkbox" style={checkbox} checked={permission} onChange={e => setPermission(e.target.checked)} />
            I own this system or have permission to test it.
          </label>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <Button type="submit" loading={scanning}>Run scan</Button>
          </div>
          <div style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>
            The scan is passive (it only reads what the site already shows). Findings become risks only after the Admin approves them.
          </div>
        </form>
      </Panel>

      {error && <Banner kind="error">{error}</Banner>}
      {ok && <Banner kind="ok">{ok}</Banner>}

      {last && (
        <Panel title={`Results for ${last.scan.host}`} count={latest.length}>
          {latest.length === 0 ? (
            <Empty heading="No issues found" desc={`${last.scan.passed.length} checks passed.`} />
          ) : (
            <>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, padding: "14px 24px", borderBottom: "1px solid var(--color-border)", flexWrap: "wrap" }}>
                <SmallButton tone="ok" disabled={busy || picked.length === 0} onClick={() => submit(picked)}>
                  Submit for approval ({picked.length})
                </SmallButton>
              </div>
              <Table heads={["", "Priority", "Finding", "Severity", "Type", "Evidence", "Suggested fix", "Status"]}>
                {latest.map(f => (
                  <tr key={f.id} style={rowStyle}>
                    <td style={cell}>
                      <input type="checkbox" style={checkbox} disabled={!canSubmit(f)} checked={picked.includes(f.id)} onChange={() => toggle(f.id)} aria-label={`Select ${f.riskName}`} />
                    </td>
                    <td style={cell}>#{f.priority}</td>
                    <td style={cell}>{f.riskName}</td>
                    <td style={cell}><Pill value={f.severity} /></td>
                    <td style={cell}>{f.attackType}</td>
                    <td style={{ ...cell, maxWidth: 240, fontSize: "0.82rem", color: "var(--color-text-muted)" }}>{f.evidence}</td>
                    <td style={{ ...cell, maxWidth: 240, fontSize: "0.82rem" }}>{f.suggestedFix}</td>
                    <td style={cell}><Pill value={f.status} /></td>
                  </tr>
                ))}
              </Table>
              {last.scan.passed.length > 0 && (
                <div style={{ padding: "12px 24px", borderTop: "1px solid var(--color-border)", fontSize: "0.82rem", color: "var(--color-text-muted)" }}>
                  Passed: {last.scan.passed.join(" · ")}
                </div>
              )}
            </>
          )}
        </Panel>
      )}

      <Panel title="My findings" count={mine.length}>
        {mine.length === 0 ? <Empty heading="No findings yet" desc="Run a scan to get started." /> : (
          <Table heads={["Finding", "System", "Severity", "Status", "Admin note", "Risk", ""]}>
            {mine.map(f => (
              <tr key={f.id} style={rowStyle}>
                <td style={cell}>{f.riskName}</td>
                <td style={cell}>{f.host}</td>
                <td style={cell}><Pill value={f.severity} /></td>
                <td style={cell}><Pill value={f.status} /></td>
                <td style={{ ...cell, maxWidth: 220, fontSize: "0.82rem", color: "var(--color-text-muted)" }}>{f.reviewNote || "–"}</td>
                <td style={cell}>{f.riskId ?? "–"}</td>
                <td style={cell}>
                  {canSubmit(f) && <SmallButton disabled={busy} onClick={() => submit([f.id])}>{f.status === "rejected" ? "Resubmit" : "Submit"}</SmallButton>}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>

      <Panel title="Scan history" count={scans.length}>
        {scans.length === 0 ? <Empty heading="No scans yet" /> : (
          <Table heads={["Scan", "System", "Importance", "Date", "Findings", "Awaiting", "Approved", "Rejected"]}>
            {scans.map(s => (
              <tr key={s.id} style={rowStyle}>
                <td style={cell}>{s.id}</td><td style={cell}>{s.host}</td><td style={cell}>{s.importance}/5</td>
                <td style={cell}>{fmt(s.scannedAt)}</td><td style={cell}>{s.counts.total}</td>
                <td style={cell}>{s.counts.pending}</td><td style={cell}>{s.counts.approved}</td><td style={cell}>{s.counts.rejected}</td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </div>
  );
}
