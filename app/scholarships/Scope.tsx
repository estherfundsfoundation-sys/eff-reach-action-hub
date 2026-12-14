"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { readCollege, writeCollege, type College, type Stats2 } from "./lib";
import { CollegePick } from "./CollegePick";

/* The directory's three views (14 Dec 2026). Most listings are scholarships only one college's students can get,
   so the directory opens on the ones any student can apply to; "At my college" shows a single college's own
   (the student picks it from all 6,072, and the pick is remembered on this phone); "Everything" is the whole
   directory, as before. Search always looks through everything. */
export function ScopeBar({ scope, college, stats }: { scope: "open" | "college" | "all"; college: College | null; stats: Stats2 | null }) {
  const router = useRouter();
  const [mine, setMine] = useState<College | null>(null);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    if (scope === "college" && college) { writeCollege(college); setMine(college); }
    else setMine(readCollege());
  }, [scope, college]);

  const go = (c: College) => router.push(`/scholarships?scope=college&college=${c.unitid}#search`);
  const shown = scope === "college" ? college : mine;

  return (
    <>
      <nav className="sc-scope" aria-label="Which scholarships">
        <Link href="/scholarships#search" className={scope === "open" ? "on" : ""} aria-current={scope === "open" ? "page" : undefined}>Open to any student{stats ? <i>{stats.open.toLocaleString()}</i> : null}</Link>
        {shown ? (
          <Link href={`/scholarships?scope=college&college=${shown.unitid}#search`} className={scope === "college" ? "on" : ""} aria-current={scope === "college" ? "page" : undefined}>At {shown.name}</Link>
        ) : (
          <button type="button" className={picking ? "on" : ""} aria-expanded={picking} onClick={() => setPicking((v) => !v)}>At my college</button>
        )}
        <Link href="/scholarships?scope=all#search" className={scope === "all" ? "on" : ""} aria-current={scope === "all" ? "page" : undefined}>Everything{stats ? <i>{stats.current.toLocaleString()}</i> : null}</Link>
      </nav>
      {scope === "college" && college ? (
        <div className="sc-scope-pick">
          <CollegePick value={college} onChange={(c) => { if (c) go(c); else { setMine(null); router.push("/scholarships#search"); } }} label="Showing scholarships only for students at" />
        </div>
      ) : picking && !shown ? (
        <div className="sc-scope-pick">
          <CollegePick value={null} onChange={(c) => { if (c) go(c); }} label="Which college?" hint={stats ? `${stats.campus.toLocaleString()} scholarships here are only for students at one of ${stats.colleges.toLocaleString()} colleges. Pick yours to see its own.` : undefined} />
        </div>
      ) : shown && scope !== "college" ? (
        <p className="sc-small" style={{ margin: "0 0 12px" }}>Not at {shown.name}? <button type="button" onClick={() => { writeCollege(null); setMine(null); setPicking(true); }} style={{ background: "none", border: 0, padding: 0, color: "var(--p)", font: "inherit", fontWeight: 700, textDecoration: "underline", cursor: "pointer" }}>Pick a different college</button></p>
      ) : null}
    </>
  );
}
