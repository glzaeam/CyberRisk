import React from "react";
import Link from "next/link";
import { ShieldOff } from "lucide-react";

export default function NoAccess() {
  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 16,
      backgroundColor: "var(--color-surface)",
      color: "var(--color-text)",
      padding: 24,
      textAlign: "center",
    }}>
      <ShieldOff size={56} style={{ color: "var(--color-text-muted)", opacity: 0.5 }} />
      <h1 style={{ fontSize: "1.75rem", fontWeight: 700, margin: 0 }}>Access Denied</h1>
      <p style={{ color: "var(--color-text-muted)", margin: 0, maxWidth: 400 }}>
        You don&apos;t have permission to view this page. Please sign in with an account that has the required role.
      </p>
      <Link
        href="/login"
        style={{
          marginTop: 8,
          padding: "10px 24px",
          borderRadius: 12,
          backgroundColor: "var(--color-surface-raised)",
          color: "var(--color-text)",
          textDecoration: "none",
          fontWeight: 500,
        }}
        className="neu-raised"
      >
        Go to Login
      </Link>
    </div>
  );
}
