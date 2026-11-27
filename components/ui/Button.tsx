"use client";
import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost";
  loading?: boolean;
  fullWidth?: boolean;
}

export function Button({
  variant = "primary",
  loading = false,
  fullWidth = false,
  disabled,
  className,
  children,
  ...rest
}: ButtonProps) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-all duration-150 cursor-pointer";
  const variants = {
    primary: "neu-raised",
    secondary: "neu-flat",
    ghost: "hover:neu-raised",
  };
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cn(
        base,
        variants[variant],
        (disabled || loading) && "opacity-50 cursor-not-allowed",
        fullWidth && "w-full",
        className
      )}
      style={{ color: "var(--color-text)", border: "none", ...rest.style }}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}
