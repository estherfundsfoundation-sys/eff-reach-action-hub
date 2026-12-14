"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { SUPABASE, KEY } from "./scholarships/lib";

/* REACH's private counter (14 Dec 2026, Shayna: "i need data"). Counts only: which tool was opened and whether
   someone reached its result. No name, email, device or address is sent or kept; MyEFF stores one number per
   tool, event and day (eff_reach_tool_counts). An open counts once per tool per browser session. */
export function count(tool: string, event: "open" | "start" | "finish" | "act" = "finish") {
  try {
    const k = `reach-ct:${tool}:${event}`;
    if (sessionStorage.getItem(k)) return;
    sessionStorage.setItem(k, "1");
    fetch(`${SUPABASE}/rest/v1/rpc/eff_reach_count`, {
      method: "POST", keepalive: true, headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_tool: tool, p_event: event }),
    }).catch(() => {});
  } catch { /* private window: nothing counted */ }
}

/* The tool a path belongs to: its first one or two parts, so /scholarships/match and /night/toolkit count on their own. */
const TWO = new Set(["scholarships/match", "scholarships/saved", "scholarships/recipients", "night/toolkit", "apply-with-me/college", "for/families", "for/schools", "for/colleges", "for/community"]);
export function toolFor(path: string) {
  const p = path.split("/").filter(Boolean).map((s) => s.toLowerCase().replace(/[^a-z0-9-]/g, ""));
  if (!p.length) return "home";
  const two = p.slice(0, 2).join("/");
  return (TWO.has(two) ? p.slice(0, 2).join("-") : p[0]).slice(0, 40) || "home";
}

export default function Count() {
  const path = usePathname();
  useEffect(() => { if (path && !/^\/(admin|review|api)/.test(path)) count(toolFor(path), "open"); }, [path]);
  return null;
}
