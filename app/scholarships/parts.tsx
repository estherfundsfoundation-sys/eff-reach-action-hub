"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { readSaved, writeSaved } from "./lib";
import { SiteTop, SiteFoot } from "../myreach/ui";

/* Shared pieces for REACH Scholarships: the top bar and the save heart. */

export const SCH_TABS = [
  { href: "/scholarships", label: "All scholarships" },
  { href: "/scholarships/match", label: "Match me" },
  { href: "/scholarships/saved", label: "Saved" },
  { href: "/scholarships#browse", label: "Browse lists" },
  { href: "/apply-with-me", label: "Apply With Me" },
  { href: "/apply-with-me/college", label: "Apply to college" },
  { href: "/scholarships/recipients", label: "Past recipients" },
  { href: "/scholarships/toolkits", label: "Toolkits" },
  { href: "https://my.estherfundsfoundation.org/kit/pell", label: "Protect my Pell" },
];

export function Top({ on }: { on: string }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const up = () => setCount(readSaved().length);
    up(); window.addEventListener("reach-saved", up); window.addEventListener("storage", up);
    return () => { window.removeEventListener("reach-saved", up); window.removeEventListener("storage", up); };
  }, []);
  return (
    <>
      <SiteTop on="/scholarships" />
      <nav className="sc-sub" aria-label="Scholarships">
        <div className="sc-wrap">
          {SCH_TABS.map((t) => (
            <Link key={t.href} href={t.href} className={on === t.href ? "on" : ""} aria-current={on === t.href ? "page" : undefined}>
              {t.label}{t.href === "/scholarships/saved" && count ? ` (${count})` : ""}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}

/* `icon`: the heart alone, for the directory's compact cards (it carries its own spoken label). */
export function SaveButton({ slug, compact = false, icon = false }: { slug: string; compact?: boolean; icon?: boolean }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const up = () => setOn(readSaved().includes(slug));
    up(); window.addEventListener("reach-saved", up);
    return () => window.removeEventListener("reach-saved", up);
  }, [slug]);
  const label = on ? "Saved to this phone. Tap to take it off your list." : "Save to my list";
  return (
    <button type="button" className={`sc-save${icon ? " icon" : ""}${on ? " on" : ""}`} aria-pressed={on} aria-label={icon ? label : undefined} title={icon ? label : undefined}
      onClick={() => { const cur = readSaved(); writeSaved(on ? cur.filter((s) => s !== slug) : [slug, ...cur.filter((s) => s !== slug)]); }}>
      <span aria-hidden="true">{on ? "♥" : "♡"}</span>{icon ? null : compact ? (on ? "Saved" : "Save") : on ? "Saved to this phone" : "Save it"}
    </button>
  );
}

export function Foot() {
  return (<>
    <footer className="sc-foot">
      <div className="sc-wrap">
        <p><b>How this list works.</b> Every morning REACH reads scholarship listings from providers&rsquo; own pages, open data and colleges&rsquo; own scholarship portals, checks that the links still work, and closes listings once their deadline passes. These scholarships are run by other organizations: EFF doesn&rsquo;t choose winners or see your application, and never charges you anything. Always check the provider&rsquo;s page. <b>Never pay to apply.</b></p>
        <p>Saved scholarships and quiz answers stay on this device. Nothing is sent to EFF.</p>
      </div>
    </footer>
    <SiteFoot />
  </>);
}
