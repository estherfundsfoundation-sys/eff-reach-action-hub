"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import { type College, type Stats2 } from "./lib";
import { ScopeBar } from "./Scope";
import { STATE_NAMES } from "./browse";
import { AMOUNTS, FIELD_OPTS, FOCUS, GPAS, LEVEL_SHORT, STATES, chipsFor, dirHref, moreCount, type Params, type Scope } from "./filters";

/* The finder (14 Dec 2026): everything a student uses to get around the directory, in one small panel that sits
   right above the results on a phone and beside them on a computer.
     - one search box
     - the three views (any student / my college / everything)
     - filters that apply the moment she picks them, no "Search" press and no trip back to the top of the page
     - every filter that is on as a chip she can take off with one tap
   Everything lives in the page's address, so Back works and any view can be shared. It still works as a plain form
   before the page's script has loaded: the Search button sends every field. */
function Sel({ name, label, value, on, onChange, children }: { name: string; label: string; value: string; on: boolean; onChange: (v: string) => void; children: ReactNode }) {
  return (
    <label className={`sc-sel${on ? " on" : ""}`}>
      <span>{label}</span>
      <select form="sc-find-form" name={name} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>{children}</select>
    </label>
  );
}

export function Finder({ p, scope, college, stats, home = true }: { p: Params; scope: Scope; college: College | null; stats: Stats2 | null; home?: boolean }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const sig = JSON.stringify(p);
  const [v, setV] = useState<Params>(p);
  useEffect(() => { setV(JSON.parse(sig) as Params); }, [sig]);
  /* Folded on a phone until she opens it (a filter that is on shows as a chip either way, and the button counts
     them); it stays open while she picks. On a computer every filter is always showing. */
  const [more, setMore] = useState(false);
  /* While the new list is on its way, the old one dims (see .sc-busy in scholarships.css). */
  useEffect(() => {
    document.documentElement.classList.toggle("sc-busy", busy);
    return () => document.documentElement.classList.remove("sc-busy");
  }, [busy]);

  const push = (next: Params, toResults = false) => {
    setV(next);
    const hash = toResults ? "results" : home ? "" : "search";
    start(() => router.push(dirHref(next, { page: undefined }, hash), hash ? undefined : { scroll: false }));
  };
  const pick = (k: keyof Params, val: string) => push({ ...v, [k]: val || undefined });
  const chips = chipsFor(p);
  const nMore = moreCount(v);
  const stay = home ? false : undefined;
  const off = (over: Partial<Params>) => dirHref(p, { ...over, page: undefined }, home ? "" : "search");
  const major = (v.major || "").toLowerCase();

  return (
    <div className={`sc-find${busy ? " busy" : ""}`}>
      <form id="sc-find-form" className="sc-find-q" role="search" aria-label="Search scholarships" action="/scholarships#results" method="get"
        onSubmit={(e) => { e.preventDefault(); push({ ...v, q: (v.q || "").trim() || undefined }, true); }}>
        {scope !== "open" ? <input type="hidden" name="scope" value={scope} /> : null}
        {scope === "college" && college ? <input type="hidden" name="college" value={String(college.unitid)} /> : null}
        <input name="q" type="search" enterKeyHint="search" autoComplete="off" value={v.q ?? ""} onChange={(e) => setV({ ...v, q: e.target.value })} placeholder="Search a name or keyword" aria-label="Search by name, sponsor or keyword" />
        <button className="sc-btn sm" type="submit">Search</button>
      </form>

      <ScopeBar p={p} scope={scope} college={college} stats={stats} home={home} />

      <div className="sc-find-fields">
      <div className="sc-find-row">
        <Sel name="level" label="I'm in" value={v.level ?? "all"} on={Boolean(v.level && v.level !== "all")} onChange={(x) => pick("level", x === "all" ? "" : x)}>
          <option value="all">Any level</option>
          {Object.entries(LEVEL_SHORT).map(([val, label]) => <option key={val} value={val}>{label}</option>)}
        </Sel>
        <Sel name="deadline" label="Deadline" value={v.deadline ?? "upcoming"} on={Boolean(v.deadline && v.deadline !== "upcoming")} onChange={(x) => pick("deadline", x === "upcoming" ? "" : x)}>
          <option value="upcoming">Still open</option>
          <option value="soon">Next 30 days</option>
          <option value="rolling">Apply anytime</option>
        </Sel>
        <Sel name="state" label="I live in" value={v.state ?? ""} on={Boolean(v.state)} onChange={(x) => pick("state", x)}>
          <option value="">Any state</option>
          {STATES.map((s) => <option key={s} value={s}>{STATE_NAMES[s]}</option>)}
        </Sel>
        <button type="button" className={`sc-find-morebtn${nMore ? " on" : ""}`} aria-expanded={more} aria-controls="sc-find-more" onClick={() => setMore((x) => !x)}>
          {more ? "Fewer filters" : "More filters"}{nMore ? <b>{nMore}</b> : null}
        </button>
      </div>

      <div id="sc-find-more" className={`sc-find-more${more ? " open" : ""}`}>
        <Sel name="focus" label="Made for" value={v.focus ?? ""} on={Boolean(v.focus)} onChange={(x) => pick("focus", x)}>
          <option value="">Made for anyone</option>
          {FOCUS.map(([val, label]) => <option key={val} value={val}>{label}</option>)}
        </Sel>
        <Sel name="major" label="What I study" value={major} on={Boolean(v.major)} onChange={(x) => pick("major", x)}>
          <option value="">Any field</option>
          {FIELD_OPTS.map(([val, label]) => <option key={val} value={val}>{label}</option>)}
          {major && !FIELD_OPTS.some(([val]) => val === major) ? <option value={major}>{v.major}</option> : null}
        </Sel>
        <Sel name="amount" label="At least" value={v.amount ?? ""} on={Boolean(v.amount)} onChange={(x) => pick("amount", x)}>
          <option value="">Any amount</option>
          {AMOUNTS.map(([val, label]) => <option key={val} value={val}>{label} or more</option>)}
          {v.amount && !AMOUNTS.some(([val]) => val === v.amount) ? <option value={v.amount}>${v.amount} or more</option> : null}
        </Sel>
        <Sel name="gpa" label="My GPA" value={v.gpa ?? ""} on={Boolean(v.gpa)} onChange={(x) => pick("gpa", x)}>
          <option value="">Any GPA</option>
          {GPAS.map((g) => <option key={g} value={g}>My GPA is {g}</option>)}
          {v.gpa && !GPAS.includes(v.gpa) ? <option value={v.gpa}>My GPA is {v.gpa}</option> : null}
        </Sel>
        <Sel name="sort" label="Order" value={v.sort ?? "deadline"} on={Boolean(v.sort && v.sort !== "deadline")} onChange={(x) => pick("sort", x === "deadline" ? "" : x)}>
          <option value="deadline">Closing first</option>
          <option value="amount">Biggest first</option>
        </Sel>
        <label className={`sc-tog${v.checked === "1" ? " on" : ""}`}>
          <input form="sc-find-form" type="checkbox" name="checked" value="1" checked={v.checked === "1"} onChange={(e) => pick("checked", e.target.checked ? "1" : "")} />
          Only ones EFF checked on the provider&rsquo;s own page
        </label>
      </div>

      </div>

      <a className="sc-find-jump" href="#browse">Browse by list ↓</a>

      {chips.length ? (
        <div className="sc-on" aria-label="Filters that are on">
          {chips.map((c) => <Link key={c.key} className="x" scroll={stay} href={off({ [c.key]: undefined })} aria-label={`Take off ${c.label}`}>{c.label}</Link>)}
          {chips.length > 1 ? <Link className="clear" scroll={stay} href={dirHref({ scope: p.scope, college: p.college }, {}, home ? "" : "search")}>Clear all</Link> : null}
        </div>
      ) : null}
    </div>
  );
}
