"use client";
import { useEffect, useState } from "react";
import { getNotifications } from "./api";
import type { Notifications } from "./approval-types";

const EMPTY: Notifications = { role: "analyst", scanner: 0, mitigations: 0, total: 0, meaning: "" };

/** Live badge numbers for the sidebar. Refreshes every 5 seconds while the tab is visible. */
export function useNotifications(ms = 5000): Notifications {
  const [n, setN] = useState<Notifications>(EMPTY);
  useEffect(() => {
    let alive = true;
    const tick = async () => {
      if (document.hidden) return;
      try {
        const r = await getNotifications();
        if (alive) setN(r);
      } catch (error) {
        console.error("Could not refresh sidebar notifications.", error);
      }
    };
    tick();
    const id = window.setInterval(tick, ms);
    const onVis = () => { if (!document.hidden) tick(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { alive = false; window.clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
  }, [ms]);
  return n;
}