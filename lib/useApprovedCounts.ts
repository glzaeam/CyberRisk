"use client";

import { useCallback, useEffect, useState } from "react";
import { getMitigations, getScanFindings } from "./api";

type Kind = "scanner" | "mitigations";
const seenKey = (user: string, kind: Kind) => `cyberrisk.seen.${user}.${kind}`;
const EMPTY_COUNTS = { scanner: 0, mitigations: 0 };

function readSeen(user: string, kind: Kind): number {
  try {
    const raw = localStorage.getItem(seenKey(user, kind));
    if (raw) return Number(raw);
    const now = Date.now();
    localStorage.setItem(seenKey(user, kind), String(now));
    return now;
  } catch (error) {
    console.warn("Could not read notification seen time from local storage.", error);
    return Date.now();
  }
}

/** Counts approvals on items this analyst submitted since they last opened that page. */
export function useApprovedCounts(enabled: boolean, username?: string, ms = 10000) {
  const [counts, setCounts] = useState(EMPTY_COUNTS);

  useEffect(() => {
    if (!enabled || !username) return;
    let alive = true;
    let inFlight = false;

    const tick = async () => {
      if (document.hidden || inFlight) return;
      inFlight = true;
      try {
        const [findings, mitigations] = await Promise.all([getScanFindings(), getMitigations()]);
        const scannerSeen = readSeen(username, "scanner");
        const mitigationsSeen = readSeen(username, "mitigations");
        const approvedAfter = (reviewedAt: string | null | undefined, seen: number) =>
          !!reviewedAt && Date.parse(reviewedAt) > seen;

        const scanner = findings.filter(
          finding =>
            finding.status === "approved" &&
            finding.submittedBy === username &&
            approvedAfter(finding.reviewedAt, scannerSeen)
        ).length;
        const mitigationCount = mitigations.filter(
          mitigation =>
            mitigation.approval === "approved" &&
            mitigation.submittedBy === username &&
            approvedAfter(mitigation.reviewedAt, mitigationsSeen)
        ).length;

        if (alive) setCounts({ scanner, mitigations: mitigationCount });
      } catch (error) {
        console.error("Could not refresh approved notification counts.", error);
      } finally {
        inFlight = false;
      }
    };

    void tick();
    const id = window.setInterval(() => { void tick(); }, ms);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, [enabled, username, ms]);

  const markSeen = useCallback((kind: Kind) => {
    if (!username) return;
    try {
      localStorage.setItem(seenKey(username, kind), String(Date.now()));
    } catch (error) {
      console.warn("Could not save notification seen time to local storage.", error);
    }
    setCounts(current => ({ ...current, [kind]: 0 }));
  }, [username]);

  return {
    scanner: enabled ? counts.scanner : 0,
    mitigations: enabled ? counts.mitigations : 0,
    markSeen,
  };
}
