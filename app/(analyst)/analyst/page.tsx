"use client";
import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckSquare, ClipboardList } from "lucide-react";
import { getRisks, getMitigations } from "@/lib/api";
import { severityDistribution, nextActions, formatDate } from "@/lib/utils";
import { StatCard, Card, Badge } from "@/components/ui";
import { DoughnutChart } from "@/components/charts/DoughnutChart";
import type { Risk, Mitigation } from "@/lib/types";

const SEVERITY_COLORS = ["#22C55E", "#F59E0B", "#F97316", "#EF4444"];

export default function AnalystDashboard() {
  const [risks, setRisks] = useState<Risk[]>([]);
  const [mitigations, setMitigations] = useState<Mitigation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getRisks(), getMitigations()]).then(([r, m]) => {
      setRisks(r);
      setMitigations(m);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="neu-raised" style={{ height: 98, opacity: 0.5, borderRadius: 16 }} />
          ))}
        </div>
      </div>
    );
  }

  const dist = severityDistribution(risks);
  const openMitigations = mitigations.filter(m => m.status !== "done");
  const pendingReview = risks.filter(r => r.status === "open" || r.status === "in_progress");
  const actions = nextActions(mitigations, 5);
  const riskName = (id: string) => risks.find(r => r.id === id)?.name ?? id;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Stat cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
        <StatCard href="/analyst/risk-register" label="Total Risks" value={risks.length} icon={<AlertTriangle size={20} />} />
        <StatCard href="/analyst/mitigations" label="Open Mitigations" value={openMitigations.length} icon={<CheckSquare size={20} />} />
        <StatCard href="/analyst/risk-register" label="Risks Pending Review" value={pendingReview.length} icon={<ClipboardList size={20} />} />
      </div>

      {/* Chart and next actions */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
        <Card title="Risk Severity Distribution">
          <DoughnutChart
            labels={["Low", "Medium", "High", "Critical"]}
            data={[dist.low, dist.medium, dist.high, dist.critical]}
            colors={SEVERITY_COLORS}
          />
        </Card>

        <Card title="Next Actions">
          {actions.length === 0 ? (
            <p style={{ color: "var(--color-text-muted)", fontSize: "0.85rem" }}>
              No open mitigations. All caught up!
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {actions.map(m => (
                <div key={m.id} style={{ borderBottom: "1px solid var(--color-border)", paddingBottom: 10 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--color-text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {m.title}
                    </span>
                    <Badge variant={m.status} />
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "var(--color-text-muted)" }}>
                    <span>{riskName(m.riskId)}</span>
                    <span style={{ whiteSpace: "nowrap" }}>Due {formatDate(m.dueDate)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
