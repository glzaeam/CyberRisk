"use client";

import React from "react";

/** Small round counter shown beside a sidebar label. Renders nothing when the count is 0. */
export default function NavBadge({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span
      aria-label={`${count} notification${count === 1 ? "" : "s"}`}
      style={{
        marginLeft: "auto", minWidth: 20, height: 20, padding: "0 6px", borderRadius: 999,
        display: "inline-flex", alignItems: "center", justifyContent: "center",
        fontSize: "0.72rem", fontWeight: 700, color: "#fff", backgroundColor: "#ef4444",
        boxShadow: "0 0 0 2px var(--color-surface, #1c1c1c)",
      }}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
