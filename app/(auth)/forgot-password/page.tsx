"use client";
import React, { useState } from "react";
import {
  AuthSplit,
  AuthForm,
  AuthField,
  AuthButton,
  AuthTextLink,
  AuthSuccess,
  AuthNote,
} from "@/components/layout/AuthSplit";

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
    <AuthSplit
      title="Reset password"
      heading="Locked out?"
      blurb="Enter your email and we'll send you a link to set a new password."
    >
      {submitted ? (
        <>
          <AuthSuccess>Check your email for a reset link.</AuthSuccess>
          <AuthNote>If you don&apos;t see it, check your spam folder.</AuthNote>
          <AuthTextLink href="/login">Back to log in</AuthTextLink>
        </>
      ) : (
        <>
          <AuthForm onSubmit={handleSubmit}>
            <AuthField
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="Enter email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              error={error}
            />
            <AuthButton type="submit" loading={loading} loadingText="Sending…">
              Send reset link
            </AuthButton>
          </AuthForm>
          <AuthTextLink href="/login">Back to log in</AuthTextLink>
        </>
      )}
    </AuthSplit>
  );
}