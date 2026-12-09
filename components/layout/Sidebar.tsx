"use client";
import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  LayoutDashboard, ScanSearch, ClipboardList, Wrench, ShieldCheck,
  Users, HelpCircle, LogOut, X,
} from "lucide-react";
import { getSession, signOut } from "@/lib/auth";
import { SidebarSection } from "./SidebarSection";
import { Badge } from "@/components/ui/Badge";
import type { Role, Session } from "@/lib/types";
import { useNotifications } from "@/lib/useNotifications";
import { useApprovedCounts } from "@/lib/useApprovedCounts";
import NavBadge from "./NavBadge";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number; style?: React.CSSProperties }>;
}

interface NavGroup {
  title: string;
  roles: Role[];
  items: NavItem[];
}

function buildNavGroups(role: Role): NavGroup[] {
  const base = role === "admin" ? "/admin" : "/analyst";
  const groups: NavGroup[] = [
    {
      title: "HOME",
      roles: ["admin", "analyst"],
      items: [{ href: base, label: "Dashboard", icon: LayoutDashboard }],
    },
    {
      title: "ASSESS",
      roles: ["admin", "analyst"],
      items: [
        { href: `${base}/scanner`, label: "System Scanner", icon: ScanSearch },
        { href: `${base}/risk-register`, label: "Risk Register", icon: ClipboardList },
      ],
    },
    {
      title: "TREAT",
      roles: ["admin", "analyst"],
      items: [{ href: `${base}/mitigations`, label: "Mitigations", icon: Wrench }],
    },
    {
      title: "DECIDE",
      roles: ["admin", "analyst"],
      items: [{ href: `${base}/residual-risk`, label: "Residual Risk", icon: ShieldCheck }],
    },
    {
      title: "ADMINISTRATION",
      roles: ["admin"],
      items: [{ href: "/admin/users", label: "Users", icon: Users }],
    },
    {
      title: "HELP",
      roles: ["admin", "analyst"],
      items: [{ href: `${base}/how-it-works`, label: "How It Works", icon: HelpCircle }],
    },
  ];
  return groups;
}

export function Sidebar({
  mobileOpen,
  onMobileOpenChange,
}: {
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const notes = useNotifications(); // Admin: awaiting approval · Analyst: rejected, needs action

  useEffect(() => {
    setSession(getSession());
  }, []);

  const role: Role = session?.role ?? "analyst";
  const approved = useApprovedCounts(role === "analyst", session?.username);
  const groups = buildNavGroups(role).filter(g => g.roles.includes(role));

  const linkBase: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "8px 10px",
    margin: "2px 8px",
    borderRadius: "0.75rem",
    fontSize: "0.82rem",
    fontWeight: 500,
    color: "var(--color-text-muted)",
    textDecoration: "none",
    transition: "box-shadow 150ms ease, color 150ms ease, background 150ms ease",
  };

  const linkActive: React.CSSProperties = {
    ...linkBase,
    color: "var(--color-text)",
    backgroundColor: "var(--color-surface-inset)",
    boxShadow: "inset 2px 2px 6px var(--color-shadow-dark), inset -2px -2px 6px var(--color-shadow-light)",
  };

  const applyHover = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = e.currentTarget;
    el.style.backgroundColor = "var(--color-surface-raised)";
    el.style.boxShadow = "2px 2px 6px var(--color-shadow-dark), -2px -2px 6px var(--color-shadow-light)";
    el.style.color = "var(--color-text)";
  };
  const removeHover = (e: React.MouseEvent<HTMLAnchorElement>, active: boolean) => {
    const el = e.currentTarget;
    el.style.backgroundColor = active ? "var(--color-surface-inset)" : "transparent";
    el.style.boxShadow = active
      ? "inset 2px 2px 6px var(--color-shadow-dark), inset -2px -2px 6px var(--color-shadow-light)"
      : "none";
    el.style.color = active ? "var(--color-text)" : "var(--color-text-muted)";
  };

  const renderLink = (item: NavItem) => {
    const active = pathname === item.href;
    const Icon = item.icon;
    const isScanner = item.href.endsWith("/scanner");
    const isMits = item.href.endsWith("/mitigations");
    const badge =
      (isScanner ? notes.scanner + approved.scanner : 0) +
      (isMits ? notes.mitigations + approved.mitigations : 0);
    return (
      <Link
        key={item.href}
        href={item.href}
        style={active ? linkActive : linkBase}
        onClick={() => {
          onMobileOpenChange(false);
          if (isScanner) approved.markSeen("scanner");
          if (isMits) approved.markSeen("mitigations");
        }}
        onMouseEnter={e => { if (!active) applyHover(e); }}
        onMouseLeave={e => removeHover(e, active)}
      >
        <Icon size={17} />
        <span>{item.label}</span>
        <NavBadge count={badge} />
      </Link>
    );
  };

  const handleSignOut = () => {
    signOut();
    router.replace("/login");
  };

  const Footer = () => (
    <div style={{
      marginTop: "auto",
      padding: "16px 12px",
      borderTop: "1px solid var(--color-border)",
      display: "flex",
      alignItems: "center",
      gap: 10,
    }}>
      <div
        className="neu-raised"
        style={{
          width: 34, height: 34, borderRadius: "50%",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "0.85rem", fontWeight: 700, flexShrink: 0,
        }}
      >
        {(session?.name ?? "?").charAt(0).toUpperCase()}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0, flex: 1 }}>
        <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--color-text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {session?.name ?? "Loading…"}
        </span>
        <Badge variant={role} />
      </div>
      <button
        onClick={handleSignOut}
        aria-label="Sign out"
        title="Sign out"
        style={{
          background: "none", border: "none", cursor: "pointer",
          color: "var(--color-text-muted)", display: "flex",
          padding: 6, borderRadius: 8,
        }}
      >
        <LogOut size={17} />
      </button>
    </div>
  );

  const renderNavContent = (onClose?: () => void) => (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "16px 14px 12px", flexShrink: 0 }}>
        <Image src="/logo.png" alt="" width={32} height={32} style={{ objectFit: "contain", flexShrink: 0 }} />
        <span style={{ flex: 1, fontWeight: 700, fontSize: "1rem", color: "var(--color-text)" }}>CyberRisk</span>
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Close menu"
            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-text-muted)", display: "flex", padding: 4 }}
          >
            <X size={20} />
          </button>
        )}
      </div>
      <div style={{ flex: 1, overflowY: "auto", minHeight: 0, display: "flex", flexDirection: "column" }}>
        {groups.map(g => (
          <SidebarSection key={g.title} title={g.title}>
            <div>{g.items.map(renderLink)}</div>
          </SidebarSection>
        ))}
      </div>
      <Footer />
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className="hidden md:flex"
        style={{
          width: 240,
          flexShrink: 0,
          height: "100dvh",
          position: "sticky",
          top: 0,
          flexDirection: "column",
          overflow: "hidden",
          backgroundColor: "var(--color-surface-raised)",
          borderRight: "1px solid var(--color-border)",
        }}
      >
        {renderNavContent()}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          onClick={e => { if (e.target === e.currentTarget) onMobileOpenChange(false); }}
          style={{
            position: "fixed", inset: 0, zIndex: 50,
            backgroundColor: "rgba(0,0,0,0.6)",
            display: "flex",
          }}
        >
          <aside
            style={{
              width: "min(260px, 88vw)",
              flexShrink: 0,
              display: "flex",
              flexDirection: "column",
              backgroundColor: "var(--color-surface-raised)",
              borderRight: "1px solid var(--color-border)",
              height: "100dvh",
            }}
          >
            {renderNavContent(() => onMobileOpenChange(false))}
          </aside>
        </div>
      )}
    </>
  );
}