"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { login } from "@/lib/auth";
import {
  AuthSplit,
  AuthForm,
  AuthField,
  AuthButton,
  AuthLinkButton,
  AuthTextLink,
  AuthAlert,
} from "@/components/layout/AuthSplit";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ username?: string; password?: string }>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: { username?: string; password?: string } = {};
    if (!username.trim()) errors.username = "Username is required.";
    if (!password) errors.password = "Password is required.";
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setError(null);
    setLoading(true);
    try {
      const session = await login(username.trim(), password);
      router.replace(session.role === "admin" ? "/admin" : "/analyst");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplit
      title="Log in"
      heading="Welcome back"
      blurb="Pick up where you left off. Your risks and reviews are waiting."
    >
      <AuthForm onSubmit={handleSubmit}>
        <AuthField
          label="Username"
          autoComplete="username"
          placeholder="Enter username"
          value={username}
          onChange={e => setUsername(e.target.value)}
          error={fieldErrors.username}
        />
        <AuthField
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          error={fieldErrors.password}
        />

        {error && <AuthAlert>{error}</AuthAlert>}

        <AuthButton type="submit" loading={loading} loadingText="Logging in…">
          Log in
        </AuthButton>
      </AuthForm>

      <AuthLinkButton href="/signup">No account? Sign up</AuthLinkButton>
      <AuthTextLink href="/forgot-password">Forgot password?</AuthTextLink>
    </AuthSplit>
  );
}