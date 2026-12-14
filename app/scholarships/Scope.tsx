"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { readCollege, writeCollege, type College, type Stats2 } from "./lib";
import { CollegePick } from "./CollegePick";
import { dirHref, type Params, type Scope } from "./filters";

/* The directory's three views (14 Dec 2026). Most listings are scholarships only one college's students can get,
   so the directory opens on the ones any student can apply to; "At my college" shows a single college's own
   (the student picks it from all 6,072, and the pick is remembered on this phone); "Everything" is the whole
   directory, as before. Search always looks through everything.
   Changing the view keeps whatever she searched for and every filter she has on (it used to wipe them). */
export function ScopeBar({ p, scope, college, stats, home = true }: { p: Params; scope: Scope; college: College | null; stats: Stats2 | null; home?: boolean }) {
  const router = useRouter();
  const [mine, setMine] = useState<College | null>(null);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    if (scope === "college" && college) { writeCollege(college); setMine(college); }
    else setMine(readCollege());
  }, [scope, college]);

  /* On the directory itself a view change stays where she is on the page; from a browse list it lands on the finder. */
  const hash = home ? "" : "search";
  const stay = home ? false : undefined;
  const to = (over: Partial<Params>) => dirHref(p, { ...over, page: undefined }, hash);
  const at = (c: College) => to({ scope: "college", college: String(c.unitid) });
  const go = (c: College) => router.push(at(c), home ? { scroll: false } : undefined);
  const shown = scope === "college" ? college : mine;

  return (
    <>
      <nav className="sc-scope" aria-label="Which scholarships">
        <Link scroll={stay} href={to({ scope: undefined, college: undefined })} className={scope === "open" ? "on" : ""} aria-current={scope === "open" ? "page" : undefined} title="Scholarships open to any student">
          <span>Any student</span>{stats ? <i>{stats.open.toLocaleString()}</i> : null}
        </Link>
        {shown ? (
          <Link scroll={stay} href={at(shown)} className={scope === "college" ? "on" : ""} aria-current={scope === "college" ? "page" : undefined} title={`Only for students at ${shown.name}`}><span>At {shown.name}</span></Link>
        ) : (
          <button type="button" className={picking ? "on" : ""} aria-expanded={picking} onClick={() => setPicking((v) => !v)}><span>At my college</span></button>
        )}
        <Link scroll={stay} href={to({ scope: "all", college: undefined })} className={scope === "all" ? "on" : ""} aria-current={scope === "all" ? "page" : undefined} title="Every scholarship, college ones included">
          <span>Everything</span>{stats ? <i>{stats.current.toLocaleString()}</i> : null}
        </Link>
      </nav>
      {scope === "college" && college ? (
        <div className="sc-scope-pick">
          <CollegePick value={college} onChange={(c) => { if (c) go(c); else { setMine(null); router.push(to({ scope: undefined, college: undefined }), home ? { scroll: false } : undefined); } }} label="Showing scholarships only for students at" />
        </div>
      ) : picking && !shown ? (
        <div className="sc-scope-pick">
          <CollegePick value={null} onChange={(c) => { if (c) go(c); }} label="Which college?" hint={stats ? `${stats.campus.toLocaleString()} scholarships here are only for students at one of ${stats.colleges.toLocaleString()} colleges. Pick yours to see its own.` : undefined} />
        </div>
      ) : shown && scope !== "college" ? (
        <p className="sc-small sc-scope-note">Not at {shown.name}? <button type="button" onClick={() => { writeCollege(null); setMine(null); setPicking(true); }}>Pick a different college</button></p>
      ) : null}
    </>
  );
}
