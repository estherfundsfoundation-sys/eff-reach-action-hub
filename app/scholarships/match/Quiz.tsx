"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LEVELS, dueLabel, urgent, rpc, checkedOn, downloadIcs, isRead, hasAmount, amountParts, amountRest, readCollege, readSaved, writeSaved, type Card, type College } from "../lib";
import { CardAmount } from "../amount";
import { deepProfile, type Match, type Profile } from "../match";
import { STATE_NAMES } from "../browse";
import { Top, SaveButton, Foot } from "../parts";
import { CollegePick } from "../CollegePick";
import { count as tally } from "../../Count";

/* "Match me" (rebuilt 14 Dec 2026). A few questions, then a short list to act on, not a wall to read:
   (1) FAFSA first; (2) "Start with these": the five best fits, each with why it fits, the date, and one tap into
   Apply With Me; (3) scholarships only her own college's students can get (she picks the college from all 6,072);
   (4) her state's own aid; (5) national ones for students like her; (6) close calls; (7) the wider list, marked as
   not checked. A scholarship at a college she doesn't attend is never shown, and a link REACH's reader found with
   no facts yet is listed as a lead, never counted as a match. MyEFF's eff_sch_match2 does the matching for one
   request and keeps only counts; answers stay in this browser (localStorage reach-match-profile). */
type DeepHit = Card & { why?: string[]; check?: string[]; missing?: string[]; part?: "college" | "state" | "open" };
type Lead = { title: string; slug: string };
type DeepRes = {
  top: DeepHit[]; fits: DeepHit[]; fits_total: number; state_aid: DeepHit[]; state_total: number; near: DeepHit[]; checked: number;
  state: string | null; state_leads: Lead[];
  college: { unitid: number; name: string; state: string | null; hbcu: boolean; items: DeepHit[]; total: number; leads: Lead[]; portal: number; guide: boolean } | null;
};
const EMPTY: DeepRes = { top: [], fits: [], fits_total: 0, state_aid: [], state_total: 0, near: [], checked: 0, state: null, state_leads: [], college: null };
const count = (k: string) => { rpc("eff_sch_count", { p_kind: k }, 0).catch(() => {}); };
const KEY = "reach-match-profile";
const STATES = "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY PR".split(" ");
const GPA = [{ v: "3.5-4.0", l: "3.5 – 4.0" }, { v: "3.0-3.49", l: "3.0 – 3.49" }, { v: "2.5-2.99", l: "2.5 – 2.99" }, { v: "2.0-2.49", l: "2.0 – 2.49" }, { v: "below-2.0", l: "Under 2.0" }];
const ME = [
  { v: "first-generation", l: "First in my family in college" }, { v: "black-african-american", l: "Black / African American" },
  { v: "hispanic-latino", l: "Hispanic / Latino" }, { v: "native-indigenous", l: "Native / Indigenous" }, { v: "aapi", l: "Asian American / Pacific Islander" },
  { v: "women", l: "Woman" }, { v: "hbcu", l: "At an HBCU" }, { v: "community-college", l: "At a community college" },
  { v: "parenting-student", l: "I'm a parent" }, { v: "veteran-military", l: "Veteran / military family" }, { v: "disability", l: "Living with a disability" },
  { v: "lgbtq", l: "LGBTQ+" }, { v: "immigrant", l: "Immigrant / DACA / Dreamer" }, { v: "foster", l: "Foster care" },
];
type More = { fafsa?: string; citizenship?: string; enrollment?: string; need?: string };
const MORE_KEY = "reach-match-more";
const plain = (w: string[] | undefined) => (w ?? []).map((x) => x.replace(/\s*✓$/, ""));
/* What a checked record says you get, for the "start with these" list: the money at the start of the provider's line
   in the heavy type, the rest of that line small beneath it (amountParts in lib.ts). */
function TodoAmount({ c }: { c: Card }) {
  if (!hasAmount(c.amount)) return <p className="sc-todo-amt long">Amount is on their page</p>;
  const p = amountParts(c.amount);
  if (!p.head) return <p className="sc-todo-amt long">{amountRest(p.rest, 110)}</p>;
  return (<>
    <p className={`sc-todo-amt${p.size === "big" ? "" : " mid"}`}>{p.head}</p>
    {p.rest ? <p className="sc-todo-amt long rest">{amountRest(p.rest, 110)}</p> : null}
  </>);
}

export default function Quiz() {
  const [p, setP] = useState<Profile>({ identity: [] });
  const [college, setCollege] = useState<College | null>(null);
  const [res, setRes] = useState<{ matches: Match[]; considered: number } | null>(null);
  const [deep, setDeep] = useState<DeepRes | null>(null);
  const [m, setM] = useState<More>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    let cur: Profile = { identity: [] };
    try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); if (v && typeof v === "object") cur = { identity: [], ...v }; } catch { /* none */ }
    try { const v = JSON.parse(localStorage.getItem(MORE_KEY) || "null"); if (v && typeof v === "object") setM(v); } catch { /* none */ }
    const c = readCollege();
    if (c) { setCollege(c); cur = { ...cur, unitid: c.unitid, school: c.name, state: cur.state || c.state || null }; }
    else cur = { ...cur, unitid: null };
    setP(cur);
  }, []);
  const set = (patch: Partial<Profile>) => setP((cur) => ({ ...cur, ...patch }));
  const toggle = (v: string) => set({ identity: (p.identity ?? []).includes(v) ? (p.identity ?? []).filter((x) => x !== v) : [...(p.identity ?? []), v] });
  const pick = (c: College | null) => { setCollege(c); setP((cur) => ({ ...cur, unitid: c?.unitid ?? null, school: c?.name ?? null, state: cur.state || c?.state || null })); };

  async function go() {
    if (!p.level) { setErr("Pick where you are in school first."); return; }
    setErr(""); setBusy(true); setRes(null);
    try { localStorage.setItem(KEY, JSON.stringify(p)); localStorage.setItem(MORE_KEY, JSON.stringify(m)); } catch { /* private mode */ }
    fetch("/api/scholarships/match", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) })
      .then(async (r) => { const j = await r.json(); if (r.ok) setRes(j); }).catch(() => { /* the checked list still stands */ });
    try {
      const d = await rpc<DeepRes>("eff_sch_match2", { p: deepProfile(p, m) }, 0);
      setDeep({ ...EMPTY, ...d });
      tally("scholarships-match");
    } catch { setDeep(EMPTY); setErr("The checked list didn't load. Try again in a minute."); }
    setBusy(false);
    setTimeout(() => document.getElementById("matches")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }
  function clear() {
    try { localStorage.removeItem(KEY); localStorage.removeItem(MORE_KEY); } catch { /* */ }
    setP({ identity: [], unitid: college?.unitid ?? null, school: college?.name ?? null }); setM({}); setRes(null); setDeep(null);
  }

  return (
    <main className="sc">
      <Top on="/scholarships/match" />
      <div className="sc-wrap">
        <div className="sc-quiz">
          <span className="sc-kick">Two minutes · stays on your phone</span>
          <h1 style={{ margin: "10px 0 8px", font: "900 clamp(38px,8vw,72px)/.98 var(--rx-head)", letterSpacing: "-.03em", color: "var(--p)" }}>Find the ones meant for you.</h1>
          <p style={{ fontSize: 18, lineHeight: 1.5, color: "var(--i2)", margin: 0 }}>Answer what you want; skip what you don&rsquo;t. You&rsquo;ll get a short list to start on today: only scholarships you can really get, each with the reason why.</p>

          <section className="sc-step">
            <h2>First: have you filled out the FAFSA for next year?</h2>
            <p className="sc-small" style={{ margin: 0 }}>It comes before any scholarship. It&rsquo;s how you get a Pell Grant, state aid and most college aid, and you never pay it back.</p>
            <div className="sc-pills">
              {[["filed", "Yes, it's done"], ["not_yet", "Not yet"], ["unsure", "Not sure what that is"]].map(([v, l]) => <button type="button" key={v} className={`sc-pill${m.fafsa === v ? " on" : ""}`} aria-pressed={m.fafsa === v} onClick={() => setM({ ...m, fafsa: v })}>{l}</button>)}
            </div>
          </section>

          <section className="sc-step">
            <h2>Where are you in school?</h2>
            <div className="sc-pills" role="group" aria-label="Level">
              {LEVELS.map((l) => <button type="button" key={l.v} className={`sc-pill${p.level === l.v ? " on" : ""}`} aria-pressed={p.level === l.v} onClick={() => set({ level: l.v })}>{l.label}</button>)}
            </div>
          </section>

          <section className="sc-step">
            <h2>{p.level === "high school" ? "Which college are you headed to?" : "Which college?"}</h2>
            <p className="sc-small" style={{ margin: "0 0 10px" }}>Many scholarships are only for students at one college. Pick yours and REACH shows you those, and leaves out every other college&rsquo;s.</p>
            <CollegePick value={college} onChange={pick} label={p.level === "high school" ? "The college you plan to attend" : "Your college"} hint={p.level === "high school" ? "Not sure yet? Skip it. You can come back." : undefined} />
          </section>

          <section className="sc-step">
            <h2>Where do you live, and what do you study?</h2>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 10 }}>
              <label className="sc-field">Home state<select value={p.state ?? ""} onChange={(e) => set({ state: e.target.value || null })}><option value="">Skip</option>{STATES.map((s) => <option key={s}>{s}</option>)}</select></label>
              <label className="sc-field grow">Major or what you want to study (optional)<input value={p.field ?? ""} onChange={(e) => set({ field: e.target.value || null })} placeholder="e.g. nursing" /></label>
            </div>
            <p className="sc-small" style={{ margin: "8px 0 0" }}>Your state&rsquo;s own grants go by where you live, so pick the state you&rsquo;re a resident of.</p>
          </section>

          <section className="sc-step">
            <h2>Your GPA (optional)</h2>
            <div className="sc-pills">
              {GPA.map((g) => <button type="button" key={g.v} className={`sc-pill${p.gpa === g.v ? " on" : ""}`} aria-pressed={p.gpa === g.v} onClick={() => set({ gpa: p.gpa === g.v ? null : g.v })}>{g.l}</button>)}
            </div>
          </section>

          <section className="sc-step">
            <h2>A few rules scholarships check (optional)</h2>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 10 }}>
              <label className="sc-field">Citizenship<select value={m.citizenship ?? ""} onChange={(e) => setM({ ...m, citizenship: e.target.value || undefined })}><option value="">Skip</option><option value="citizen">U.S. citizen</option><option value="permanent_resident">Permanent resident</option><option value="daca">DACA / undocumented</option><option value="international">International student</option></select></label>
              <label className="sc-field">In school<select value={m.enrollment ?? ""} onChange={(e) => setM({ ...m, enrollment: e.target.value || undefined })}><option value="">Skip</option><option value="full_time">Full-time</option><option value="part_time">Part-time</option></select></label>
              <label className="sc-field">Money is tight / Pell-eligible<select value={m.need ?? ""} onChange={(e) => setM({ ...m, need: e.target.value || undefined })}><option value="">Skip</option><option value="yes">Yes</option><option value="no">No</option><option value="unsure">Not sure</option></select></label>
            </div>
            <p className="sc-small">Only used to sort, right now, on this page. EFF never keeps or sells your answers.</p>
          </section>

          <section className="sc-step">
            <h2>Anything that describes you? (optional)</h2>
            <p className="sc-small" style={{ margin: 0 }}>Lots of scholarships are for specific students. Pick any that fit and we&rsquo;ll surface those.</p>
            <div className="sc-pills">
              {ME.map((x) => <button type="button" key={x.v} className={`sc-pill${(p.identity ?? []).includes(x.v) ? " on" : ""}`} aria-pressed={(p.identity ?? []).includes(x.v)} onClick={() => toggle(x.v)}>{x.l}</button>)}
            </div>
          </section>

          {err ? <p style={{ color: "#b3123a", fontWeight: 600 }}>{err}</p> : null}
          <div className="sc-acts">
            <button className="sc-btn coral" style={{ minHeight: 56, fontSize: 18 }} disabled={busy} onClick={go}>{busy ? "Sorting…" : deep ? "Sort again" : "Show my matches"}</button>
            {deep ? <button type="button" className="sc-btn ghost sm" onClick={clear}>Clear my answers</button> : null}
          </div>
        </div>

        {deep ? <span id="matches" style={{ display: "block", scrollMarginTop: 80 }} /> : null}
        {deep ? <Results d={deep} fafsa={m.fafsa} more={res} hasState={Boolean(p.state)} /> : null}
      </div>
      <Foot />
    </main>
  );
}

/* One of the five to start on: the number, the date, the amount, why she fits, and the two things to do next. */
function Todo({ c, n }: { c: DeepHit; n: number }) {
  const why = plain(c.why);
  return (
    <li className="sc-todo">
      <span className="sc-todo-n" aria-hidden="true">{n}</span>
      <div className="sc-todo-b">
        <span className={`sc-due${urgent(c) ? " hot" : ""}`}>{urgent(c) ? "⏳ " : ""}{dueLabel(c)}</span>
        <h3><Link href={`/scholarships/${c.slug}`}>{c.title}</Link></h3>
        <TodoAmount c={c} />
        {c.sponsor ? <p className="sc-by">{c.part === "college" ? "Only at " : c.part === "state" ? "State aid · " : "Offered by "}{c.sponsor}</p> : null}
        {why.length ? <p className="sc-whyline"><b>You fit:</b> {why.join(" · ")}</p> : null}
        {c.check?.length ? <p className="sc-whyline soft"><b>Check on their page:</b> {c.check.join("; ")}</p> : null}
        {isRead(c) ? <p className="sc-whyline soft">REACH read these details off their page. Confirm them there.</p> : null}
        <div className="sc-acts sc-todo-acts">
          <Link className="sc-btn sm" href={`/apply-with-me?add=${encodeURIComponent(c.slug)}`}>Apply with me</Link>
          <SaveButton slug={c.slug} compact />
        </div>
      </div>
    </li>
  );
}

function DeepCard({ c, kind }: { c: DeepHit; kind: "fit" | "near" }) {
  const why = plain(c.why);
  return (
    <article className="sc-card">
      {isRead(c) ? <span className="sc-checked read" title="REACH read these details off the provider's own page. Confirm them there before you apply.">Read from their page</span>
        : <span className="sc-checked">✓ Checked by EFF</span>}
      <span className={`sc-due${urgent(c) ? " hot" : ""}`}>{dueLabel(c)}</span>
      <CardAmount amount={c.amount} none="Amount is on their page" />
      <h3><Link href={`/scholarships/${c.slug}`}>{c.title}</Link></h3>
      {why.length ? <p className="sc-whyline"><b>{kind === "fit" ? "You fit:" : "You have:"}</b> {why.join(" · ")}</p> : null}
      {kind === "near" && c.missing?.length ? <p className="sc-whyline warn"><b>Missing:</b> {c.missing.join(", ")}</p> : null}
      {kind === "fit" && c.check?.length ? <p className="sc-whyline soft"><b>Check on their page:</b> {c.check.join("; ")}</p> : null}
      {isRead(c) ? <p className="sc-by sc-last">Confirm the details on their page</p>
        : c.deep?.last_verified_at ? <p className="sc-by sc-last">Last checked {checkedOn(c.deep.last_verified_at)}</p> : null}
      <SaveButton slug={c.slug} compact />
    </article>
  );
}

/* A listing from the wider list (not checked by EFF): as its source shows it, with the reasons it may fit. */
function WideCard({ x }: { x: Match }) {
  return (
    <article className="sc-card">
      <span className={`sc-conf ${x.confidence}`}>{x.mine ? "At your college" : x.confidence === "strong" ? "Strong match" : x.confidence === "possible" ? "Good fit" : "Worth a look"}</span>
      <span className={`sc-due${urgent(x.item) ? " hot" : ""}`}>{dueLabel(x.item)}</span>
      <CardAmount amount={x.item.amount} none="Amount varies" />
      <h3><Link href={`/scholarships/${x.item.slug}`}>{x.item.title}</Link></h3>
      <ul className="sc-why">{x.reasons.slice(0, 3).map((r) => <li key={r}>{r}</li>)}</ul>
      {x.cautions.length ? <ul className="sc-why warn">{x.cautions.slice(0, 2).map((r) => <li key={r}>{r}</li>)}</ul> : null}
      <SaveButton slug={x.item.slug} compact />
    </article>
  );
}

function Leads({ title, note, items }: { title: string; note: string; items: Lead[] }) {
  if (!items.length) return null;
  return (
    <div className="sc-leads">
      <h4>{title}</h4>
      <p className="sc-small" style={{ margin: "0 0 8px" }}>{note}</p>
      <ul>{items.map((l) => <li key={l.slug}><Link href={`/scholarships/${l.slug}`}>{l.title}</Link></li>)}</ul>
    </div>
  );
}

function Sect({ title, n, open, children }: { title: string; n?: number | string; open?: boolean; children: React.ReactNode }) {
  return (
    <details className="sc-sect" open={open}>
      <summary><span>{title}</span>{n !== undefined ? <b>{n}</b> : null}</summary>
      <div className="sc-sect-in">{children}</div>
    </details>
  );
}

function Results({ d, fafsa, more, hasState }: { d: DeepRes; fafsa?: string; more: { matches: Match[]; considered: number } | null; hasState: boolean }) {
  const [all, setAll] = useState(false);
  const [savedAll, setSavedAll] = useState(false);
  const col = d.college;
  const st = d.state ? STATE_NAMES[d.state] || d.state : null;
  const total = d.fits_total + d.state_total + (col?.total ?? 0);
  const dated = d.top.filter((c) => c.deadline);
  const topSlugs = new Set(d.top.map((c) => c.slug));
  const fits = all ? d.fits : d.fits.slice(0, 9);
  const mine = (more?.matches ?? []).filter((x) => x.mine);
  const wider = (more?.matches ?? []).filter((x) => !x.mine);
  function saveAll() {
    const cur = readSaved(); const add = d.top.map((c) => c.slug).filter((s) => !cur.includes(s));
    writeSaved([...add, ...cur]); setSavedAll(true);
  }

  return (
    <div className="sc-res">
      <section className={`sc-fafsa${fafsa === "filed" ? " done" : ""}`}>
        {fafsa === "filed" ? (
          <p><b>FAFSA: done.</b> Check your school&rsquo;s aid offer and your student account so nothing is left waiting. Scholarships stack on top of that aid. <a href="https://my.estherfundsfoundation.org/kit/pell">Protect your Pell</a> before you accept a big one.</p>
        ) : (
          <>
            <h2 className="sc-h2" style={{ marginTop: 0 }}>Before anything: the FAFSA.</h2>
            <p>It&rsquo;s free, it&rsquo;s how Pell Grants and most state and college aid reach you, and one finished FAFSA is often worth more than a dozen essays.</p>
            <div className="sc-acts"><a className="sc-btn" href="https://studentaid.gov/h/apply-for-aid/fafsa" target="_blank" rel="noopener noreferrer" onClick={() => count("fafsa_click")}>Start it on StudentAid.gov ↗</a></div>
          </>
        )}
      </section>

      {d.top.length ? (
        <section className="sc-start">
          <span className="sc-kick">{total} checked {total === 1 ? "scholarship fits" : "scholarships fit"} you</span>
          <h2 className="sc-h2" style={{ marginTop: 8 }}>Start with {d.top.length === 1 ? "this one" : `these ${d.top.length}`}.</h2>
          <p className="sc-small" style={{ fontSize: 16 }}>Best fit first. Do number 1 today: tap <b>Apply with me</b> and REACH builds that application with you.</p>
          <ol className="sc-todos">{d.top.map((c, i) => <Todo key={c.slug} c={c} n={i + 1} />)}</ol>
          <div className="sc-acts">
            <button type="button" className="sc-btn ghost sm" onClick={saveAll} disabled={savedAll}>{savedAll ? "Saved to this phone ✓" : `Save ${d.top.length === 1 ? "it" : `all ${d.top.length}`}`}</button>
            {dated.length ? <button type="button" className="sc-btn ghost sm" onClick={() => downloadIcs(dated, "my-scholarship-deadlines.ics")}>Put the deadlines in my calendar</button> : null}
            <Link className="sc-btn ghost sm" href="/scholarships/saved">My saved list</Link>
          </div>
        </section>
      ) : (
        <section className="sc-section sc-nofit">
          <h2 className="sc-h2" style={{ marginTop: 0 }}>None of EFF&rsquo;s checked scholarships fit yet. You&rsquo;re not out of options.</h2>
          <div className="sc-doors">
            <a className="sc-door" href="/my-college" onClick={() => count("fallback_college")}><b>Your college&rsquo;s own help</b><span>Emergency funds, food, aid appeals: what your campus offers, in one place.</span></a>
            <a className="sc-door" href="/owed"><b>What you may be owed</b><span>Aid students miss: appeals, loans after a Parent PLUS denial, state grants.</span></a>
            <a className="sc-door" href="https://my.estherfundsfoundation.org/kit/predictor" onClick={() => count("fallback_predictor")}><b>See what&rsquo;s coming</b><span>The Emergency Predictor looks at your money and dates and warns you before a hold hits.</span></a>
            <a className="sc-door" href="/apply/emergency-grant" onClick={() => count("fallback_grant")}><b>EFF Emergency Grant</b><span>Books, groceries, gas or a ride to class. See if it&rsquo;s open.</span></a>
          </div>
        </section>
      )}

      <Sect title={col ? `Only at ${col.name}` : "Only at your college"} n={col ? col.total + col.portal || undefined : undefined} open={Boolean(col && (col.total || col.portal || col.leads.length))}>
        {!col ? (
          <p>Pick your college above and REACH shows the scholarships only its students can get. Without it, REACH leaves every college&rsquo;s own scholarships out, so you never see one you can&rsquo;t apply to.</p>
        ) : (
          <>
            {col.total ? <div className="sc-grid">{col.items.map((c) => <DeepCard key={c.slug} c={c} kind="fit" />)}</div> : null}
            {col.portal ? (
              <>
                {mine.length ? (
                  <>
                    <h4 className="sc-sub-h">From {col.name}&rsquo;s scholarship portal</h4>
                    <div className="sc-grid">{mine.slice(0, 6).map((x) => <WideCard key={x.item.slug} x={x} />)}</div>
                  </>
                ) : null}
                <div className="sc-doors" style={{ marginTop: 12 }}>
                  <Link className="sc-door" href={`/scholarships?scope=college&college=${col.unitid}#search`}><b>See all {col.portal.toLocaleString()} in {col.name}&rsquo;s portal</b><span>Read from the college&rsquo;s own scholarship portal every morning, with deadlines. Search them here.</span></Link>
                </div>
              </>
            ) : null}
            <Leads title={`Also on ${col.name}’s site`} note="REACH found these on your college's own pages but hasn't read the details yet. Open one and check it on their page." items={col.leads} />
            {!col.total && !col.portal && !col.leads.length ? (
              <p>REACH hasn&rsquo;t read {col.name}&rsquo;s own scholarships yet. Ask your financial aid office which ones you&rsquo;re in line for, and <Link href="/scholarships/missing">tell us one we&rsquo;re missing</Link>.</p>
            ) : null}
            <p style={{ margin: "12px 0 0" }}><Link href={`/my-college/${col.unitid}`}>{col.guide ? `Open ${col.name}’s guide` : `See what REACH has on ${col.name}`}</Link>: emergency money, aid appeals and who to ask.</p>
          </>
        )}
      </Sect>

      <Sect title={st ? `${st}’s own aid` : "Your state’s own aid"} n={d.state ? d.state_total + d.state_leads.length || undefined : undefined} open={Boolean(d.state_total)}>
        {!hasState ? <p>Pick your home state above to see your state&rsquo;s own grants. They go by where you live.</p> : (
          <>
            {d.state_aid.length ? <div className="sc-grid">{d.state_aid.map((c) => <DeepCard key={c.slug} c={c} kind="fit" />)}</div> : null}
            <Leads title={`More ${st} programs on the state’s own site`} note="REACH found these on your state agency's pages but hasn't read the details yet." items={d.state_leads} />
            {!d.state_aid.length && !d.state_leads.length ? <p>REACH hasn&rsquo;t checked {st}&rsquo;s state aid yet. Your state&rsquo;s higher education agency lists it, and your college&rsquo;s financial aid office can tell you which programs you&rsquo;re in line for.</p> : null}
          </>
        )}
      </Sect>

      <Sect title="For students like you, anywhere" n={d.fits_total || undefined} open={d.fits_total > 0 && d.fits.some((c) => !topSlugs.has(c.slug))}>
        {d.fits.length ? (
          <>
            <p className="sc-small">From {d.checked.toLocaleString()} open scholarships EFF checked against your answers. Only ones whose rules you meet, most specific to you first.</p>
            <div className="sc-grid">{fits.map((c) => <DeepCard key={c.slug} c={c} kind="fit" />)}</div>
            {!all && d.fits.length > 9 ? <div className="sc-acts" style={{ marginTop: 12 }}><button type="button" className="sc-btn ghost sm" onClick={() => setAll(true)}>Show all {d.fits.length}</button></div> : null}
          </>
        ) : <p>None of the national scholarships EFF has checked fit your answers yet. Try leaving the major or GPA blank and sort again.</p>}
      </Sect>

      {d.near.length ? (
        <Sect title="Close calls" n={d.near.length}>
          <p className="sc-small">You meet everything but one rule. Worth knowing for later, or if something changes.</p>
          <div className="sc-grid">{d.near.map((c) => <DeepCard key={c.slug} c={c} kind="near" />)}</div>
        </Sect>
      ) : null}

      {wider.length ? (
        <Sect title="More to look at, not checked by EFF yet" n={wider.length}>
          <p className="sc-small">Open listings as their sources show them. EFF hasn&rsquo;t checked these on the provider&rsquo;s page, so &ldquo;match&rdquo; means worth a look; the provider decides who qualifies.</p>
          <div className="sc-grid">
            {wider.map((x) => <WideCard key={x.item.slug} x={x} />)}
          </div>
        </Sect>
      ) : null}

      <p className="sc-small" style={{ margin: "18px 0 0" }}>Know one we&rsquo;re missing? <Link href="/scholarships/missing">Tell us</Link> and a person checks it. Never pay to apply for a scholarship.</p>
    </div>
  );
}
