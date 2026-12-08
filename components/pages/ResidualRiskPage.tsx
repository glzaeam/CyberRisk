"use client";
import React, { useEffect, useState } from "react";
import { getRisks, getRiskAppetite, acceptRisk, revokeRisk, setRiskAppetite } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { RoleGate, Button, Modal, Input } from "@/components/ui";
import type { Risk, RiskAppetite } from "@/lib/types";

const severityStyle: Record<string, { bg: string; color: string }> = {
  critical: { bg: "rgba(239,68,68,0.15)", color: "#ef4444" },
  high: { bg: "rgba(249,115,22,0.15)", color: "#f97316" },
  medium: { bg: "rgba(245,158,11,0.15)", color: "#f59e0b" },
  low: { bg: "rgba(34,197,94,0.15)", color: "#22c55e" },
};

function capitalize(s: string) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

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

/* Risk reference shown as "R-004". Uses a code field if your Risk type has one, else the id. */
const riskRef = (r: Risk) => String((r as any).code ?? (r as any).ref ?? r.id);

/* ---------- shared pieces ---------- */
function Panel({ title, children, bodyGap = 14, fullWidth = false }: { title: string; children: React.ReactNode; bodyGap?: number; fullWidth?: boolean }) {
  return (
    <section className="neu-raised" style={{ borderRadius: 24, overflow: "hidden", alignSelf: fullWidth ? "stretch" : "start", padding: 0 }}>
      <header style={{
        padding: "18px 26px", fontSize: "1.1rem", fontWeight: 600,
        color: "var(--color-text, #18181b)",
        backgroundColor: "var(--color-surface-inset, #f7f7f8)",
        borderBottom: "1px solid var(--color-border, #eeeeef)",
      }}>
        {title}
      </header>
      <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: bodyGap }}>
        {children}
      </div>
    </section>
  );
}

const itemStyle: React.CSSProperties = {
  display: "flex", alignItems: "stretch", justifyContent: "space-between", gap: 16,
  padding: "16px 20px", borderRadius: 16,
  border: "1px solid var(--color-border, #e4e4e7)",
  backgroundColor: "transparent",
};
const titleStyle: React.CSSProperties = {
  fontSize: "1rem", fontWeight: 500, color: "var(--color-text, #18181b)", lineHeight: 1.35,
};
const metaStyle: React.CSSProperties = {
  fontSize: "0.82rem", color: "var(--color-text-muted, #71717a)", lineHeight: 1.45,
};
const noteStyle: React.CSSProperties = {
  fontSize: "0.88rem", color: "var(--color-text, #27272a)", lineHeight: 1.45, marginTop: 10,
};
const rightCol: React.CSSProperties = {
  flexShrink: 0, display: "flex", flexDirection: "column",
  alignItems: "flex-end", justifyContent: "space-between", gap: 12,
};
const smallBtn: React.CSSProperties = { fontSize: "0.82rem", padding: "6px 16px", whiteSpace: "nowrap" };

function EmptyState({ heading, desc }: { heading: string; desc?: string }) {
  return (
    <div style={{ padding: "32px 12px", textAlign: "center" }}>
      <div style={{ fontWeight: 600, color: "var(--color-text, #18181b)" }}>{heading}</div>
      {desc && <div style={{ fontSize: "0.85rem", color: "var(--color-text-muted, #71717a)", marginTop: 4 }}>{desc}</div>}
    </div>
  );
}

export default function ResidualRiskPage() {
  const [risks, setRisks] = useState<Risk[]>([]);
  const [appetite, setAppetite] = useState<RiskAppetite | null>(null);
  const [loading, setLoading] = useState(true);
  const [acceptModalRisk, setAcceptModalRisk] = useState<Risk | null>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [acceptLoading, setAcceptLoading] = useState(false);
  const [appetiteScore, setAppetiteScore] = useState(12);
  const [appetiteSaving, setAppetiteSaving] = useState(false);

  const load = () => {
    Promise.all([getRisks(), getRiskAppetite()]).then(([r, a]) => {
      setRisks(r);
      setAppetite(a);
      setAppetiteScore(a.maxAcceptableScore);
      setLoading(false);
    });
  };

  useEffect(() => { load(); }, []);

  const handleAccept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) { setReasonError("Reason is required."); return; }
    if (!acceptModalRisk) return;
    setReasonError(null);
    setAcceptLoading(true);
    try {
      const session = getSession();
      await acceptRisk(acceptModalRisk.id, reason.trim(), session?.username ?? "admin");
      setAcceptModalRisk(null);
      setReason("");
      load();
    } catch {
      alert("Failed to accept risk.");
    } finally {
      setAcceptLoading(false);
    }
  };

  const handleRevoke = async (r: Risk) => {
    try {
      await revokeRisk(r.id);
      load();
    } catch {
      alert("Failed to revoke risk.");
    }
  };

  const handleAppetiteChange = async (score: number) => {
    setAppetiteScore(score);
    setAppetiteSaving(true);
    try {
      const updatedAppetite = await setRiskAppetite(score, appetite?.maxAcceptableSeverity ?? "high");
      setAppetite(updatedAppetite);
    } catch {
      // silent
    } finally {
      setAppetiteSaving(false);
    }
  };

  const awaiting = risks
    .filter(r => !r.accepted)
    .sort((a, b) => (b.residualScore ?? 0) - (a.residualScore ?? 0));
  const accepted = risks.filter(r => r.accepted);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Risk appetite — admin only */}
      <RoleGate allow={["admin"]}>
        {appetite && (
          <Panel title="Risk appetite" bodyGap={14} fullWidth>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24 }}>
              <span style={{ fontSize: "1.12rem", color: "var(--color-text, #27272a)", flex: 1 }}>
                Accept residual risk at or below: <strong>{appetiteScore}</strong>
              </span>
              <input
                type="range"
                min={1}
                max={25}
                value={appetiteScore}
                onChange={e => handleAppetiteChange(Number(e.target.value))}
                aria-label="Maximum acceptable residual risk score"
                style={{ width: "55%", height: 12, cursor: "pointer", accentColor: "#3f3f46" }}
              />
              {appetiteSaving && (
                <span style={{ fontSize: "0.75rem", color: "var(--color-text-muted, #71717a)" }}>Saving…</span>
              )}
            </div>
          </Panel>
        )}
      </RoleGate>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 28 }}>
        {/* Awaiting decision */}
        <Panel title="Awaiting decision">
          {loading ? (
            <EmptyState heading="Loading…" />
          ) : awaiting.length === 0 ? (
            <EmptyState heading="Nothing awaiting a decision" desc="All risks have been accepted." />
          ) : (
            awaiting.map(r => {
              const withinAppetite = r.residualScore <= appetiteScore;
              return (
                <div key={r.id} style={itemStyle}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={titleStyle}>{r.name}</div>
                    <div style={metaStyle}>{riskRef(r)} · {r.asset}</div>
                    <div style={noteStyle}>
                      {withinAppetite
                        ? "Within appetite. It can be accepted."
                        : "Above appetite. Add mitigations first."}
                    </div>
                  </div>

                  <div style={rightCol}>
                    <SeverityPill severity={r.residualSeverity} score={r.residualScore} />
                    <RoleGate
                      allow={["admin"]}
                      fallback={<span style={{ fontSize: "0.75rem", color: "var(--color-text-muted, #71717a)" }}>Admin only</span>}
                    >
                      <Button
                        variant="secondary"
                        disabled={!withinAppetite}
                        onClick={() => { setAcceptModalRisk(r); setReason(""); setReasonError(null); }}
                        style={smallBtn}
                      >
                        Accept risk
                      </Button>
                    </RoleGate>
                  </div>
                </div>
              );
            })
          )}
        </Panel>

        {/* Accepted by management */}
        <Panel title="Accepted by management">
          {loading ? (
            <EmptyState heading="Loading…" />
          ) : accepted.length === 0 ? (
            <EmptyState heading="No accepted risks" desc="Risks you accept will appear here." />
          ) : (
            accepted.map(r => (
              <div key={r.id} style={itemStyle}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={titleStyle}>{r.name}</div>
                  <div style={noteStyle}>
                    Accepted {r.acceptedAt ? String(r.acceptedAt).slice(0, 10) : ""}
                    {r.acceptanceReason ? `: ${r.acceptanceReason}` : ""}
                  </div>
                  {r.acceptedBy && <div style={{ ...metaStyle, marginTop: 4 }}>By: {r.acceptedBy}</div>}
                </div>

                <div style={rightCol}>
                  <SeverityPill severity={r.residualSeverity} score={r.residualScore} />
                  <RoleGate
                    allow={["admin"]}
                    fallback={<span style={{ fontSize: "0.75rem", color: "var(--color-text-muted, #71717a)" }}>Accepted</span>}
                  >
                    <Button
                      variant="ghost"
                      onClick={() => handleRevoke(r)}
                      style={{ ...smallBtn, border: "1px solid var(--color-border, #e4e4e7)" }}
                    >
                      Revoke
                    </Button>
                  </RoleGate>
                </div>
              </div>
            ))
          )}
        </Panel>
      </div>

      {/* Accept Risk Modal */}
      <Modal
        open={!!acceptModalRisk}
        onClose={() => { setAcceptModalRisk(null); setReason(""); setReasonError(null); }}
        title={`Accept Risk — ${acceptModalRisk?.name ?? ""}`}
        maxWidth={480}
      >
        <form onSubmit={handleAccept} noValidate style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--color-text-muted)" }}>
            Formally accepting this risk closes it without remediation. Provide a business justification.
          </p>
          <Input
            label="Reason for Acceptance"
            value={reason}
            onChange={e => setReason(e.target.value)}
            error={reasonError}
            placeholder="e.g. Risk level within appetite; compensating controls in place."
          />
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <Button variant="secondary" type="button" onClick={() => { setAcceptModalRisk(null); setReason(""); }}>
              Cancel
            </Button>
            <Button type="submit" loading={acceptLoading}>
              Accept Risk
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}