"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { SiteFoot, SiteTop } from "../myreach/ui";
import { KEY, SUPABASE } from "../scholarships/lib";

export type Deal = {
  slug: string; brand: string; title: string; what: string; how: string | null; needs: string | null;
  category: string; kind: string; url: string; ends_on: string | null; closing_soon: boolean;
};
export type Data = { week: string; free_friday: Deal | null; deals: Deal[] };

const CATS: Array<[string, string, string]> = [
  ["all", "Everything", "✨"], ["money", "Money you're owed", "💸"], ["food", "Food", "🍔"], ["subscriptions", "Subscriptions", "🎧"],
  ["tech", "Tech & software", "💻"], ["clothes", "Clothes & shopping", "👟"], ["health", "Health", "🧘🏽"], ["learning", "Learning", "📚"],
];
const KIND: Record<string, string> = { free: "FREE", trial: "FREE TRIAL", half: "HALF PRICE", student_price: "STUDENT PRICE", money: "MONEY BACK" };

/* "What am I missing?": four private questions, answered on this phone only. */
const CHECKS: Array<{ id: string; q: string; slugs: string[]; when: boolean }> = [
  { id: "paid", q: "Did you (or a parent) pay tuition, fees or books this year?", slugs: ["irs-aotc", "irs-free-file"], when: true },
  { id: "work", q: "Do you work 20+ hours a week, have work-study, or care for a child?", slugs: ["usda-snap-students"], when: true },
  { id: "edu", q: "Do you have a school email address?", slugs: ["microsoft-365-education", "github-student-pack", "notion-education", "figma-education"], when: true },
  { id: "fafsa", q: "Have you filed the FAFSA for this school year?", slugs: ["studentaid-fafsa"], when: false },
];

const GOT = "reach-freebies-got";
const read = (): string[] => { try { return JSON.parse(localStorage.getItem(GOT) || "[]"); } catch { return []; } };

function tap(slug: string) {
  try {
    fetch(`${SUPABASE}/rest/v1/rpc/eff_deal_click`, {
      method: "POST", keepalive: true,
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_slug: slug }),
    }).catch(() => null);
  } catch { /* counting is optional */ }
}

/* A day that is n days before an ISO date, as an ISO date (the same on the server and in the browser). */
function before(iso: string, n: number) {
  const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}
const endsLabel = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
/* Remind me (14 Dec 2026): an offer with a last day opens REACH's reminder already filled in, two days early;
   a free trial opens it with the words written, and she picks the day it would charge. */
function remindHref(d: Deal) {
  if (d.ends_on) return `/remind?title=${encodeURIComponent(`Claim ${d.brand}: ${d.title}`.slice(0, 130))}&day=${before(d.ends_on, 2)}`;
  if (d.kind === "trial") return `/remind?q=${encodeURIComponent(`Cancel or keep my ${d.brand} free trial before it charges`)}`;
  return "";
}

function Card({ d, got, toggle, big, ends }: { d: Deal; got: boolean; toggle: () => void; big?: boolean; ends?: boolean }) {
  const remind = remindHref(d);
  return (
    <article className={`fb-card${big ? " big" : ""}${got ? " got" : ""}`}>
      <div className="fb-tags">
        <span className={`fb-kind k-${d.kind}`}>{KIND[d.kind] || d.kind}</span>
        {(ends || d.closing_soon) && d.ends_on ? <span className="fb-soon">Ends {endsLabel(d.ends_on)}</span> : null}
      </div>
      <p className="fb-brand">{d.brand}</p>
      <h3>{d.title}</h3>
      <p className="fb-what">{d.what}</p>
      {d.how ? <p className="fb-how"><b>How:</b> {d.how}</p> : null}
      {d.needs ? <p className="fb-needs">✔ {d.needs}</p> : null}
      <div className="fb-acts">
        <a className="sc-btn sm" href={d.url} target="_blank" rel="noopener noreferrer" onClick={() => tap(d.slug)}>Get it ↗</a>
        <button type="button" className={`sc-btn sm ghost${got ? " on" : ""}`} aria-pressed={got} onClick={toggle}>{got ? "✓ Got it" : "I got it"}</button>
        {remind && !got ? <Link className="fb-remind" href={remind}>⏰ Remind me</Link> : null}
      </div>
    </article>
  );
}

export default function Freebies({ data }: { data: Data | null }) {
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [got, setGot] = useState<string[]>([]);
  const [ans, setAns] = useState<Record<string, boolean | undefined>>({});
  const [copied, setCopied] = useState(false);
  useEffect(() => setGot(read()), []);

  const deals = useMemo(() => data?.deals ?? [], [data]);
  const toggle = (slug: string) => setGot((g) => {
    const next = g.includes(slug) ? g.filter((s) => s !== slug) : [...g, slug];
    try { localStorage.setItem(GOT, JSON.stringify(next)); } catch { /* fine */ }
    return next;
  });
  const shown = deals.filter((d) => (cat === "all" || d.category === cat)
    && (!q.trim() || `${d.brand} ${d.title} ${d.what}`.toLowerCase().includes(q.trim().toLowerCase())));
  const answered = CHECKS.filter((c) => ans[c.id] !== undefined).length;
  const missing = CHECKS.filter((c) => ans[c.id] === c.when).flatMap((c) => c.slugs)
    .map((s) => deals.find((d) => d.slug === s)).filter((d): d is Deal => Boolean(d));
  /* Closing soon: every offer with a last day in the next six weeks, soonest first. Measured from the week the
     server sent, so the server and the browser agree. */
  const closing = useMemo(() => {
    const from = data?.week || ""; if (!from) return [] as Deal[];
    const limit = before(from, -45);
    return deals.filter((d) => d.ends_on && d.ends_on <= limit).sort((a, b) => String(a.ends_on).localeCompare(String(b.ends_on)));
  }, [deals, data]);
  const ffRaw = data?.free_friday;
  const ff = ffRaw && !closing.some((c) => c.slug === ffRaw.slug) ? ffRaw : null;

  async function share() {
    const url = "https://reach.estherfundsfoundation.org/freebies";
    const text = "Free stuff students are owed, checked by EFF 💜";
    try { if (navigator.share) { await navigator.share({ title: "REACH Freebies", text, url }); return; } } catch { return; }
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { /* fine */ }
  }

  return (
    <div className="sc fb">
      <SiteTop on="/freebies" />
      <main>
        <section className="sc-hero"><div className="sc-wrap">
          <span className="sc-kick"><span className="dot" />Free stuff · checked by EFF</span>
          <h1>Free <em>stuff</em> you&rsquo;re owed.</h1>
          <p>Money back for college, free software, free trials and student prices. Every link goes straight to the brand&rsquo;s own page, and EFF checks them every morning.</p>
          <div className="sc-acts">
            <a className="sc-btn coral" href="#missing">What am I missing?</a>{" "}
            <button type="button" className="sc-btn ghost" onClick={share}>{copied ? "Link copied ✓" : "Send to a friend"}</button>
          </div>
          {got.length ? <p className="fb-tally">🎉 You&rsquo;ve claimed <b>{got.length}</b> freebie{got.length === 1 ? "" : "s"}. Keep going.</p> : null}
        </div></section>

        {closing.length ? (
          <section className="sc-wrap fb-closing" aria-label="Closing soon">
            <div className="fb-ff-label"><span>⏰ Closing soon</span><small>Claim {closing.length === 1 ? "this" : "these"} before the last day. After that {closing.length === 1 ? "it’s" : "they’re"} gone.</small></div>
            <div className="fb-grid">{closing.map((d) => <Card key={d.slug} d={d} ends big={closing.length === 1} got={got.includes(d.slug)} toggle={() => toggle(d.slug)} />)}</div>
          </section>
        ) : null}

        <aside className="sc-wrap fb-tip" aria-label="A tip for free trials">
          <div>
            <b>Free trial that asks for a card?</b>
            <span>Set a reminder 48 hours before it renews, or pay with a virtual card that has a $1 limit, so nothing bills you by surprise.</span>
          </div>
          <Link className="sc-btn sm ghost" href={`/remind?q=${encodeURIComponent("Cancel or keep my free trial before it charges")}`}>⏰ Remind me</Link>
        </aside>

        {ff ? (
          <section className="sc-wrap fb-ff" aria-label="Free Friday">
            <div className="fb-ff-label"><span>⭐ Free Friday</span><small>This week&rsquo;s pick. A new one every week.</small></div>
            <Card d={ff} big got={got.includes(ff.slug)} toggle={() => toggle(ff.slug)} />
          </section>
        ) : null}

        <section className="sc-wrap fb-missing" id="missing">
          <h2>What am I missing?</h2>
          <p className="fb-sub">Four quick questions. Your answers stay on this phone.</p>
          <div className="fb-qs">
            {CHECKS.map((c) => (
              <div key={c.id} className="fb-q">
                <span>{c.q}</span>
                <div>
                  <button type="button" className={ans[c.id] === true ? "on" : ""} onClick={() => setAns({ ...ans, [c.id]: true })}>Yes</button>
                  <button type="button" className={ans[c.id] === false ? "on" : ""} onClick={() => setAns({ ...ans, [c.id]: false })}>No</button>
                </div>
              </div>
            ))}
          </div>
          {answered ? (
            missing.length ? (
              <div className="fb-found">
                <p><b>You may be missing {missing.length} thing{missing.length === 1 ? "" : "s"}:</b></p>
                <div className="fb-grid">{missing.map((d) => <Card key={d.slug} d={d} got={got.includes(d.slug)} toggle={() => toggle(d.slug)} />)}</div>
              </div>
            ) : <p className="fb-sub">Nothing flagged from those answers. Scroll down: there&rsquo;s still free stuff for everyone.</p>
          ) : null}
        </section>

        <section className="sc-wrap fb-all">
          <h2>All freebies</h2>
          <div className="fb-chips" role="tablist" aria-label="Categories">
            {CATS.map(([k, label, icon]) => (
              <button key={k} type="button" role="tab" aria-selected={cat === k} className={cat === k ? "on" : ""} onClick={() => setCat(k)}>{icon} {label}</button>
            ))}
          </div>
          <label className="sc-field fb-search">Search
            <input type="search" placeholder="Spotify, textbooks, taxes…" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          {!data ? <p className="fb-sub">The freebies didn&rsquo;t load. Refresh in a moment.</p>
            : shown.length ? <div className="fb-grid">{shown.map((d) => <Card key={d.slug} d={d} got={got.includes(d.slug)} toggle={() => toggle(d.slug)} />)}</div>
              : <p className="fb-sub">Nothing matches that yet.</p>}
        </section>

        <section className="sc-wrap fb-more">
          <div className="fb-door"><b>Need money for school?</b><span>Scholarships, checked and sorted by deadline.</span><Link className="sc-btn sm" href="/scholarships">Find scholarships</Link></div>
          <div className="fb-door"><b>Be first to know</b><span>One email when the EFF Emergency Grant opens.</span><Link className="sc-btn sm" href="/notify">Get alerts</Link></div>
          <div className="fb-door"><b>In a tough spot?</b><span>Food, rent, a bill, a hold on your account.</span><Link className="sc-btn sm" href="/get-help">Get help</Link></div>
        </section>

        <p className="sc-wrap fb-note">EFF earns nothing from these links. Each offer is the brand&rsquo;s or agency&rsquo;s own, and they set the rules and prices, so read their page before you sign up. Set a reminder before any free trial ends. Never pay anyone to get a free government benefit or the FAFSA.</p>
      </main>
      <SiteFoot />
    </div>
  );
}
