"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { SiteTop, SiteFoot } from "../myreach/ui";
import { CATS, GROUPS, ORDER, STAGES, WHO, report, track, type LibItem } from "../content/library";
import { useLibrary } from "../content/useLibrary";

/* Every REACH resource on one page, from the REACH Library (MyEFF's eff_reach_items, checked every morning).
   Rebuilt 2 Dec 2026 (Shayna: "we need solid tools ... the best of the best coding and design"): EFF's own tools lead
   with what each one does and what it is built on; every row says what it is (a tool EFF built, a guide, an official
   source with its site named); sections open on their best five; searching or filtering shows every match. */
const short: Record<string, string> = { student: "Student", family: "Family", school: "High school staff", college: "College staff", community: "Church or nonprofit" };
const KIND: Record<string, { label: string; cls: string }> = {
  Tool: { label: "Tool built by EFF", cls: "tool" }, Now: { label: "Start here", cls: "now" }, Guide: { label: "Guide", cls: "guide" },
  EFF: { label: "From EFF", cls: "eff" }, Official: { label: "Official source", cls: "off" },
};
const RANK: Record<string, number> = { Now: 0, Tool: 1, Guide: 2, EFF: 3, Official: 4 };
/* The flagship row: what the tool does, and what it stands on. Keys are REACH Library keys. */
const FLAG: { key: string; does: string; proof: string; glyph: string }[] = [
  { key: "reach-emergency-make-a-plan", does: "Five questions, then a step-by-step plan for tonight.", proof: "Private: nothing about you is stored", glyph: "✦" },
  { key: "hold-up-know-what-you-owe", does: "Paste your student account and see what you really owe.", proof: "Runs on your phone; nothing is sent", glyph: "$" },
  { key: "my-college", does: "Your college's emergency money, food, counseling and aid help.", proof: "6,072 colleges, every listing sourced", glyph: "◉" },
  { key: "before-you-withdraw", does: "See what withdrawing would cost you before you sign anything.", proof: "Built on the federal refund rule, 34 CFR 668.22", glyph: "↻" },
  { key: "plus-denied", does: "A denied Parent PLUS Loan can unlock $4,000 to $5,000 in your name.", proof: "Source: Federal Student Aid", glyph: "➜" },
  { key: "benefits-check", does: "Find SNAP, health coverage and phone help you may qualify for.", proof: "Uses this year's federal guidelines", glyph: "◆" },
  { key: "match-me-in-2-minutes", does: "Scholarships you actually qualify for, with the reasons why.", proof: "Only checked, open scholarships", glyph: "★" },
  { key: "eff-interview-coach", does: "Practice a real interview out loud and get scored.", proof: "56 professions, free, no sign-up", glyph: "↗" },
];
const site = (href: string) => { try { return new URL(href).hostname.replace(/^www\./, ""); } catch { return ""; } };

function Row({ i }: { i: LibItem }) {
  const [ask, setAsk] = useState(false);
  const [sent, setSent] = useState(false);
  const ext = i.href.startsWith("http") && !/estherfundsfoundation\.org/.test(i.href);
  const k = KIND[i.tag] || { label: i.tag, cls: "eff" };
  const send = (reason: string) => { setSent(true); setAsk(false); report(i.key, reason).catch(() => {}); };
  return (
    <li className="ra-row">
      <a className="ra-open" href={i.href} target={ext ? "_blank" : undefined} rel={ext ? "noopener noreferrer" : undefined} onClick={() => track(i.key)}>
        <span className={`ra-kind ${k.cls}`}>{k.label}{ext ? <i> · {site(i.href)} ↗</i> : null}</span>
        <b>{i.title}</b>
        <span className="ra-text">{i.text}</span>
      </a>
      <div className="ra-side">
        {sent ? <small>Thank you. EFF will look.</small> : ask ? (
          <span className="ra-ask">
            <button type="button" onClick={() => send("broken")}>Link broken</button>
            <button type="button" onClick={() => send("outdated")}>Out of date</button>
            <button type="button" onClick={() => send("not_for_me")}>Not for me</button>
          </span>
        ) : <button type="button" className="ra-flag" onClick={() => setAsk(true)} aria-label={`Report a problem with ${i.title}`}>Report</button>}
      </div>
    </li>
  );
}

export default function AllResources() {
  const { items } = useLibrary();
  const [q, setQ] = useState("");
  useEffect(() => { const v = new URLSearchParams(window.location.search).get("q"); if (v) setQ(v); }, []);
  const [who, setWho] = useState("");
  const [stage, setStage] = useState("");
  const [group, setGroup] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const filtering = !!(q.trim() || who || stage || group);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = items.filter((i) => (!who || i.who.includes(who)) && (!stage || i.stages.includes(stage)) && (!group || i.groups.includes(group))
      && (!s || `${i.title} ${i.text}`.toLowerCase().includes(s)));
    const by = (a: LibItem, b: LibItem) => (Number(b.featured) - Number(a.featured)) || ((RANK[a.tag] ?? 5) - (RANK[b.tag] ?? 5)) || a.title.localeCompare(b.title);
    return ORDER.map((c) => ({ c, list: list.filter((i) => i.cat === c).sort(by) })).filter((g) => g.list.length);
  }, [items, q, who, stage, group]);
  const count = shown.reduce((n, g) => n + g.list.length, 0);
  const tools = items.filter((i) => i.tag === "Tool" || i.tag === "Now").length;
  const official = items.filter((i) => i.tag === "Official").length;
  const flags = FLAG.map((f) => ({ f, i: items.find((x) => x.key === f.key) })).filter((x): x is { f: (typeof FLAG)[number]; i: LibItem } => !!x.i);
  const clear = () => { setQ(""); setWho(""); setStage(""); setGroup(""); };

  return (
    <main className="sc rh rs ra">
      <SiteTop on="/resources" />
      <section className="ra-hero">
        <div className="sc-wrap">
          <span className="sc-kick"><span className="dot" aria-hidden="true" />The REACH Library</span>
          <h1>Real tools. <em>Real sources.</em></h1>
          <p className="ra-lede">Everything a student needs to stay in college, built or checked by Esther Funds Foundation. Not sure where to begin? <Link href="/start">Answer three questions and get your own plan.</Link></p>
          <label className="ra-search"><span className="ra-sr">Search the library</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search: rent, FAFSA, hold, DACA, résumé…" />
            {q ? <button type="button" onClick={() => setQ("")} aria-label="Clear search">✕</button> : null}
          </label>
          <ul className="ra-trust">
            <li><b>{tools || 53}</b> tools built by EFF</li>
            <li><b>{official || 94}</b> official sources, labeled</li>
            <li><b>Every link</b> checked each morning</li>
            <li><b>Nothing</b> about you is stored</li>
          </ul>
        </div>
      </section>

      {!filtering && flags.length ? (
        <section className="sc-wrap ra-flagship" aria-labelledby="ra-flag-h">
          <h2 id="ra-flag-h">Start with these</h2>
          <p className="ra-sub">Tools EFF built and tested. Free, no sign-up, and they work on your phone.</p>
          <div className="ra-tiles">
            {flags.map(({ f, i }) => (
              <a key={f.key} className="ra-tile" href={i.href} onClick={() => track(i.key)} style={{ ["--hue" as string]: CATS[i.cat]?.hue || "#b799e3" }}>
                <span className="ra-glyph" aria-hidden="true">{f.glyph}</span>
                <b>{i.title}</b>
                <span className="ra-does">{f.does}</span>
                <span className="ra-proof">✓ {f.proof}</span>
              </a>
            ))}
          </div>
        </section>
      ) : null}

      <div className="ra-bar">
        <div className="sc-wrap">
          <nav className="ra-nav" aria-label="Sections">
            {shown.map((g) => <a key={g.c} href={`#${g.c}`}><span style={{ background: CATS[g.c].hue }} aria-hidden="true" />{CATS[g.c].title}<i>{g.list.length}</i></a>)}
          </nav>
        </div>
      </div>

      <div className="sc-wrap ra-body">
        <div className="ra-filters">
          <div className="ra-who" role="group" aria-label="Who are you?">
            <button type="button" className={!who ? "on" : ""} onClick={() => setWho("")}>Everyone</button>
            {WHO.map((w) => <button key={w.key} type="button" className={who === w.key ? "on" : ""} onClick={() => setWho(who === w.key ? "" : w.key)}>{short[w.key]}</button>)}
          </div>
          <div className="ra-sel">
            <label><span className="ra-sr">Stage</span><select value={stage} onChange={(e) => setStage(e.target.value)}><option value="">Any stage</option>{STAGES.map((s) => <option key={s.key} value={s.key}>{s.title}</option>)}</select></label>
            <label><span className="ra-sr">Made for</span><select value={group} onChange={(e) => setGroup(e.target.value)}><option value="">Made for everyone</option>{GROUPS.map((g) => <option key={g.key} value={g.key}>{g.title}</option>)}</select></label>
          </div>
          {filtering ? <p className="ra-count"><b>{count}</b> {count === 1 ? "match" : "matches"} <button type="button" onClick={clear}>Clear filters</button></p> : null}
        </div>

        {!count ? <div className="sc-empty"><h2>Nothing matches that yet.</h2><p>Try fewer filters, or <a href="https://my.estherfundsfoundation.org/lighthouse">ask a real person at EFF</a>.</p></div> : null}
        {shown.map((g) => {
          const all = filtering || open[g.c] || g.list.length <= 6;
          const list = all ? g.list : g.list.slice(0, 5);
          return (
            <section key={g.c} id={g.c} className="ra-sec" style={{ ["--hue" as string]: CATS[g.c].hue }}>
              <header><span aria-hidden="true">{CATS[g.c].glyph}</span><div><h2>{CATS[g.c].title}</h2><p>{CATS[g.c].line}</p></div><em>{g.list.length}</em></header>
              <ul className="ra-list">{list.map((i) => <Row key={i.key} i={i} />)}</ul>
              {!all ? <button type="button" className="ra-more" onClick={() => setOpen((o) => ({ ...o, [g.c]: true }))}>Show all {g.list.length} in {CATS[g.c].title} ↓</button> : null}
            </section>
          );
        })}

        <section className="ra-std">
          <h2>How a resource earns its place here</h2>
          <ol>
            <li><b>A person chose it.</b> Every resource was added by EFF, with where it came from on record.</li>
            <li><b>Official sources are labeled.</b> You always see the site you are going to before you tap.</li>
            <li><b>Links are opened every morning.</b> One that stops working is taken down.</li>
            <li><b>You can report it.</b> Tap Report on anything that is wrong and EFF looks at it.</li>
          </ol>
        </section>

        <section className="rs-more">
          <h2>Toolkits for everyone in a student&rsquo;s corner</h2>
          <p>Families, high schools, colleges, churches and nonprofits: steps, checklists and words to copy.</p>
          <div className="rs-acts">{WHO.filter((w) => w.key !== "student").map((w, n) => <Link key={w.key} className={`sc-btn ${n ? "ghost" : "coral"}`} href={w.href}>{short[w.key]}</Link>)}</div>
        </section>
      </div>
      <SiteFoot />
    </main>
  );
}
