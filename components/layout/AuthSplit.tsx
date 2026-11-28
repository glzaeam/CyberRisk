"use client";
import React, { useId, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Eye, EyeOff } from "lucide-react";
import s from "./AuthSplit.module.css";

/* ---------- Layout ---------- */

type AuthSplitProps = {
  title: string;          // card title, e.g. "Log in"
  heading: string;        // big text on the left panel
  blurb: string;          // supporting line on the left panel
  children: React.ReactNode;
};

export function AuthSplit({ title, heading, blurb, children }: AuthSplitProps) {
  return (
    <main className={s.page}>
      <div className={s.stage}>
        <section className={s.panel}>
          <p className={s.heading}>{heading}</p>
          <p className={s.blurb}>{blurb}</p>
          <p className={s.foot}>Risk management platform</p>
        </section>

        <section className={s.card}>
          <h1 className={s.title}>{title}</h1>
          <Image src="/logo.png" alt="CyberRisk logo" width={140} height={140} priority unoptimized className={s.logo} />
          {children}
        </section>
      </div>
    </main>
  );
}

export function AuthForm(props: React.FormHTMLAttributes<HTMLFormElement>) {
  return <form noValidate {...props} className={s.form} />;
}

/* ---------- Fields ---------- */

type AuthFieldProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;           // read by screen readers; placeholder is what sighted users see
  error?: string | null;
  hint?: string;
};

export function AuthField({ label, error, hint, type = "text", id, ...rest }: AuthFieldProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  const noteId = `${fieldId}-note`;

  return (
    <div className={s.field}>
      <label htmlFor={fieldId} className={s.sr}>{label}</label>
      <div className={s.control}>
        <input
          id={fieldId}
          type={isPassword && show ? "text" : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? noteId : undefined}
          {...rest}
          className={`${s.input} ${error ? s.invalid : ""}`}
        />
        {isPassword && (
          <button
            type="button"
            className={s.eye}
            onClick={() => setShow(v => !v)}
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
      {error ? (
        <span id={noteId} className={s.error}>{error}</span>
      ) : hint ? (
        <span id={noteId} className={s.hint}>{hint}</span>
      ) : null}
    </div>
  );
}

/* ---------- Buttons and links ---------- */

type Variant = "primary" | "secondary" | "ghost";

type AuthButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  loading?: boolean;
  loadingText?: string;
};

export function AuthButton({
  variant = "primary",
  loading,
  loadingText,
  children,
  disabled,
  ...rest
}: AuthButtonProps) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${s.btn} ${s[variant]}`}
    >
      {loading ? loadingText ?? "Please wait…" : children}
    </button>
  );
}

export function AuthLinkButton({
  href,
  variant = "secondary",
  children,
}: {
  href: string;
  variant?: Variant;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className={`${s.btn} ${s[variant]}`}>
      {children}
    </Link>
  );
}

export function AuthTextLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={s.link}>
      {children}
    </Link>
  );
}

/* ---------- Messages ---------- */

export function AuthAlert({ children }: { children: React.ReactNode }) {
  return <p role="alert" className={s.alert}>{children}</p>;
}

export function AuthSuccess({ children }: { children: React.ReactNode }) {
  return <p role="status" className={s.success}>{children}</p>;
}

export function AuthNote({ children }: { children: React.ReactNode }) {
  return <p className={s.note}>{children}</p>;
}