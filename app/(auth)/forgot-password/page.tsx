"use client";
import React, { useState } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/layout/AuthShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Email is required.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    setError(null);
    setLoading(true);
    await new Promise(r => setTimeout(r, 300));
    setLoading(false);
    setSubmitted(true);
  };

  return (
    <AuthShell title="Reset Password" subtitle="Enter your email and we'll send a reset link">
      {submitted ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 16, alignItems: "center", textAlign: "center" }}>
          <div style={{ padding: "14px 20px", borderRadius: 12, backgroundColor: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.2)" }}>
            <p style={{ margin: 0, fontSize: "0.9rem", color: "#22C55E", fontWeight: 500 }}>
              Check your email for a reset link.
            </p>
          </div>
          <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--color-text-muted)" }}>
            If you don&apos;t see it, check your spam folder.
          </p>
          <Link
            href="/login"
            style={{ fontSize: "0.85rem", color: "var(--color-text)", textDecoration: "underline" }}
          >
            Back to Login
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Input
            label="Email Address"
            type="email"
            autoComplete="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            error={error}
            placeholder="jane@example.com"
          />

          <Button type="submit" fullWidth loading={loading} style={{ marginTop: 4 }}>
            Send Reset Link
          </Button>

          <div style={{ textAlign: "center" }}>
            <Link
              href="/login"
              style={{ fontSize: "0.82rem", color: "var(--color-text-muted)", textDecoration: "underline" }}
            >
              Back to Login
            </Link>
          </div>
        </form>
      )}
    </AuthShell>
  );
}
