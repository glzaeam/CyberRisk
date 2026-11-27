"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { signup } from "@/lib/auth";
import { validateRequired, validateEmail, validatePassword } from "@/lib/utils";
import {
  AuthSplit,
  AuthForm,
  AuthField,
  AuthButton,
  AuthLinkButton,
  AuthAlert,
} from "@/components/layout/AuthSplit";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
    <AuthSplit
      title="Create account"
      heading="Get started"
      blurb="Create an account to start logging and tracking risks."
    >
      <AuthForm onSubmit={handleSubmit}>
        <AuthField
          label="Full name"
          autoComplete="name"
          placeholder="Enter full name"
          value={name}
          onChange={e => setName(e.target.value)}
          error={fieldErrors.name}
        />
        <AuthField
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="Enter email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          error={fieldErrors.email}
        />
        <AuthField
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder="Create password"
          hint="At least 8 characters, with upper and lower case letters and a number."
          value={password}
          onChange={e => setPassword(e.target.value)}
          error={fieldErrors.password}
        />

        {error && <AuthAlert>{error}</AuthAlert>}

        <AuthButton type="submit" loading={loading} loadingText="Creating account…">
          Create account
        </AuthButton>
      </AuthForm>

      <AuthLinkButton href="/login">Have an account? Log in</AuthLinkButton>
    </AuthSplit>
  );
}