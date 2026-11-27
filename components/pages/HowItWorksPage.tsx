import React from "react";
import { Card } from "@/components/ui";
import { ScanSearch, ClipboardList, Wrench, ShieldCheck, FileCheck } from "lucide-react";

interface Step {
  num: number;
  title: string;
  icon: React.ReactNode;
  description: string;
}

const STEPS: Step[] = [
  {
    num: 1,
    title: "Scan",
    icon: <ScanSearch size={22} style={{ color: "var(--color-text)" }} />,
    description:
      "Use the System Scanner to scan a URL for vulnerabilities. The scanner produces a prioritized list of findings including evidence, attack type, and suggested fixes. Only scan systems you own or are authorized to test.",
  },
  {
    num: 2,
    title: "Register Risk",
    icon: <ClipboardList size={22} style={{ color: "var(--color-text)" }} />,
    description:
      "Review the scan findings and add selected ones to the Risk Register. Each risk is scored using likelihood and impact, and the register tracks status, severity, and ownership across the organization.",
  },
  {
    num: 3,
    title: "Plan Mitigations",
    icon: <Wrench size={22} style={{ color: "var(--color-text)" }} />,
    description:
      "Assign remediation actions with due dates and effort estimates. The Mitigation Plan tracks work in progress, planned fixes, and completed controls, and shows the expected controls gain for each action.",
  },
  {
    num: 4,
    title: "Review Residual Risk",
    icon: <ShieldCheck size={22} style={{ color: "var(--color-text)" }} />,
    description:
      "After controls are applied, review remaining risk levels against the organization's risk appetite. The residual score reflects the inherent score reduced by the strength of existing controls.",
  },
  {
    num: 5,
    title: "Accept or Report",
    icon: <FileCheck size={22} style={{ color: "var(--color-text)" }} />,
    description:
      "Administrators can formally accept residual risks that fall within appetite, recording a business justification, or escalate them for further treatment. Management reports summarize the full risk posture.",
  },
];

export default function HowItWorksPage() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24, maxWidth: 760, margin: "0 auto" }}>
      <p style={{ margin: 0, color: "var(--color-text-muted)", fontSize: "0.9rem" }}>
        The CyberRisk workflow takes you from discovery to decision in five steps.
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {STEPS.map((step, i) => (
          <div key={step.num} style={{ display: "flex", gap: 20, alignItems: "flex-start" }}>
            {/* Timeline rail */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0 }}>
              <div
                className="neu-raised"
                style={{
                  width: 56, height: 56, borderRadius: "50%",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: "1.3rem", fontWeight: 700, color: "var(--color-text)",
                }}
              >
                {step.num}
              </div>
              {i < STEPS.length - 1 && (
                <div style={{ width: 2, flex: 1, minHeight: 40, backgroundColor: "var(--color-border)", marginTop: 6 }} />
              )}
            </div>

            <Card style={{ flex: 1, marginBottom: i === STEPS.length - 1 ? 0 : 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                {step.icon}
                <h2 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, color: "var(--color-text)" }}>
                  {step.title}
                </h2>
              </div>
              <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--color-text-muted)", lineHeight: 1.6 }}>
                {step.description}
              </p>
            </Card>
          </div>
        ))}
      </div>
    </div>
  );
}
