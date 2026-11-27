"use client";
import React, { useState } from "react";
import { runScan, addFindingsToRegister } from "@/lib/api";
import { Button, Input, Select } from "@/components/ui";
import type { Finding } from "@/lib/types";

const severityStyle: Record<string, { bg: string; color: string }> = {
  critical: { bg: "#3f3f46", color: "#ffffff" },
  high: { bg: "#a1a1aa", color: "#27272a" },
  medium: { bg: "#d4d4d8", color: "#27272a" },
  low: { bg: "#f1f1f3", color: "#52525b" },
};

function capitalize(s: string) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

function SeverityPill({ severity }: { severity: string }) {
  const s = severityStyle[severity] ?? severityStyle.low;
  return (
    <span style={{
      display: "inline-block", padding: "4px 12px", borderRadius: 999,
      backgroundColor: s.bg, color: s.color, fontSize: "0.8rem", fontWeight: 500, whiteSpace: "nowrap",
    }}>
      {capitalize(severity)}
    </span>
  );
}

const th: React.CSSProperties = {
  padding: "14px 12px", fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.08em",
  textTransform: "uppercase", color: "var(--color-text, #18181b)", textAlign: "center",
};
const td: React.CSSProperties = {
  padding: "16px 12px", textAlign: "center", fontSize: "0.9rem",
  color: "var(--color-text, #27272a)", borderTop: "1px solid var(--color-border, #eeeeef)",
  verticalAlign: "middle",
};
const truncate: React.CSSProperties = {
  display: "block", maxWidth: 240, margin: "0 auto", overflow: "hidden",
  textOverflow: "ellipsis", whiteSpace: "nowrap",
  fontSize: "0.8rem", color: "var(--color-text-muted, #71717a)",
};

const ScanIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
    <circle cx="12" cy="12" r="3" /><path d="m16 16-1.9-1.9" />
  </svg>
);

const ghostBtn: React.CSSProperties = {
  height: 36, padding: "0 14px", borderRadius: 10, whiteSpace: "nowrap",
  border: "1px solid var(--color-border, #e4e4e7)", backgroundColor: "var(--color-surface, #fff)",
  color: "var(--color-text, #27272a)", fontSize: "0.82rem", cursor: "pointer",
};

export default function ScannerPage() {
  const [url, setUrl] = useState("");
  const [importance, setImportance] = useState(3);
  const [permitted, setPermitted] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [added, setAdded] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [permError, setPermError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [hoverId, setHoverId] = useState<string | null>(null);

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!permitted) {
      setPermError("You must confirm you have permission to test this system.");
      return;
    }
    setPermError(null);
    setError(null);
    setAdded(null);
    setScanning(true);
    setFindings([]);
    setSelected(new Set());
    try {
      const results = await runScan(url.trim(), importance);
      setFindings(results);
    } catch {
      setError("Scan failed. Please try again.");
    } finally {
      setScanning(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => setSelected(new Set(findings.map(f => f.id)));
  const clearAll = () => setSelected(new Set());

  const handleAddToRegister = async () => {
    const toAdd = findings.filter(f => selected.has(f.id));
    if (toAdd.length === 0) return;
    setAdding(true);
    try {
      await addFindingsToRegister(toAdd);
      setAdded(toAdd.length);
      setSelected(new Set());
    } catch {
      setError("Failed to add findings to register.");
    } finally {
      setAdding(false);
    }
  };

  const scanDisabled = !url.trim() || scanning;
  const addDisabled = selected.size === 0 || adding;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <p style={{ margin: 0, color: "var(--color-text-muted, #71717a)", fontSize: "0.9rem" }}>
        Enter a system URL to scan for security vulnerabilities. Only scan systems you own or have explicit permission to test.
      </p>

      {/* Scan form card */}
      <div className="neu-raised" style={{ padding: 20 }}>
        <form onSubmit={handleScan} noValidate style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "flex-start" }}>
            <div style={{ flex: "1 1 320px", minWidth: 0 }}>
              <Input
                label="Link of your system"
                type="url"
                placeholder="https://myschool-portal.edu.ph"
                value={url}
                onChange={e => setUrl(e.target.value)}
                required
              />
            </div>
            <div style={{ flex: "0 1 350px", minWidth: 240 }}>
              <Select
                label="How important is this system?"
                value={String(importance)}
                onChange={e => setImportance(Number(e.target.value))}
                options={[
                  { value: "1", label: "1 – Not important" },
                  { value: "2", label: "2 – Slightly important" },
                  { value: "3", label: "3 – Important" },
                  { value: "4", label: "4 – Very important" },
                  { value: "5", label: "5 – Critical" },
                ]}
              />
            </div>
          </div>

          {/* Permission left, scan button right — one row to keep the card short */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
            <div>
              <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", fontSize: "0.9rem", color: "var(--color-text, #27272a)" }}>
                <input
                  type="checkbox"
                  checked={permitted}
                  onChange={e => { setPermitted(e.target.checked); if (e.target.checked) setPermError(null); }}
                  style={{ flexShrink: 0, cursor: "pointer", width: 16, height: 16 }}
                />
                I own this system or have permission to test it.
              </label>
              {permError && (
                <span style={{ fontSize: "0.75rem", color: "var(--color-risk-critical, #ef4444)", display: "block", marginTop: 4 }}>
                  {permError}
                </span>
              )}
            </div>

            <div style={{ flexShrink: 0 }}>
              <Button type="submit" loading={scanning} disabled={!url.trim() || scanning}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <ScanIcon /> Scan system
                </span>
              </Button>
            </div>
          </div>

          {error && (
            <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--color-risk-critical, #ef4444)" }} role="alert">
              {error}
            </p>
          )}
        </form>
      </div>

      {/* Results card */}
      {findings.length > 0 && (
        <div style={{
          backgroundColor: "var(--color-surface, #fff)", borderRadius: 24, padding: 24,
          boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
          display: "flex", flexDirection: "column", gap: 16,
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 600, color: "var(--color-text, #18181b)" }}>
              {findings.length} finding{findings.length !== 1 ? "s" : ""} detected
            </h2>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" onClick={selectAll} style={ghostBtn}>Select all</button>
              <button type="button" onClick={clearAll} style={ghostBtn}>Clear</button>
            </div>
          </div>

          <div style={{ borderRadius: 14, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 820 }}>
                <thead>
                  <tr style={{ backgroundColor: "var(--color-surface-inset, #f7f7f8)" }}>
                    <th style={{ ...th, width: 70 }}>Priority</th>
                    <th style={th}>Finding</th>
                    <th style={th}>Severity</th>
                    <th style={th}>Evidence</th>
                    <th style={th}>Suggested fix</th>
                    <th style={{ ...th, width: 56 }} />
                  </tr>
                </thead>
                <tbody>
                  {findings.map(f => {
                    const hovered = hoverId === f.id;
                    return (
                      <tr
                        key={f.id}
                        onMouseEnter={() => setHoverId(f.id)}
                        onMouseLeave={() => setHoverId(null)}
                        style={{
                          backgroundColor: hovered || selected.has(f.id)
                            ? "var(--color-surface-inset, #f5f5f6)" : "transparent",
                          transition: "background-color 120ms ease",
                        }}
                      >
                        <td style={{ ...td, fontWeight: 700 }}>{f.priority}</td>
                        <td style={td}>
                          <div style={{ fontSize: "0.95rem", fontWeight: 500 }}>{f.riskName}</div>
                          <div style={{ fontSize: "0.8rem", color: "var(--color-text-muted, #71717a)", marginTop: 3 }}>{f.attackType}</div>
                        </td>
                        <td style={td}><SeverityPill severity={f.severity as string} /></td>
                        <td style={td}><span style={truncate} title={f.evidence}>{f.evidence}</span></td>
                        <td style={td}><span style={truncate} title={f.suggestedFix}>{f.suggestedFix}</span></td>
                        <td style={td}>
                          <input
                            type="checkbox"
                            checked={selected.has(f.id)}
                            onChange={() => toggleSelect(f.id)}
                            aria-label={`Select ${f.riskName}`}
                            style={{ cursor: "pointer", width: 16, height: 16, accentColor: "#3f3f46" }}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Footer band: selection status left, add button right */}
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              flexWrap: "wrap", gap: 12, padding: "12px 20px",
              backgroundColor: "var(--color-surface-inset, #f7f7f8)",
              borderTop: "1px solid var(--color-border, #eeeeef)",
            }}>
              <span style={{ fontSize: "0.88rem", color: "var(--color-text-muted, #71717a)" }}>
                {added !== null && selected.size === 0 ? (
                  <span style={{ color: "var(--color-risk-low, #16a34a)" }}>
                    ✓ Added {added} risk{added !== 1 ? "s" : ""} to the register
                  </span>
                ) : (
                  <>
                    <strong style={{ color: "var(--color-text, #18181b)" }}>{selected.size}</strong> of {findings.length} selected
                  </>
                )}
              </span>
              <div style={{ flexShrink: 0 }}>
                <Button onClick={handleAddToRegister} loading={adding} disabled={addDisabled}>
                  Add to register
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}