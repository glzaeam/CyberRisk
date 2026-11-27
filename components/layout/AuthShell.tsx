import React from "react";
import { ShieldAlert } from "lucide-react";

interface AuthShellProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
}

export function AuthShell({ children, title, subtitle }: AuthShellProps) {
  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: 16,
      backgroundColor: "var(--color-surface)",
    }}>
      <div style={{
        width: "100%",
        maxWidth: 900,
        display: "flex",
        borderRadius: 20,
        overflow: "hidden",
        minHeight: 500,
      }}>
        {/* Left decorative panel — hidden on mobile */}
        <div
          className="hidden md:flex"
          style={{
            flex: 1,
            flexDirection: "column",
            justifyContent: "center",
            padding: "48px 56px",
            backgroundColor: "var(--color-surface-raised)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
            <ShieldAlert size={32} style={{ color: "var(--color-text)" }} />
            <span style={{ fontWeight: 700, fontSize: "1.1rem", color: "var(--color-text)" }}>CyberRisk</span>
          </div>
          <h1 style={{ fontSize: "2.75rem", fontWeight: 700, color: "var(--color-text)", lineHeight: 1.1, margin: 0 }}>
            Welcome
          </h1>
          <p style={{ fontSize: "1.05rem", color: "var(--color-text-muted)", marginTop: 16, maxWidth: 320 }}>
            Find, score and fix your cyber risks.
          </p>
        </div>

        {/* Right card */}
        <div
          className="neu-raised"
          style={{
            width: "100%",
            maxWidth: 380,
            flexShrink: 0,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "40px 32px",
          }}
        >
          <div
            className="neu-raised"
            style={{
              width: 64,
              height: 64,
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 20px",
              flexShrink: 0,
            }}
          >
            <ShieldAlert size={28} style={{ color: "var(--color-text)" }} />
          </div>
          <h2 style={{ textAlign: "center", fontSize: "1.4rem", fontWeight: 700, color: "var(--color-text)", margin: "0 0 4px" }}>
            {title}
          </h2>
          {subtitle && (
            <p style={{ textAlign: "center", fontSize: "0.85rem", color: "var(--color-text-muted)", margin: "0 0 24px" }}>
              {subtitle}
            </p>
          )}
          <div style={{ marginTop: subtitle ? 0 : 24 }}>{children}</div>
        </div>
      </div>
    </div>
  );
}
