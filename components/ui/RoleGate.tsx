"use client";
import React from "react";
import { getSession } from "@/lib/auth";
import type { Role } from "@/lib/types";

interface RoleGateProps {
  allow: Role[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function RoleGate({ allow, children, fallback = null }: RoleGateProps) {
  const session = getSession();
  if (!session || !allow.includes(session.role)) return <>{fallback}</>;
  return <>{children}</>;
}
