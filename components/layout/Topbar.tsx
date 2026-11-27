"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ScanSearch, UserRound } from "lucide-react";

interface TopbarProps {
  basePath: string;
  onOpenMenu: () => void;
}

const pageDetails: Record<string, { title: string; subtitle: string }> = {
  dashboard: { title: "Dashboard", subtitle: "A quick view of your cyber risk position." },
  scanner: { title: "System Scanner", subtitle: "Scan systems to identify cybersecurity risks." },
  "risk-register": { title: "Risk Register", subtitle: "Review and manage identified risks." },
  mitigations: { title: "Mitigations", subtitle: "Track actions to reduce your cyber risks." },
  "residual-risk": { title: "Residual Risk", subtitle: "Review risks remaining after mitigation." },
  users: { title: "User Management", subtitle: "Manage system users and access." },
  "how-it-works": { title: "How It Works", subtitle: "Learn how to use CyberRisk." },
};

export function Topbar({ basePath, onOpenMenu }: TopbarProps) {
  const pathname = usePathname();
  const section = pathname === basePath ? "dashboard" : pathname.slice(basePath.length + 1).split("/")[0];
  const { title, subtitle } = pageDetails[section] ?? pageDetails.dashboard;
  const [date, setDate] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDate(new Intl.DateTimeFormat("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(new Date()));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 10,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 20,
        minHeight: 68,
        padding: "10px 24px",
        backgroundColor: "#1f1f1f",
        borderBottom: "1px solid #383838",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
        <button
          className="flex md:hidden"
          onClick={onOpenMenu}
          aria-label="Open menu"
          style={{
            alignItems: "center",
            justifyContent: "center",
            width: 38,
            height: 38,
            flexShrink: 0,
            border: "1px solid #454545",
            borderRadius: 12,
            backgroundColor: "#2a2a2a",
            color: "#f5f5f5",
            cursor: "pointer",
          }}
        >
          <Menu size={19} />
        </button>
        <div style={{ minWidth: 0 }}>
          <h1 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "#f5f5f5" }}>
            {title}
          </h1>
          <p style={{ margin: "3px 0 0", fontSize: "0.78rem", color: "#b3b3b3" }}>
            {subtitle}
          </p>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
        <span className="hidden sm:inline" style={{ fontSize: "0.75rem", color: "#b3b3b3", whiteSpace: "nowrap" }}>
          {date}
        </span>
        <Link
          href={`${basePath}/scanner`}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "9px 13px",
            borderRadius: 12,
            backgroundColor: "#555555",
            color: "#fff",
            boxShadow: "0 4px 9px rgba(0, 0, 0, 0.18)",
            fontSize: "0.8rem",
            fontWeight: 600,
            textDecoration: "none",
            whiteSpace: "nowrap",
          }}
        >
          <ScanSearch size={16} />
          <span className="hidden sm:inline">Scan system</span>
        </Link>
        <div
          role="img"
          aria-label="Account"
          title="Account"
          style={{
            width: 40,
            height: 40,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            border: "1px solid #454545",
            borderRadius: "50%",
            backgroundColor: "#2a2a2a",
            color: "#f5f5f5",
            boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
          }}
        >
          <UserRound size={17} />
        </div>
      </div>
    </header>
  );
}
