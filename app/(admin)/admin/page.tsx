"use client";
import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckSquare, ShieldCheck, TrendingDown } from "lucide-react";
import { getRisks, getMitigations, getAuditLog } from "@/lib/api";
import { severityDistribution, topRisks, formatDate } from "@/lib/utils";
import { StatCard, Card, Badge } from "@/components/ui";
import { DoughnutChart } from "@/components/charts/DoughnutChart";
import { BarChart } from "@/components/charts/BarChart";
import type { Risk, AuditEntry } from "@/lib/types";
import type { ApprovalMitigation } from "@/lib/approval-types";

const SEVERITY_COLORS = ["#22C55E", "#F59E0B", "#F97316", "#EF4444"];

export default function AdminDashboard() {
  const [risks, setRisks] = useState<Risk[]>([]);
  const [mitigations, setMitigations] = useState<ApprovalMitigation[]>([]);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getRisks(), getMitigations(), getAuditLog()]).then(([r, m, a]) => {
      setRisks(r);
      setMitigations(m);
      setAuditLog(a);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="neu-raised" style={{ height: 98, opacity: 0.5, borderRadius: 16 }} />
          ))}
        </div>
      </div>
    );
  }

  const dist = severityDistribution(risks);
  const top5 = topRisks(risks, 5);
  const accepted = risks.filter(r => r.accepted);
  const openMitigations = mitigations.filter(m => m.status !== "done");
  const awaiting = mitigations.filter(m => m.approval === "pending").length;
  const criticalRisks = risks.filter(r => r.residualSeverity === "critical");
  const recentActivity = auditLog.slice(0, 10);

  // Category distribution for bar chart
  const categories = [...new Set(risks.map(r => r.category))];
  const catCounts = categories.map(c => risks.filter(r => r.category === c).length);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Stat cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
        <StatCard href="/admin/risk-register" label="Total Risks" value={risks.length} icon={<AlertTriangle size={20} />} />
        <StatCard href="/admin/mitigations" label="Awaiting Approval" value={awaiting} icon={<CheckSquare size={20} />} />
        <StatCard href="/admin/mitigations" label="Open Mitigations" value={openMitigations.length} icon={<CheckSquare size={20} />} />
        <StatCard href="/admin/residual-risk" label="Accepted Risks" value={accepted.length} icon={<ShieldCheck size={20} />} />
        <StatCard href="/admin/risk-register" label="Critical Risks" value={criticalRisks.length} icon={<TrendingDown size={20} />} />
      </div>

      {/* Charts */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
        <Card title="Risk Severity Distribution">
          <DoughnutChart
            labels={["Low", "Medium", "High", "Critical"]}
            data={[dist.low, dist.medium, dist.high, dist.critical]}
            colors={SEVERITY_COLORS}
          />
        </Card>
        <Card title="Risks by Category">
          {categories.length > 0 ? (
            <BarChart
              labels={categories}
              datasets={[{ label: "Risks", data: catCounts }]}
            />
          ) : (
            <p style={{ color: "var(--color-text-muted)", fontSize: "0.85rem", textAlign: "center" }}>No data</p>
          )}
        </Card>
      </div>

      {/* Top risks and accepted risks */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
        <Card title="Top Risks">
          {top5.length === 0 ? (
            <p style={{ color: "var(--color-text-muted)", fontSize: "0.85rem" }}>No risks registered.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {top5.map((r, idx) => (
                <div key={r.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                    <span style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", flexShrink: 0 }}>#{idx + 1}</span>
                    <span style={{ fontSize: "0.85rem", color: "var(--color-text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {r.name}
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                    <Badge variant={r.residualSeverity} />
                    <span style={{ fontSize: "0.9rem", fontWeight: 700, color: "var(--color-text)" }}>
                      {r.residualScore}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="Accepted Risks">
          {accepted.length === 0 ? (
            <p style={{ color: "var(--color-text-muted)", fontSize: "0.85rem" }}>No risks have been accepted.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {accepted.map(r => (
                <div key={r.id} style={{ borderBottom: "1px solid var(--color-border)", paddingBottom: 10 }}>
                  <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--color-text)", marginBottom: 2 }}>
                    {r.name}
                  </div>
                  {r.acceptanceReason && (
                    <div style={{ fontSize: "0.78rem", color: "var(--color-text-muted)", lineHeight: 1.4 }}>
                      {r.acceptanceReason}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Recent Activity */}
      <Card title="Recent Activity">
        {recentActivity.length === 0 ? (
          <p style={{ color: "var(--color-text-muted)", fontSize: "0.85rem" }}>No activity recorded.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {recentActivity.map(entry => (
              <div
                key={entry.id}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  gap: 12,
                  padding: "8px 0",
                  borderBottom: "1px solid var(--color-border)",
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--color-text)", marginRight: 8 }}>
                    {entry.action}
                  </span>
                  <span style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>
                    {entry.target}
                  </span>
                </div>
                <span style={{ fontSize: "0.72rem", color: "var(--color-text-muted)", whiteSpace: "nowrap", flexShrink: 0 }}>
                  {formatDate(entry.timestamp)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
