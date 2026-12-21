"use client";

import { useEffect } from "react";
import { count } from "../../Count";
import type { Blocked } from "../../myreach/pass";

/* An automatic no (21 Dec 2026, Shayna: "we get to many students doing tuition balances when u can see what we
   are actually covering"; "its like a auto no when they do it"). The student picked something on EFF's can't-help
   list (MyEFF eff_grant_blocks: tuition and school balances, whatever else National adds, and paused categories).
   It says why and where to go instead, and nothing is sent. Counts only, once per item per tab (eff_reach_count). */
export default function NoBox({ b, where }: { b: Blocked; where: "grant" | "early" }) {
  useEffect(() => { count(`${where}-no-${b.key}`.slice(0, 40), "act"); }, [b.key, where]);
  const cut = b.note.indexOf(". ");
  const lead = cut > 0 ? b.note.slice(0, cut + 1) : b.note;
  const rest = cut > 0 ? b.note.slice(cut + 2) : "";
  const href = b.link?.href ? b.link.href.replace(/^https:\/\/reach\.estherfundsfoundation\.org(?=\/)/, "") : "";
  return (
    <div className="ap-no" role="alert">
      <b>{lead}</b>
      {rest ? <span>{rest}</span> : null}
      {href && b.link ? <a className="sc-btn" href={href}>{b.link.label}</a> : null}
      <small>Need something EFF does cover? Choose it from the list instead.</small>
    </div>
  );
}
