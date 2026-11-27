"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { signup } from "@/lib/auth";
import { validateRequired, validateEmail, validatePassword } from "@/lib/utils";
import { AuthShell } from "@/components/layout/AuthShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; email?: string; password?: string }>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: { name?: string; email?: string; password?: string } = {};
    const nameErr = validateRequired(name, "Full Name");
    if (nameErr) errors.name = nameErr;
    const emailErr = validateEmail(email);
    if (emailErr) errors.email = emailErr;
    const pwErr = validatePassword(password);
    if (pwErr) errors.password = pwErr;
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setError(null);
    setLoading(true);
    try {
      await signup(name.trim(), email.trim(), password);
      router.replace("/analyst");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Sign up failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Create Account" subtitle="Register to start managing risks">
      <form onSubmit={handleSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <Input
          label="Full Name"
          type="text"
          autoComplete="name"
          value={name}
          onChange={e => setName(e.target.value)}
          error={fieldErrors.name}
          placeholder="Jane Smith"
        />

        <Input
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          error={fieldErrors.email}
          placeholder="jane@example.com"
        />

        {/* Password field with show/hide toggle */}
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <label
            htmlFor="password"
            style={{ fontSize: "0.78rem", color: "var(--color-text-muted)", userSelect: "none" }}
          >
            Password
          </label>
          <div style={{ position: "relative" }}>
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Min. 8 chars, upper, lower, number"
              style={{
                padding: "9px 40px 9px 12px",
                fontSize: "0.9rem",
                color: "var(--color-text)",
                backgroundColor: "var(--color-surface-inset)",
                border: `1px solid ${fieldErrors.password ? "var(--color-risk-critical)" : "var(--color-border)"}`,
                borderRadius: "0.75rem",
                outline: "none",
                width: "100%",
                boxSizing: "border-box",
              }}
            />
            <button
              type="button"
              onClick={() => setShowPassword(v => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              style={{
                position: "absolute",
                right: 10,
                top: "50%",
                transform: "translateY(-50%)",
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "var(--color-text-muted)",
                display: "flex",
                padding: 2,
              }}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {fieldErrors.password && (
            <span style={{ fontSize: "0.75rem", color: "var(--color-risk-critical)" }}>
              {fieldErrors.password}
            </span>
          )}
        </div>

        {error && (
          <p
            role="alert"
            style={{ margin: 0, fontSize: "0.82rem", color: "var(--color-risk-critical)", textAlign: "center", padding: "8px 12px", borderRadius: 8, backgroundColor: "rgba(239,68,68,0.08)" }}
          >
            {error}
          </p>
        )}

        <Button type="submit" fullWidth loading={loading} style={{ marginTop: 4 }}>
          CREATE ACCOUNT
        </Button>

        {/* Google sign-in */}
        <Button
          type="button"
          variant="ghost"
          fullWidth
          style={{ gap: 10, border: "1px solid var(--color-border)" }}
          onClick={() => alert("Google sign-in is not available in this demo.")}
        >
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
          </svg>
          Continue with Google
        </Button>
      </form>

      <div style={{ marginTop: 20, textAlign: "center" }}>
        <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--color-text-muted)" }}>
          Already have an account?{" "}
          <Link href="/login" style={{ color: "var(--color-text)", textDecoration: "underline" }}>
            Log in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
