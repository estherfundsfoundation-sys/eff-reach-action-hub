"use client";

import { count } from "../Count";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { call, readPass, startCode, MYEFF, SignedOut } from "../myreach/pass";
import { rpc } from "../scholarships/lib";
import { SiteTop, SiteFoot } from "../myreach/ui";
import { SignIn } from "../account/SignIn";
import MoneyDates from "../myreach/MoneyDates";
import { CollegeMoves, type Dossier } from "../emergency/CollegeMoves";
import "../emergency/emergency.css";
import { PRE, FULL, DOCS, ROUTE_LABEL, routeFor, movesFor, type Q } from "./questions";
import { buildRoutes, usd, type ScreenRoute, type Money, type Door } from "./routes";

/* REACH Balance Screening (13 Nov 2026, Shayna). Step 1, the pre-screening: about fifteen questions, no documents,
   worked out right here in the browser (kept in localStorage reach-screen-pre). It gives a route and the first steps
   to try now. Step 2, the full screening: signed in with the My REACH code, her details, the money she gets, what she
   has tried and her documents (MyEFF /api/reach/case-upload into a private bucket), saved through eff_bal_save.
   EFF is not her school's financial aid office.

   29 Dec 2026 (Shayna: "ask them as many questions as possible ... then ask them, would you like EFF to reach out? And
   then EFF ... reach[es] out to the university on their behalf"): the full screening is tick boxes (questions.ts) and
   she picks her college from every US college (eff_campus_search, saved as unitid and school_state).

   Same evening (Shayna: "based on the information that they tell us, we automatically give them a response ...
   different scenarios, different routes"; "they need to include all the money they currently get so we can see the
   deficiency"; "ask them in the very end want eff to reach out on your behalf"): the screening answers her by itself.
   The last step is "Get my answer". Her answer is worked out right here in the browser by routes.ts (buildRoutes)
   from what she saved, every time she opens a sent screening, so nothing about her goes anywhere new: her money and
   the gap, the routes that fit her as numbered cards, and last of all "Want EFF to reach out on your behalf?"
   (ReachOut: yes or no, the office, the permission signed right there, and whether EFF has contacted her school yet).
   Under it stay EFF's letters, her documents, her check-ins and "Write to EFF". */

type A = Record<string, unknown>;
type Doc = { id: string; kind: string; name: string; size: number; at: string };
type Case = { id: string; case_no: string; status: string; urgent: boolean; route: string | null; pre: A; full: A; docs: Doc[]; reply_note: string | null; plan_steps: string[]; submitted_at: string | null; replied_at: string | null;
  consent: { name: string; signed_at: string; revoked_at: string | null; version: string } | null; consent_active: boolean; school_release: "on_file" | "will" | "cant" | null ; school_contact?: { ok: boolean; office: string | null; name: string | null; email: string | null; at: string } | null;
  plan_letters?: Letter[]; letter_sends?: { key: string; to: string; at: string }[];
  unitid?: number | null; school_emails?: { at: string; to: string | null }[];
  /* where EFF's email to the school is, what it asked, and what EFF found on the school's own website (31 Dec 2026) */
  outreach_state?: "working" | "person" | "sent" | "sign" | "no" | null; outreach_asks?: { key: string; office: string; text: string }[] | null; school_found?: Found | null;
  checkins?: { kind: string; due_at: string; sent_at: string | null; answer: string | null; note: string | null; answered_at: string | null }[] };
type Letter = { key: string; title: string; office: string; subject: string; body: string };
type Found = { name: string; looked_at: string; closed_until?: string | null; offices: { kind: string; name: string; email: string; phone: string | null; source_url: string }[];
  facts: { topic: string; name: string | null; fact: string; quote: string; source_url: string; apply_url: string | null }[] };
type Terms = { version: string; records: string[]; purpose: string; recipients: string; expires: string; ai?: string };
type Me = { email: string; account: { first_name: string | null; last_name: string | null; phone: string | null; school: string | null; institution_id: string | null }; cases: Case[] };
type School = { unitid: number; name: string; city: string | null; state: string | null };
/* The office addresses EFF's guide has for her college (MyEFF eff_screen_offices). Only addresses that plainly belong
   to financial aid or student accounts, from the college's own website. */
type Office = { kind: "aid" | "bursar"; office: string; email: string };
type Offices = { unitid: number; name: string; city: string | null; state: string | null; institution_id: string | null; offices: Office[] };
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i;
const longDay = (s: string) => new Date(s).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

const PRE_KEY = "reach-screen-pre";
const STATUS: Record<string, { label: string; line: string }> = {
  draft: { label: "Not sent yet", line: "Finish your screening and send it to EFF." },
  submitted: { label: "Your answer is ready", line: "It's below. Work the steps in order, and write to EFF anytime at the bottom of this page." },
  reviewing: { label: "Your answer is ready", line: "It's below. Work the steps in order, and write to EFF anytime at the bottom of this page." },
  need_info: { label: "EFF needs one more thing", line: "Read the note below, then add what we asked for." },
  plan_sent: { label: "Your plan is ready", line: "Read your plan below. Write back anytime." },
  closed: { label: "Closed", line: "This case is closed. You can start a new screening anytime." },
};
const read = (): A => { try { return JSON.parse(localStorage.getItem(PRE_KEY) || "{}"); } catch { return {}; } };
const keep = (a: A) => { try { localStorage.setItem(PRE_KEY, JSON.stringify(a)); } catch { /* private mode */ } };
const visible = (qs: Q[], a: A) => qs.filter((q) => !q.show || q.show(a));
/* In a pick-all question these answers stand alone: picking one clears the rest. */
const ALONE = ["none", "nothing", "nobody"];
/* Amount boxes keep exactly what she typed: commas, a decimal point, a dollar sign. Only when a screening is saved do
   the amounts travel as plain numbers ("8,980.50" goes as "8980.50"), so MyEFF's own balance column still reads them. */
const MONEY_KEYS = [...PRE, ...FULL.flatMap((g) => g.qs)].filter((q) => q.kind === "money").map((q) => q.key);
const plain = (a: A): A => {
  const o: A = { ...a };
  MONEY_KEYS.forEach((k) => { if (typeof o[k] === "string" && o[k]) o[k] = (o[k] as string).replace(/[$,\s]/g, "").replace(/\.$/, ""); });
  return o;
};
/* Today in Eastern time, as YYYY-MM-DD: the routes use it for dates, like an application that reopens. */
const todayET = () => {
  try {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
    const g = (t: string) => parts.find((x) => x.type === t)?.value || "";
    return `${g("year")}-${g("month")}-${g("day")}`;
  } catch { return new Date().toISOString().slice(0, 10); }
};
/* Her answer: every route that fits what she saved, and her money picture. Worked out here, in her browser. */
const answerFor = (pre: A | null | undefined, full: A | null | undefined) => {
  const p = pre || {}, f = full || {};
  return buildRoutes(p, f, { school: String(f.school || p.school || ""), state: String(p.school_state || f.school_state || ""), today: todayET() });
};
const REACH_SITE = "https://reach.estherfundsfoundation.org";

export default function Screening() {
  const [stage, setStage] = useState<"intro" | "pre" | "result" | "signin" | "full" | "case">("intro");
  const [pre, setPre] = useState<A>({});
  const [step, setStep] = useState(0);
  const [me, setMe] = useState<Me | null>(null);
  const [err, setErr] = useState("");
  /* Paused (Shayna, 30 Nov 2026): no new screenings; students with a case still see it and can write to EFF. */
  const [open, setOpen] = useState<boolean | null>(null);
  useEffect(() => {
    /* A student EFF invited while screenings are paused gets ?invite=1; the database still checks her email is on the list. */
    if (new URLSearchParams(window.location.search).get("invite") === "1") { setOpen(true); return; }
    rpc<boolean>("eff_bal_open", {}).then((v) => setOpen(v !== false)).catch(() => setOpen(true));
  }, []);

  const load = useCallback(async () => {
    const p = readPass(); if (!p) { setMe(null); return null; }
    try { const m = await call<Me>("eff_bal_me", { p_token: p.token }); setMe(m); return m; }
    catch (e) { if (e instanceof SignedOut) setMe(null); return null; }
  }, []);
  useEffect(() => {
    setPre(read());
    load().then((m) => { if (m?.cases.some((c) => c.status !== "draft")) setStage("case"); });
  }, [load]);
  useEffect(() => { window.scrollTo({ top: 0, behavior: "smooth" }); }, [stage, step]);

  const qs = visible(PRE, pre);
  // Functional update: the college picker sets two keys in a row, and a stale copy used to wipe the college name.
  const set = (k: string, v: unknown) => setPre((x) => { const n = { ...x, [k]: v }; keep(n); return n; });
  const route = routeFor(plain(pre));
  /* Her first steps, from the pre-screening alone. The full answer comes after the full screening. */
  const first = stage === "result" ? answerFor(pre, {}).routes : [];

  return (
    <main className="sc bs">
      <SiteTop on="/screening" />
      <div className="sc-wrap bs-wrap">
        {open === false && stage !== "case" ? (
          <section className="bs-intro">
            <span className="sc-kick"><span className="dot" aria-hidden="true" />REACH Balance Screening</span>
            <h1>Balance screenings are <em>paused for now.</em></h1>
            <p>We aren&rsquo;t taking new balance screenings right now. If you already have a case with us, sign in to see it and write to EFF.</p>
            <p style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Link className="sc-btn coral" href="/holdup">Find what I really owe (HOLD UP)</Link>
              <Link className="sc-btn ghost" href="/emergency">Get an emergency plan</Link>
              <Link className="sc-btn ghost" href="/emergency-aid">My college&rsquo;s emergency money</Link>
            </p>
            {stage === "signin" ? <SignIn onIn={async () => { const m = await load(); if (m?.cases.some((c) => c.status !== "draft")) setStage("case"); else setErr("We don't see an open case for this email."); }} startCode={startCode} title={<>Sign in to see <em>your case.</em></>} />
              : <p><button type="button" className="sc-btn ghost" onClick={() => setStage("signin")}>I already have a case</button></p>}
            {err ? <p className="sc-note" role="alert" style={{ color: "#b3123a", fontWeight: 600 }}>{err}</p> : null}
          </section>
        ) : stage === "intro" ? (
          <section className="bs-intro">
            <span className="sc-kick"><span className="dot" aria-hidden="true" />REACH Balance Screening · free</span>
            <h1>Got a balance? <em>Let&rsquo;s look at it together.</em></h1>
            <p>If a balance, a hold or a bill is standing between you and your classes, start here. First a two-minute pre-screening with no documents. You get your first moves right away. Then, if you want, a full screening: you tell us about the money you get for school and what you&rsquo;ve already tried, and you get your full answer right away. At the end you can ask EFF to reach out to your school on your behalf.</p>
            <p><b>A screening is mentoring. It is not a request for money.</b> EFF does not pay balances through a screening. We show you what to ask your school for and help you ask.</p>
            <MoneyDates where="screening" />
            <div className="bs-promise">
              <div><b>This is mentoring, not money.</b><span>A screening doesn&rsquo;t ask EFF for money and EFF doesn&rsquo;t pay balances through it. EFF only funds students who have tried every other option first. We&rsquo;re not your school&rsquo;s financial aid office either. Your answer comes from the questions an aid advisor would ask, and it shows you every option to ask for.</span></div>
              <div><b>We never ask for your SSN, FSA ID or passwords.</b><span>Not ours, not your school&rsquo;s. If anyone asks, it isn&rsquo;t us.</span></div>
              <div><b>Free, always.</b><span>Nobody should ever charge you to help with your aid.</span></div>
            </div>
            <p className="bs-ferpa"><b>Want EFF to talk with your school? File your school&rsquo;s own FERPA release form first,</b> and name Esther Funds Foundation on it. You can start here now and file it today.</p>
            <p className="bs-owed">New: <Link href="/owed">check what you may be owed</Link> first. It shows the aid you may be missing and the exact words to say, in about five minutes.</p>
            <div className="sc-acts"><button className="sc-btn coral" onClick={() => { setStep(0); setStage("pre"); }}>{Object.keys(pre).length ? "Continue my pre-screening" : "Start my pre-screening"}</button>
              {me?.cases.length ? <button className="sc-btn ghost" onClick={() => setStage("case")}>My screenings</button> : null}</div>
            <p className="sc-small">In danger or thinking about hurting yourself? Call or text <a href="tel:988">988</a>, or call <a href="tel:911">911</a>.</p>
          </section>
        ) : null}

        {stage === "pre" ? (() => {
          const q = qs[Math.min(step, qs.length - 1)];
          const last = step >= qs.length - 1;
          return (
            <section className="bs-card">
              <div className="bs-bar" aria-hidden="true"><i style={{ width: `${((step + 1) / qs.length) * 100}%` }} /></div>
              <small className="bs-count">Pre-screening · {step + 1} of {qs.length}</small>
              <Field q={q} a={pre} set={set} big />
              <div className="bs-nav">
                <button className="sc-btn ghost" onClick={() => (step ? setStep(step - 1) : setStage("intro"))}>← Back</button>
                <button className="sc-btn coral" onClick={() => { if (last) { set("route", route); setStage("result"); count("screening"); } else setStep(step + 1); }}>{last ? "See my next moves" : "Next →"}</button>
              </div>
              <p className="sc-small">Not sure? Skip it. &ldquo;I don&rsquo;t know&rdquo; is a real answer.</p>
            </section>
          );
        })() : null}

        {stage === "result" ? (
          <section className="bs-card">
            <span className={`bs-route r-${route}`}>{ROUTE_LABEL[route]}</span>
            <h2>{route === "urgent" ? "This is urgent. Let's move fast." : route === "campus" ? "Your campus may cover this." : route === "self" ? "Start with these. They often fix it." : "This one needs the full screening. Let's open your case."}</h2>
            {(Array.isArray(pre.today) ? (pre.today as string[]) : []).includes("safety") ? (
              <div className="bs-alert"><b>Your safety comes first.</b> Call or text <a href="tel:988">988</a> any time, or call <a href="tel:911">911</a> if you&rsquo;re in danger.</div>) : null}
            {(Array.isArray(pre.today) ? (pre.today as string[]) : []).some((x) => ["housing", "food", "utilities"].includes(x)) ? (
              <div className="bs-alert soft">For housing, food or a shutoff today, open <Link href="/emergency">REACH Emergency</Link> or call <a href="tel:211">211</a> while we work on the balance.</div>) : null}
            <h3>Your moves, in order</h3>
            {first.length ? (
              <>
                <ol className="bs-firsts">{first.slice(0, 4).map((r) => <li key={r.key}><b>{r.title}</b>{r.steps[0] ? <span>{r.steps[0]}</span> : null}</li>)}</ol>
                {first.length > 4 ? <p className="sc-small bs-firsts-more">There&rsquo;s more that fits you. You&rsquo;ll see all of it in your full answer.</p> : null}
              </>
            ) : <ol className="bs-moves">{movesFor(pre).map((m) => <li key={m}>{m}</li>)}</ol>}
            <Script a={pre} />
            <CollegeHelp a={pre} />
            <div className="bs-next">
              <h3>Get your full answer, and let EFF reach out for you.</h3>
              <p>Open your full screening. You&rsquo;ll list the money you get for school and what you&rsquo;ve already tried, and add screenshots of your balance, your aid and your hold. You get your full answer right away: every step that fits you, and the gap between your money and your bill. At the end you can ask EFF to reach out to your school on your behalf. It takes about 15 minutes.</p>
              <div className="sc-acts"><button className="sc-btn coral" onClick={() => setStage(readPass() ? "full" : "signin")}>Open my full screening</button>
                <button className="sc-btn ghost" onClick={() => { setStep(0); setStage("pre"); }}>Change my answers</button></div>
            </div>
          </section>
        ) : null}

        {stage === "signin" && open !== false ? <SignIn onIn={async () => { await load(); setStage("full"); }} startCode={startCode} title={<>Sign in to open <em>your case.</em></>} /> : null}

        {stage === "full" ? <Full pre={pre} me={me} reload={load} done={() => { setStage("case"); }} back={() => setStage("result")} setErr={setErr} /> : null}

        {stage === "case" ? <Cases me={me} reload={load} startNew={() => { setStep(0); setStage("intro"); }} addMore={() => setStage("full")} /> : null}
        {err ? <p className="bs-err">{err}</p> : null}
      </div>
      <SiteFoot />
    </main>
  );
}

function Field({ q, a, set, big }: { q: Q; a: A; set: (k: string, v: unknown) => void; big?: boolean }) {
  const v = a[q.key];
  const arr = Array.isArray(v) ? (v as string[]) : [];
  return (
    <div className={`bs-q${big ? " big" : ""}`}>
      <label className="bs-label" htmlFor={`q-${q.key}`}>{q.label}</label>
      {q.help ? <small className="bs-help">{q.help}</small> : null}
      {q.kind === "one" ? <div className="bs-opts" role="radiogroup">{q.opts!.map((o) => (
        <button type="button" key={o.v} role="radio" aria-checked={v === o.v} className={v === o.v ? "on" : ""} onClick={() => set(q.key, v === o.v ? null : o.v)}>{o.l}</button>))}</div>
      : q.kind === "many" ? <div className="bs-opts">{q.opts!.map((o) => (
        <button type="button" key={o.v} aria-pressed={arr.includes(o.v)} className={arr.includes(o.v) ? "on" : ""} onClick={() => set(q.key, arr.includes(o.v) ? arr.filter((x) => x !== o.v) : ALONE.includes(o.v) ? [o.v] : [...arr.filter((x) => !ALONE.includes(x)), o.v])}>{o.l}</button>))}</div>
      : q.kind === "school" ? <SchoolPick a={a} set={set} />
      : q.kind === "long" ? <textarea id={`q-${q.key}`} rows={4} value={String(v ?? "")} onChange={(e) => set(q.key, e.target.value)} maxLength={4000} />
      /* An amount box is a text box on purpose: it keeps what she typed ("8,980.50"). A number box drops the comma, and
         turning the text into a number on every keystroke once lost a decimal point on HOLD UP. Letters are left out. */
      : q.kind === "money" ? <input id={`q-${q.key}`} type="text" inputMode="decimal" autoComplete="off" placeholder="$" value={String(v ?? "")}
          onChange={(e) => set(q.key, e.target.value.replace(/[^\d.,$ ]/g, ""))} maxLength={16} />
      : <input id={`q-${q.key}`} type={q.kind === "date" ? "date" : q.kind === "number" ? "number" : "text"} inputMode={q.kind === "number" ? "decimal" : undefined}
          min={q.kind === "number" ? 0 : undefined} value={String(v ?? "")} onChange={(e) => set(q.key, e.target.value)} maxLength={200} />}
    </div>
  );
}

/* The words to say at the financial aid or student accounts window, built from her answers. Copy and go. */
function Script({ a }: { a: A }) {
  const [ok, setOk] = useState(false);
  const school = String(a.school || "").trim();
  const text = `Hi, my name is ____ and my student ID is ____. I have a balance${school ? ` at ${school}` : ""} that is keeping me from registering, and I want to stay enrolled. Can you tell me: (1) exactly what I owe today and what each charge is for, (2) whether any of my aid is still pending or missing a document, (3) whether I can get a payment plan or a short hold extension so I can register while I pay, and (4) whether the school has an emergency or completion grant I can apply for? If my family's income changed, I'd also like to ask for a professional judgment review. Who is the right person for that, and can I have their name and email?`;
  return (
    <div className="bs-script">
      <h3>What to say when you call or walk in</h3>
      <p>{text}</p>
      <button type="button" className="sc-btn ghost sm" onClick={() => { navigator.clipboard?.writeText(text).then(() => { setOk(true); setTimeout(() => setOk(false), 2000); }).catch(() => {}); }}>{ok ? "Copied" : "Copy these words"}</button>
    </div>
  );
}

/* Her own college's help, from EFF's college guide when we have read that campus; otherwise the two places to look.
   A college picked from the full list is read by its unitid (eff_campus_dossier_public, the same guide My College
   shows), keeping the three parts that matter for a balance. A college picked on the older list still reads by id. */
const GUIDE_SECTIONS = ["emergency_money", "holds_balances", "financial_aid"];
type Guide = { unitid: number; researched_at: string | null; sections: Dossier["sections"]; name?: string };
function CollegeHelp({ a }: { a: A }) {
  const id = typeof a.institution_id === "string" ? a.institution_id : "";
  const unit = Number(a.unitid) > 0 ? Number(a.unitid) : 0;
  const [g, setG] = useState<Guide | null>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    let on = true;
    setG(null); setDone(false);
    if (!id && !unit) { setDone(true); return; }
    const byUnit = () => rpc<{ researched_at: string | null; sections: Dossier["sections"] } | null>("eff_campus_dossier_public", { p_unitid: unit })
      .then((x): Guide | null => {
        const secs = GUIDE_SECTIONS.map((k) => (x?.sections || []).find((sec) => sec.key === k)).filter((sec): sec is Dossier["sections"][number] => Boolean(sec && (sec.items?.length || sec.move)));
        return secs.length ? { unitid: unit, researched_at: x?.researched_at || null, sections: secs } : null;
      }).catch(() => null);
    const byId = () => rpc<Dossier | null>("eff_campus_dossier_for_institution", { p_institution: id, p_needs: ["school", "money"] })
      .then((x): Guide | null => (x && x.sections?.length ? x : null)).catch(() => null);
    (unit ? byUnit().then((x) => x || (id ? byId() : null)) : byId())
      .then((x) => { if (on) setG(x); }).finally(() => { if (on) setDone(true); });
    return () => { on = false; };
  }, [id, unit]);
  if (!done) return null;
  if (g) { const d: Dossier = { unitid: g.unitid, name: g.name || String(a.school || "").trim() || "your college", researched_at: g.researched_at, sections: g.sections };
    return (<div className="bs-college em"><h3>What {d.name} offers, in order</h3><CollegeMoves d={d} /></div>); }
  return (
    <div className="bs-college">
      <h3>Check what your own college offers</h3>
      <p>Most colleges have emergency money, payment plans or a completion grant that never gets advertised. Look yours up, with the words to ask for it.</p>
      <div className="sc-acts"><Link className="sc-btn ghost sm" href="/emergency-aid">Campus emergency aid lookup</Link><Link className="sc-btn ghost sm" href="/my-college">My college&rsquo;s resources</Link></div>
    </div>
  );
}

/* Her college, from every US college (MyEFF eff_campus_search, 6,072 of them). Picking one saves its unitid, so EFF
   knows exactly which campus it is, and its state (school_state), which a few routes need. Typing again clears both. */
function SchoolPick({ a, set }: { a: A; set: (k: string, v: unknown) => void }) {
  const [q, setQ] = useState(String(a.school || ""));
  const [picked, setPicked] = useState(String(a.school || ""));   // the name she arrived with, or last picked
  const [list, setList] = useState<School[]>([]);
  const [looked, setLooked] = useState(false);
  const latest = useRef(0);
  useEffect(() => {
    const v = q.trim();
    if (v.length < 2 || q === picked) { setList([]); setLooked(false); return; }
    const t = setTimeout(() => rpc<School[]>("eff_campus_search", { p_q: v, p_state: null })
      .then((x) => { setList((x || []).slice(0, 6)); setLooked(true); }).catch(() => { setList([]); setLooked(false); }), 220);
    return () => clearTimeout(t);
  }, [q, picked]);
  const pick = (c: School) => {
    setQ(c.name); setPicked(c.name); setList([]); setLooked(false);
    set("school", c.name); set("unitid", c.unitid); set("school_state", c.state || null); set("institution_id", null);
    /* Older parts of REACH know a college by MyEFF's own id. Fill it in when this college has one; fail quietly. */
    latest.current = c.unitid;
    rpc<Offices | null>("eff_screen_offices", { p_unitid: c.unitid })
      .then((o) => { if (o?.institution_id && latest.current === c.unitid) set("institution_id", o.institution_id); }).catch(() => {});
  };
  return (
    <div className="bs-school">
      <input id="q-school" value={q} placeholder="Start typing your college" autoComplete="off"
        onChange={(e) => { latest.current = 0; setQ(e.target.value); set("school", e.target.value); set("unitid", null); set("school_state", null); set("institution_id", null); }} />
      {list.length ? <ul>{list.map((c) => <li key={c.unitid}><button type="button" onClick={() => pick(c)}>{c.name}<small>{[c.city, c.state].filter(Boolean).join(", ")}</small></button></li>)}</ul> : null}
      {a.unitid ? null : list.length ? <small className="bs-help">Tap your college in the list so we know which campus it is.</small>
        : looked ? <small className="bs-help">We couldn&rsquo;t find that one. Keep what you typed and go on.</small> : null}
    </div>
  );
}

function Full({ pre, me, reload, done, back, setErr }: { pre: A; me: Me | null; reload: () => Promise<Me | null>; done: () => void; back: () => void; setErr: (s: string) => void }) {
  const p = readPass();
  const draft = me?.cases.find((c) => c.status === "draft" || c.status === "need_info");
  const [c, setC] = useState<Case | null>(draft || null);
  const [a, setA] = useState<A>(() => ({ name: [me?.account.first_name, me?.account.last_name].filter(Boolean).join(" "), phone: me?.account.phone || "", ...(draft?.full || {}) }));
  const [i, setI] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  /* A question with a show rule looks at her pre-screening answers too (what changed, Parent PLUS, who is on her FAFSA),
     so she is only asked about the doors that fit her. A group with nothing left to ask is skipped. */
  const groups = FULL.map((g) => ({ title: g.title, qs: visible(g.qs, { ...pre, ...a }) })).filter((g) => g.qs.length);
  /* "Want EFF to reach out on your behalf?" is no longer a step: it is the last part of her answer. */
  const pages = [...groups.map((g) => g.title), "Your documents", "Get my answer"];
  const at = Math.min(i, pages.length - 1);
  const save = useCallback(async (submit = false) => {
    if (!p) return null;
    const from = String(a.school || "").trim() ? a : pre;   // whichever one holds her college
    const tidy = plain(pre);
    const out = await call<Case>("eff_bal_save", { p_token: p.token, p: { id: c?.id || null, pre: { ...tidy, route: routeFor(tidy), school_state: from.school_state ?? null },
      full: { ...plain(a), school: from.school ?? null, unitid: from.unitid ?? null, institution_id: from.institution_id ?? null }, submit } });
    if (submit) count("screening", "act");
    setC(out); return out;
  }, [p, c?.id, pre, a]);
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; if (!c) save().catch((e) => setErr(e.message)); } }, [c, save, setErr]);
  const go = async (n: number) => { setMsg(""); try { await save(); setI(n); window.scrollTo({ top: 0 }); } catch (e) { setMsg(e instanceof Error ? e.message : "That didn't save."); } };
  const set = (k: string, v: unknown) => setA((x) => ({ ...x, [k]: v }));
  if (!p) return <p>Sign in first.</p>;

  return (
    <section className="bs-card">
      <div className="bs-steps">{pages.map((t, n) => <button key={t} className={n === at ? "on" : n < at ? "done" : ""} onClick={() => go(n)}>{n + 1}. {t}</button>)}</div>
      {c ? <small className="bs-count">Screening {c.case_no} · saved as you go</small> : null}
      {c?.status === "need_info" && c.reply_note ? <div className="bs-alert soft"><b>EFF asked:</b> {c.reply_note}</div> : null}
      {at < groups.length ? (
        <>
          <h2>{groups[at].title}</h2>
          {groups[at].qs.map((q) => <Field key={q.key} q={q} a={a} set={set} />)}
        </>
      ) : at === groups.length ? (
        <Docs c={c} token={p.token} onC={setC} a={a} set={set} />
      ) : (
        <>
          <h2>Before you send</h2>
          {!String(a.school || pre.school || "").trim() || a._school_here ? (
            <div className="bs-q"><label className="bs-label" htmlFor="q-school">Your college</label><SchoolPick a={a} set={(k, v) => { set(k, v); set("_school_here", true); }} /></div>
          ) : null}
          <label className="bs-tick"><input type="checkbox" checked={!!a.ok_not_aid} onChange={(e) => { setMsg(""); set("ok_not_aid", e.target.checked); }} /> I understand a Balance Screening is mentoring, not a request for money. EFF does not pay balances through a screening and is not my school&rsquo;s financial aid office. EFF shows me my options.</label>
          <label className="bs-tick"><input type="checkbox" checked={!!a.ok_no_secrets} onChange={(e) => { setMsg(""); set("ok_no_secrets", e.target.checked); }} /> I didn&rsquo;t share my Social Security number, FSA ID or any password, and I covered them on my screenshots.</label>
          <label className="bs-tick"><input type="checkbox" checked={!!a.ok_true} onChange={(e) => { setMsg(""); set("ok_true", e.target.checked); }} /> What I shared is true to the best of my knowledge, and EFF may contact me about it.</label>
          {msg ? <p className="bs-err">{msg}</p> : null}
          <button className="sc-btn coral" disabled={busy} onClick={async () => { setBusy(true); setMsg(""); try { await save(true); await reload(); done(); } catch (e) { setMsg(e instanceof Error ? e.message : "It didn't send."); } setBusy(false); }}>{busy ? "Working it out…" : "Get my answer"}</button>
        </>
      )}
      {msg && at < pages.length - 1 ? <p className="bs-err">{msg}</p> : null}
      <div className="bs-nav">
        <button className="sc-btn ghost" onClick={() => (at ? go(at - 1) : back())}>← Back</button>
        {at < pages.length - 1 ? <button className="sc-btn coral" onClick={() => go(at + 1)}>Next →</button> : null}
      </div>
    </section>
  );
}

/* Add a screenshot or PDF to a screening: what it is, then the file. It goes to MyEFF's private bucket through
   /api/reach/case-upload, and eff_bal_doc_attach checks it arrived. Used in the full screening and on a sent one. */
function Uploader({ c, token, onC }: { c: Case | null; token: string; onC: (c: Case) => void }) {
  const [kind, setKind] = useState("statement");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const add = async (f: File | undefined) => {
    if (!f || !c) return; setBusy(true); setMsg("");
    try {
      const r = await fetch(`${MYEFF}/api/reach/case-upload`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, case: c.id, kind, name: f.name, type: f.type || "image/jpeg", size: f.size }) });
      const d = await r.json(); if (!r.ok) throw new Error(d.error);
      const put = await fetch(d.url, { method: "PUT", headers: { "Content-Type": f.type || "image/jpeg", "x-upsert": "true" }, body: f });
      if (!put.ok) throw new Error("The upload didn't finish. Check your connection and try again.");
      onC(await call<Case>("eff_bal_doc_attach", { p_token: token, p_case: c.id, p_kind: kind, p_path: d.path, p_name: f.name }));
    } catch (e) { setMsg(e instanceof Error ? e.message : "That didn't upload."); }
    setBusy(false);
  };
  return (
    <>
      <div className="bs-up">
        <label className="sc-field"><span>What is it?</span><select value={kind} onChange={(e) => setKind(e.target.value)}>{DOCS.map((d) => <option key={d.v} value={d.v}>{d.l}</option>)}</select></label>
        <label className={`sc-btn${busy ? " ghost" : ""}`}>{busy ? "Uploading…" : "Add a screenshot or PDF"}<input type="file" accept="image/*,application/pdf" hidden disabled={busy} onChange={(e) => { add(e.target.files?.[0]); e.target.value = ""; }} /></label>
      </div>
      {msg ? <p className="bs-err">{msg}</p> : null}
    </>
  );
}
function DocList({ c, token, onC }: { c: Case; token: string; onC: (c: Case) => void }) {
  if (!c.docs?.length) return null;
  return (
    <ul className="bs-have">{c.docs.map((d) => <li key={d.id}>✓ {DOCS.find((x) => x.v === d.kind)?.l || d.kind} <small>{d.name}</small>
      {c.status === "draft" || c.status === "need_info" ? <button onClick={async () => onC(await call<Case>("eff_bal_doc_remove", { p_token: token, p_case: c.id, p_doc: d.id }))}>Remove</button> : null}</li>)}</ul>
  );
}

function Docs({ c, token, onC, a, set }: { c: Case | null; token: string; onC: (c: Case) => void; a: A; set: (k: string, v: unknown) => void }) {
  return (
    <>
      <h2>Your documents</h2>
      <p>Screenshots from your phone are perfect. The more we can see, the better we can help. <b>Cover your Social Security number, birthday and full ID numbers first.</b></p>
      <ul className="bs-doclist">{DOCS.map((d) => <li key={d.v} className={c?.docs.some((x) => x.kind === d.v) ? "have" : ""}>{d.l}</li>)}</ul>
      <Uploader c={c} token={token} onC={onC} />
      {c ? <DocList c={c} token={token} onC={onC} /> : null}
      <label className="bs-tick"><input type="checkbox" checked={!!a.no_docs} onChange={(e) => set("no_docs", e.target.checked)} /> I can&rsquo;t get to my documents right now. I&rsquo;ll send them when EFF asks.</label>
    </>
  );
}

function Cases({ me, reload, startNew, addMore }: { me: Me | null; reload: () => Promise<Me | null>; startNew: () => void; addMore: () => void }) {
  const p = readPass();
  /* Newest first. With more than one screening, the newest one that isn't closed is open and the others wait behind
     a button. */
  const sent = useMemo(() => (me?.cases || []).filter((c) => c.status !== "draft")
    .sort((x, y) => String(y.submitted_at || "").localeCompare(String(x.submitted_at || ""))), [me]);
  const [shown, setShown] = useState<Record<string, boolean>>({});
  if (!me) return <SignIn onIn={reload} startCode={startCode} title={<>See <em>your screening.</em></>} />;
  const lead = (sent.find((c) => c.status !== "closed") || sent[0])?.id;   // the newest one still open, else the newest
  return (
    <section className="bs-cases">
      <h1>My screenings</h1>
      <MoneyDates where="screening" />
      {sent.map((c) => {
        const open = shown[c.id] ?? c.id === lead;
        return <Answer key={c.id} c0={c} token={p?.token || ""} me={me.email} open={open} only={sent.length === 1}
          toggle={() => setShown((x) => ({ ...x, [c.id]: !open }))} reload={reload} addMore={addMore} />;
      })}
      <div className="sc-acts"><button className="sc-btn ghost" onClick={startNew}>Start a new screening</button></div>
    </section>
  );
}

/* One sent screening: its answer, then everything else that belongs to it. The answer is worked out here from what she
   saved (answerFor), in this order: what EFF wrote her (if a person has), a calm box if she said she doesn't feel safe,
   a door to REACH Emergency for food, housing or a shutoff, her money and the gap, her routes as numbered cards (three
   open, the rest behind one button), and last "Want EFF to reach out on your behalf?". Below the answer: EFF's
   letters, her documents, her check-ins and "Write to EFF about this case". */
function Answer({ c0, token, me, open, only, toggle, reload, addMore }: { c0: Case; token: string; me: string; open: boolean; only: boolean; toggle: () => void; reload: () => Promise<Me | null>; addMore: () => void }) {
  const [c, setC] = useState(c0);
  useEffect(() => { setC(c0); }, [c0]);
  const r = useMemo(() => answerFor(c.pre, c.full), [c.pre, c.full]);
  const [all, setAll] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => { if (open) count("screening-answer"); }, [open]);
  const st = STATUS[c.status] || { label: c.status, line: "" };
  const closed = c.status === "closed";
  const emails = c.school_emails || [];
  const last = emails[emails.length - 1];
  const more = r.routes.length - 3;
  return (
    <article className="bs-card bs-ans">
      <small className="bs-count">{c.case_no}{c.submitted_at ? ` · sent ${new Date(c.submitted_at).toLocaleDateString("en-US", { month: "long", day: "numeric" })}` : ""}</small>
      <h2>{st.label}</h2>
      {open && st.line ? <p className="bs-status">{st.line}</p> : null}
      {!only ? <button type="button" className="sc-btn ghost sm" aria-expanded={open} onClick={toggle}>{open ? "Hide this screening" : "Show this screening"}</button> : null}
      {open ? (
        <>
          {r.safety ? (
            <div className="bs-calm" role="note">
              <p><b>Your safety comes first.</b> Call or text <a href="tel:988">988</a> any time, or call <a href="tel:911">911</a> if you&rsquo;re in danger.</p>
              <p>A person from EFF will reach out to you.</p>
            </div>) : null}
          {last && !closed ? <p className="bs-news">EFF contacted your school on {longDay(last.at)}. Waiting to hear back. <a href={`#reach-${c.case_no}`}>See the details</a></p> : null}
          {c.reply_note ? <div className="bs-plan"><h3>From EFF</h3><p>{c.reply_note}</p>{c.plan_steps?.length ? <ol>{c.plan_steps.map((s, i) => <li key={i}>{s}</li>)}</ol> : null}</div> : null}
          {c.status === "need_info" ? <button type="button" className="sc-btn coral" onClick={addMore}>Add what EFF asked for</button> : null}
          {r.needs.length ? <div className="bs-alert soft">For housing, food or a shutoff today, open <Link href="/emergency">REACH Emergency</Link> or call <a href="tel:211">211</a> while we work on the balance.</div> : null}
          {r.money.asked ? <MoneyBox m={r.money} /> : null}

          <section className="bs-sec">
            <h3>Your answer</h3>
            {r.routes.length ? (
              <>
                <p className="bs-lead">{r.routes.length === 1 ? "One step fits what you told us." : `${r.routes.length} steps fit what you told us. Work them in order.`}</p>
                <ol className="bs-routes">{r.routes.slice(0, all ? r.routes.length : 3).map((x, i) => <RouteCard key={x.key} r={x} n={i + 1} />)}</ol>
                {more > 0 && !all ? <button type="button" className="sc-btn ghost bs-morebtn" onClick={() => setAll(true)}>{more === 1 ? "Show 1 more step that fits you" : `Show ${more} more steps that fit you`}</button> : null}
              </>
            ) : closed ? <p className="bs-lead">Your answers didn&rsquo;t point to one clear next step.</p>
              : <p className="bs-lead">Your answers don&rsquo;t point to one clear next step. That happens, and it&rsquo;s okay. Use &ldquo;Write to EFF about this case&rdquo; below and tell us what your school has said so far.</p>}
          </section>

          {/* the school's own FERPA form is the first step of the part below; it is listed here only when that part doesn't show it */}
          {c.school_found ? <SchoolFound f={c.school_found} form={closed || !token || c.school_contact?.ok === false} /> : null}
          {!closed && token ? <ReachOut c={c} token={token} me={me} onC={setC} /> : null}
          {!closed ? <Doors list={r.doors} saidNo={c.school_contact?.ok === false} /> : null}

          <div className="bs-more">
            {closed && emails.length ? (
              <div className="bs-sub">
                <h3>EFF emailed your school</h3>
                <ul className="bs-checkins">{emails.map((m, k) => <li key={k}>EFF contacted your school on {longDay(m.at)}{m.to ? ` (${m.to})` : ""}.</li>)}</ul>
              </div>) : null}
            {c.plan_letters?.length && token ? <Letters c={c} token={token} reload={reload} /> : null}
            <SentDocs c={c} token={token} onC={setC} />
            <CheckIns list={c.checkins || []} />
            {!closed && token ? (
              <div className="bs-write">
                <label className="sc-field"><span>Write to EFF about this case</span><textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="An update, a question, what your school said…" /></label>
                <button type="button" className="sc-btn" disabled={busy || note.trim().length < 5} onClick={async () => { setBusy(true); setMsg(""); try { await call("eff_bal_message", { p_token: token, p_case: c.id, p_note: note }); setNote(""); setMsg("Sent. EFF will read it."); await reload(); } catch (e) { setMsg(e instanceof Error ? e.message : "It didn't send."); } setBusy(false); }}>Send</button>
                {msg ? <p className="sc-small" role="status">{msg}</p> : null}
              </div>) : null}
          </div>
        </>
      ) : null}
    </article>
  );
}

/* All the money she gets for school, what her school charges, and the gap. The numbers are hers; the sentences under
   them come from routes.ts (money.notes). */
function MoneyBox({ m }: { m: Money }) {
  const per = m.period === "term" ? "These amounts are for one term." : m.period === "year" ? "These amounts are for the whole school year." : "";
  const counted = m.lines.some((l) => l.key !== "workstudy");
  const pct = m.gap != null && m.charges ? Math.max(0, Math.min(100, Math.round((m.total / m.charges) * 100))) : null;
  const covered = m.charges != null ? Math.min(m.total, m.charges) : m.total;
  return (
    <section className="bs-sec bs-money">
      <h3>Your money</h3>
      {per ? <p className="sc-small">{per}</p> : null}
      {m.lines.length ? null : <p className="bs-lead">You told us you don&rsquo;t get any money for school right now.</p>}
      {m.lines.length || m.charges != null ? (
        <ul className="bs-lines">
          {m.lines.map((l) => <li key={l.key} className={l.amount == null ? "none" : ""}><span>{l.label}</span><b>{l.amount != null ? usd(l.amount) : l.key === "workstudy" ? "not counted" : "amount not given"}</b></li>)}
          {counted ? <li className="sum"><span>Total you listed</span><b>{usd(m.total)}</b></li> : null}
          {m.charges != null ? <li className="chg"><span>What your school charges</span><b>{usd(m.charges)}</b></li> : null}
        </ul>) : null}
      {pct != null ? (
        <div className="bs-gap">
          <div className="bs-gapbar" role="img" aria-label={m.gap! > 0 ? `${usd(covered)} covered, ${usd(m.gap!)} gap` : `${usd(covered)} covered`}><i style={{ width: `${pct}%` }} /></div>
          <div className="bs-gapkey"><span className="cov">Covered {usd(covered)}</span>{m.gap! > 0 ? <span className="gap">Gap {usd(m.gap!)}</span> : null}</div>
        </div>) : null}
      {m.notes.map((n) => <p key={n} className="bs-money-note">{n}</p>)}
    </section>
  );
}

/* One route: what is going on, what to do, what to bring, and what EFF asks her school for if she says yes below.
   Links open in a new tab so she keeps her place; a link to REACH itself stays on this site. */
function RouteCard({ r, n }: { r: ScreenRoute; n: number }) {
  const href = (u: string) => (u.startsWith(`${REACH_SITE}/`) ? u.slice(REACH_SITE.length) : u);
  return (
    <li className="bs-rt">
      <div className="bs-rt-h"><span className="bs-rt-n" aria-hidden="true">{n}</span><h4>{r.title}</h4></div>
      {r.waiting ? <span className="bs-tag">You already asked</span> : null}
      <p className="bs-rt-why">{r.why}</p>
      {r.steps.length ? <><h5>What to do</h5><ol>{r.steps.map((s) => <li key={s}>{s}</li>)}</ol></> : null}
      {r.bring?.length ? <><h5>Bring</h5><ul>{r.bring.map((b) => <li key={b}>{b}</li>)}</ul></> : null}
      {r.note ? <p className="bs-rt-note">{r.note}</p> : null}
      {r.links?.length ? <p className="bs-rt-links">{r.links.map((l) => <a key={l.href} href={href(l.href)} target="_blank" rel="noopener noreferrer">{l.label}</a>)}</p> : null}
      {r.eff ? <p className="bs-rt-eff"><b>What EFF asks your school:</b> {r.eff}</p> : null}
    </li>
  );
}

/* What else is open to her (routes.ts, doors). Everyone sees it under the steps. A student who told EFF not to contact her
   school sees all of it, because that is everything EFF can offer without her school (31 Dec 2026, Shayna: "we can give them
   the plan but theres nothing else i can do if they dont allow us to"). */
function Doors({ list, saidNo }: { list: Door[]; saidNo: boolean }) {
  const show = list.filter((d) => saidNo || !d.onlyNo);
  if (!show.length) return null;
  const site = (u: string) => (u.startsWith(`${REACH_SITE}/`) ? u.slice(REACH_SITE.length) : u);
  return (
    <section className="bs-sec bs-doors">
      <h3>{saidNo ? "Your plan is yours to work" : "Also open to you"}</h3>
      {saidNo ? <p className="bs-lead">You asked EFF not to contact your school, and we won&rsquo;t. Your steps are above, and you can do every one of them yourself. Here is everything else that&rsquo;s open to you.</p>
        : <p className="bs-lead">If your school&rsquo;s answer isn&rsquo;t enough, these are open to you too.</p>}
      <ul>{show.map((d) => (
        <li key={d.key}>
          <h4>{d.title}</h4>
          <p>{d.text}</p>
          {d.steps?.length ? <ol>{d.steps.map((x) => <li key={x}>{x}</li>)}</ol> : null}
          <a href={site(d.link.href)} target="_blank" rel="noopener noreferrer">{d.link.label}</a>
        </li>))}</ul>
      {saidNo ? <p className="sc-small">Changed your mind? Tap &ldquo;Change my answer&rdquo; above, and we&rsquo;ll write to your school with you copied.</p> : null}
    </section>
  );
}

/* What she has sent, and a way to add more after sending (eff_bal_doc_attach takes files until a case is closed). */
function SentDocs({ c, token, onC }: { c: Case; token: string; onC: (c: Case) => void }) {
  const closed = c.status === "closed";
  if (closed && !c.docs?.length) return null;
  return (
    <div className="bs-sub">
      <h3>Your documents</h3>
      {c.docs?.length ? <DocList c={c} token={token} onC={onC} /> : <p className="sc-small">You haven&rsquo;t added any yet. A screenshot of your balance or your aid offer helps.</p>}
      {!closed && token ? (
        <>
          <p className="sc-small">Adding one? Cover your Social Security number, birthday and full ID numbers first.</p>
          <Uploader c={c} token={token} onC={onC} />
        </>) : null}
    </div>
  );
}

/* Her check-ins (eff_bal_checkins): the ones REACH emailed, what she answered, and when the next one comes. */
const CHECK_Q: Record<string, string> = { before: "Did your hold lift?", after: "Did you get registered?", d30: "How did it go?" };
const CHECK_A: Record<string, string> = { lifted: "Yes, my hold lifted or I'm registered", not_yet: "Not yet", school_said: "My school told me something", stopped: "I don't think I can enroll" };
function CheckIns({ list }: { list: NonNullable<Case["checkins"]> }) {
  const sent = list.filter((k) => k.sent_at);
  const next = list.filter((k) => !k.sent_at && k.due_at && new Date(k.due_at).getTime() > Date.now()).sort((x, y) => x.due_at.localeCompare(y.due_at))[0];
  if (!sent.length && !next) return null;
  return (
    <div className="bs-sub">
      <h3>Check-ins</h3>
      <ul className="bs-checkins">
        {sent.map((k, n) => (
          <li key={n}>{k.answered_at
            ? <>{longDay(k.answered_at)}: we asked &ldquo;{CHECK_Q[k.kind] || "How is it going?"}&rdquo; You answered: {CHECK_A[k.answer || ""] || k.answer || "yes"}.</>
            : <>We emailed you a check-in on {longDay(k.sent_at!)}. Tap the link in that email to answer.</>}</li>))}
        {next ? <li>Your next check-in is planned for around {longDay(next.due_at)}. It comes by email.</li> : null}
      </ul>
    </div>
  );
}

/* The permission she signs (eff_bal_consent_terms), and the fields around it. */
function useTerms(on: boolean) {
  const [terms, setTerms] = useState<Terms | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { if (on && !terms) { setFailed(false); rpc<Terms>("eff_bal_consent_terms", {}).then(setTerms).catch(() => setFailed(true)); } }, [on, terms]);
  return { terms, failed };
}
function TermsText({ terms, school }: { terms: Terms; school: string }) {
  return (
    <>
      <p><b>I allow my school, {school || "my college"}, to share these records with Esther Funds Foundation:</b></p>
      <ul>{terms.records.map((r) => <li key={r}>{r}</li>)}</ul>
      <p><b>Why:</b> {terms.purpose}</p>
      <p><b>Who sees them:</b> {terms.recipients}</p>
      <p><b>How long:</b> {terms.expires}</p>
      {terms.ai ? <p><b>How we use AI:</b> {terms.ai}</p> : null}
    </>
  );
}
function SignFields({ name, setName, agree, setAgree }: { name: string; setName: (s: string) => void; agree: boolean; setAgree: (b: boolean) => void }) {
  return (
    <>
      <label className="bs-sign"><span>Type your full name to sign</span><input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
      <label className="bs-check"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> <span>I agree. Signing here, with today&apos;s date, counts as my written consent.</span></label>
    </>
  );
}
const signedLine = (c: Case) => `You gave EFF permission on ${longDay(c.consent!.signed_at)}, signed as ${c.consent!.name}.`;

/* The office addresses EFF's guide has for her college. The function may not be live yet, so this fails quietly. */
function useOffices(unitid: number) {
  const [o, setO] = useState<Offices | null>(null);
  useEffect(() => {
    let on = true; setO(null);
    if (!unitid) return;
    rpc<Offices | null>("eff_screen_offices", { p_unitid: unitid }).then((x) => { if (on) setO(x && Array.isArray(x.offices) && x.offices.length ? x : null); }).catch(() => {});
    return () => { on = false; };
  }, [unitid]);
  return o;
}
const OFFICES_REACH = ["Financial aid", "Bursar or student accounts", "Not sure"];
/* The saved label, as one of the choices on this list. */
const officeIn = (list: string[], v: string | null | undefined) => {
  const t = String(v || "");
  if (list.includes(t)) return t;
  return (/bursar|account|business|cashier/i.test(t) ? list.find((x) => /bursar/i.test(x)) : /aid/i.test(t) ? list.find((x) => /aid/i.test(x)) : t ? list.find((x) => /not sure/i.test(x)) : null) || list[0];
};
function ContactFields({ list, office, setOffice, name, setName, email, setEmail, found }: {
  list: string[]; office: string; setOffice: (s: string) => void; name: string; setName: (s: string) => void; email: string; setEmail: (s: string) => void; found: Offices | null;
}) {
  return (
    <>
      <label className="bs-sign"><span>Which office? (if you know)</span>
        <select value={office} onChange={(e) => setOffice(e.target.value)}>{list.map((o) => <option key={o}>{o}</option>)}</select></label>
      <label className="bs-sign"><span>Someone you&apos;ve talked to there (optional)</span><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ms. Johnson, financial aid counselor" /></label>
      <label className="bs-sign"><span>Their email (optional, we&apos;ll find it if you don&apos;t know)</span><input type="email" inputMode="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      {found ? (
        <div className="bs-chips">
          <small>From {found.name}&rsquo;s own website. Tap one to use it.</small>
          {found.offices.map((o) => (
            <button type="button" key={o.email} className={`bs-chip${email.trim().toLowerCase() === o.email.toLowerCase() ? " on" : ""}`} aria-pressed={email.trim().toLowerCase() === o.email.toLowerCase()}
              onClick={() => { setEmail(o.email); setOffice(list.find((x) => (o.kind === "bursar" ? /bursar/i : /aid/i).test(x)) || office); }}><b>{o.office}</b><span>{o.email}</span></button>))}
        </div>) : null}
    </>
  );
}

/* What EFF found on her school's own website: read by EFF's lookup, and kept only when the words are on the school's page.
   Shown in the school's own words, with the page, so she can use it today without waiting for anyone. */
const FOUND_LABEL: Record<string, string> = { emergency: "Emergency money", completion: "Help with a leftover balance", hold_limit: "What you can owe and still register", plan: "Payment plan", dates: "Dates",
  reinstate: "Getting your classes back", returning: "Help with an old balance", pj: "Special circumstances review", coa: "Cost of attendance adjustment", sap: "SAP appeal", plus: "After a Parent PLUS denial", loans: "Accepting your loans",
  late_fee: "Late fees", charge_appeal: "Taking charges off", residency: "In-state tuition", no_fafsa: "Help without a FAFSA", transcript: "Your transcript", release: "Your school\u2019s own FERPA form" };
const FOUND_ORDER = Object.keys(FOUND_LABEL);
function SchoolFound({ f, form }: { f: Found; form: boolean }) {
  const facts = [...(f.facts || [])].filter((x) => FOUND_LABEL[x.topic] && (form || x.topic !== "release")).sort((x, y) => FOUND_ORDER.indexOf(x.topic) - FOUND_ORDER.indexOf(y.topic)).slice(0, 7);
  const offices = (f.offices || []).slice(0, 3);
  if (!facts.length && !offices.length) return null;
  return (
    <section className="bs-sec bs-found">
      <h3>What we found at your school</h3>
      <p className="sc-small">From {f.name}&rsquo;s own website, read {longDay(f.looked_at)}. These are your school&rsquo;s words. Open the page before you count on it.</p>
      {facts.length ? <ul>{facts.map((x, k) => (
        <li key={k}>
          <small>{FOUND_LABEL[x.topic]}</small>
          {x.name ? <b>{x.name}</b> : null}
          <q>{x.quote}</q>
          <a href={x.apply_url || x.source_url} target="_blank" rel="noreferrer">Open the page</a>
        </li>))}</ul> : null}
      {offices.length ? <div className="bs-found-of">{offices.map((o) => <p key={o.email}><b>{o.name}</b><br /><a href={`mailto:${o.email}`}>{o.email}</a>{o.phone ? <> · <a href={`tel:${o.phone.replace(/[^0-9+]/g, "")}`}>{o.phone}</a></> : null}</p>)}</div> : null}
    </section>
  );
}

/* Her school's own FERPA release form (31 Dec 2026, Shayna: students "need to actually go and do this with their school
   first"). Until it is on file the school can only talk with her. The link is the one EFF's lookup read on the school's
   own website, a form before a page about it; without one she gets where to look. */
const releaseForm = (f: Found | null | undefined) => {
  const all = (f?.facts || []).filter((x) => x.topic === "release" && /^https:\/\/\S+$/i.test(x.apply_url || x.source_url || ""));
  const x = all.find((y) => y.apply_url) || all[0];
  return x ? { url: x.apply_url || x.source_url, name: x.name, form: Boolean(x.apply_url) } : null;
};
function SchoolForm({ f, school }: { f: Found | null | undefined; school: string }) {
  const k = releaseForm(f);
  return (
    <>
      {k ? (
        <>
          <a className="sc-btn bs-form-open" href={k.url} target="_blank" rel="noreferrer">Open {school && school.length <= 26 ? `${school}\u2019s` : "your school\u2019s"} {k.form ? "form" : "page"}</a>
          {!k.form && k.name ? <p>Then find &ldquo;{k.name}&rdquo; on that page.</p> : null}
        </>
      ) : <p>Look in your student portal for &ldquo;FERPA release&rdquo;, &ldquo;proxy access&rdquo; or &ldquo;third-party access&rdquo;, or ask the Registrar&rsquo;s office.</p>}
      <p>Name <b>Esther Funds Foundation (Shayna Vincent)</b>, <a href="mailto:nationals@estherfundsinc.org">nationals@estherfundsinc.org</a>, for your student account and financial aid. If it needs our address, phone or signature, email it to us and we&rsquo;ll fill in our part.</p>
    </>
  );
}
const FORM_SAID = [["on_file", "Yes, I filed it"], ["will", "I\u2019ll file it today"], ["cant", "I can\u2019t find it"]] as const;

/* "Want EFF to contact your school for you?" The last part of her answer (29 Dec 2026, Shayna: "ask them in the very end
   want eff to reach out on your behalf"; "let them know that EFF has contacted their school and we're still awaiting
   to hear back"). Yes or no, the office, and the permission signed right here: one button saves both
   (eff_bal_consent_sign, then eff_bal_school_contact). Under a saved yes it says whether EFF has contacted her school
   yet (school_emails) and that we are waiting to hear back. She can change her answer, withdraw the permission
   (eff_bal_consent_revoke) and tell us about her school's own release form (eff_bal_school_release).
   Since 31 Dec 2026 the FERPA permission is part of the question (Shayna: "ask for ferpa in the question"), and the page
   says where EFF is: looking up the school, a person reading it first, or sent (outreach_state).
   Later that day the school's own form became step 1 (FAMU: "We do not have a [FERPA] form on file ... We cannot discuss"
   it with anyone but the student; Shayna: "he's right"). EFF still writes without it, and the answers come to her until
   it is on file. Her answer about it is saved before the yes, so the email to the school says the right thing.
   Under FERPA (34 CFR 99.30) a college can tell EFF about her records only with her signed, dated consent naming the
   records, the purpose and who receives them. EFF writes only after a yes and a signed permission, she is copied on
   every email, and the email never offers money. */
function ReachOut({ c, token, me, onC }: { c: Case; token: string; me: string; onC: (c: Case) => void }) {
  const sc = c.school_contact || null;
  const signed = Boolean(c.consent_active && c.consent);
  const emails = c.school_emails || [];
  const unitid = [c.unitid, c.full?.unitid, c.pre?.unitid].map((v) => Number(v)).find((v) => v > 0) || 0;
  const school = String(c.full?.school || c.pre?.school || "").trim();
  const [edit, setEdit] = useState(!sc);
  const [yes, setYes] = useState<boolean | null>(sc ? sc.ok : null);
  const [office, setOffice] = useState(officeIn(OFFICES_REACH, sc?.office || "Financial aid"));
  const [name, setName] = useState(sc?.name || "");
  const [email, setEmail] = useState(sc?.email || "");
  const [sign, setSign] = useState("");
  const [agree, setAgree] = useState(false);
  const [rel, setRel] = useState<Case["school_release"]>(c.school_release || null);   // her school's own form
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null);
  const found = useOffices(edit && yes === true ? unitid : 0);
  const { terms, failed } = useTerms(edit && yes === true && !signed);
  const mail = email.trim().toLowerCase();
  const own = mail !== "" && mail === me.trim().toLowerCase();
  const bad = mail !== "" && !EMAIL_RE.test(mail);
  const signOk = signed || (agree && sign.trim().length >= 4 && /\s/.test(sign.trim()) && Boolean(terms));
  const fail = (e: unknown) => setMsg({ t: e instanceof Error ? e.message : "That didn't save.", bad: true });
  const change = (v: boolean) => { setYes(v); setRel(c.school_release || null); setEdit(true); setMsg(null); };
  const save = async (ok: boolean) => {
    setBusy(true); setMsg(null);
    try {
      if (ok && !signed) onC(await call<Case>("eff_bal_consent_sign", { p_token: token, p_case: c.id, p_name: sign.trim(), p_agree: true }));
      if (ok && rel && rel !== c.school_release) onC(await call<Case>("eff_bal_school_release", { p_token: token, p_case: c.id, p_status: rel }));
      onC(await call<Case>("eff_bal_school_contact", { p_token: token, p_case: c.id, p_ok: ok, p_office: ok ? office : "", p_name: ok ? name.trim() : "", p_email: ok ? mail : "" }));
      setEdit(false); setSign(""); setAgree(false);
    } catch (e) { fail(e); }
    setBusy(false);
  };
  const act = async (fn: string, args: Record<string, unknown>, done: string) => {
    setBusy(true); setMsg(null);
    try { onC(await call<Case>(fn, { p_token: token, p_case: c.id, ...args })); setMsg({ t: done }); }
    catch (e) { fail(e); }
    setBusy(false);
  };
  /* What EFF has done so far, for a student who said yes. */
  const asks = c.outreach_asks || [];
  const status = emails.length ? (
    <div className="bs-wait" role="status">
      {emails.length === 1
        ? <p><b>EFF contacted your school on {longDay(emails[0].at)}</b>{emails[0].to ? ` (${emails[0].to})` : ""}. You were copied.</p>
        : emails.map((m, k) => <p key={k}><b>EFF contacted your school on {longDay(m.at)}</b>{m.to ? ` (${m.to})` : ""}.</p>)}
      <p>We&rsquo;re waiting to hear back{c.school_found?.closed_until ? `. Their website says they reopen ${longDay(c.school_found.closed_until + "T12:00:00")}` : ""}. When they answer, reply to all so we see it too.</p>
      {asks.length ? <details><summary>What we asked</summary><ol>{asks.map((q) => <li key={q.key}>{q.text}</li>)}</ol></details> : null}
    </div>
  ) : null;
  /* Yes and signed, and the email hasn't gone yet: three steps, with the one that is happening now. */
  const waiting = (
    <ol className="bs-track" role="status">
      <li className="done"><b>You gave your FERPA permission</b></li>
      <li className="now"><b>{c.outreach_state === "person" ? "A person at EFF is reading it before it goes" : `We're looking up ${school || "your school"} and writing the email`}</b><span>You&rsquo;ll get a copy when it goes, and this page will say so.{c.school_release === "on_file" ? " You don\u2019t have to do anything." : ""}</span></li>
      <li><b>Your school answers</b><span>Work your steps above while you wait.</span></li>
    </ol>
  );
  /* Her school's own form, for as long as EFF may write to her school: still to do, or on file. */
  const schoolForm = c.school_release === "on_file" ? (
    <div className="bs-perm bs-form">
      <h4>✓ Your school&rsquo;s own FERPA form is on file</h4>
      <p>{emails.length ? "Reply to all on our email and tell your school it\u2019s on file. Then they can answer us too." : "That lets your school answer us too."}</p>
      <button type="button" className="sc-btn ghost sm" disabled={busy} onClick={() => act("eff_bal_school_release", { p_status: "will" }, "Changed.")}>It isn&rsquo;t on file yet</button>
    </div>
  ) : (
    <div className="bs-perm bs-form">
      <span className="bs-tag">Do this first · not on file yet</span>
      <h4>Your school&rsquo;s own FERPA form</h4>
      <p>Your school can&rsquo;t talk with EFF about your account until its own release form is on file.</p>
      <SchoolForm f={c.school_found} school={school} />
      <button type="button" className={`sc-btn${releaseForm(c.school_found) ? " ghost" : ""}`} disabled={busy} onClick={() => act("eff_bal_school_release", { p_status: "on_file" }, "Saved. Thank you.")}>It&rsquo;s on file now</button>
    </div>
  );
  return (
    <section className="bs-sec bs-reach" id={`reach-${c.case_no}`}>
      {/* Once she has said yes and signed, the page stops asking and only says where it is. */}
      <h3>{!edit && sc?.ok && signed ? "EFF and your school" : "Want EFF to contact your school for you?"}</h3>
      {!edit && sc?.ok && signed ? null : <p>We look up your school, find the right offices, and ask for what&rsquo;s on your steps above. You&rsquo;re copied on every email, so you see every word we send and every answer. The email never offers money, and your school decides.</p>}
      {!edit && sc ? (
        <>
          {sc.ok && signed ? schoolForm : null}
          {sc.ok && signed ? (
            <div className="bs-saved">
              <p><b>✓ You said yes, and your FERPA permission is signed.</b></p>
              {sc.name || sc.email ? <p>{[officeIn(OFFICES_REACH, sc.office), sc.name, sc.email].filter(Boolean).join(" · ")}</p> : null}
              {status || waiting}
              <p className="sc-small">{signedLine(c)}</p>
              <div className="sc-acts">
                <button type="button" className="sc-btn ghost sm" disabled={busy} onClick={() => change(true)}>Change my answer</button>
                <button type="button" className="sc-btn ghost sm" disabled={busy} onClick={() => act("eff_bal_consent_revoke", {}, "Withdrawn. EFF won't ask your school about your records.")}>Withdraw my permission</button>
              </div>
            </div>
          ) : sc.ok ? (
            <div className="bs-saved">
              <p><b>{c.consent?.revoked_at ? `You withdrew your permission on ${longDay(c.consent.revoked_at)}. EFF won't contact your school unless you sign again.` : "You said yes. EFF needs your signed FERPA permission before we can write to your school."}</b></p>
              {status}
              <div className="sc-acts">
                <button type="button" className="sc-btn sm" disabled={busy} onClick={() => change(true)}>Sign my FERPA permission</button>
                <button type="button" className="sc-btn ghost sm" disabled={busy} onClick={() => save(false)}>No, I&rsquo;ll do it myself</button>
              </div>
            </div>
          ) : (
            <div className="bs-saved">
              <p><b>✓ Saved. We won&rsquo;t contact your school.</b></p>
              {status}
              {signed ? <p className="sc-small">{signedLine(c)}</p> : null}
              <div className="sc-acts">
                <button type="button" className="sc-btn ghost sm" disabled={busy} onClick={() => change(false)}>Change my answer</button>
                {signed ? <button type="button" className="sc-btn ghost sm" disabled={busy} onClick={() => act("eff_bal_consent_revoke", {}, "Withdrawn. EFF won't ask your school about your records.")}>Withdraw my permission</button> : null}
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          {status}
          {signed ? null : <p className="bs-ferpa"><b>If you say yes, there are two short FERPA steps.</b> FERPA is the federal law that keeps your school from talking about your account with anyone you haven&rsquo;t named. First your school&rsquo;s own form, then your permission for EFF.</p>}
          <div className="bs-yn" role="radiogroup" aria-label="Want EFF to contact your school for you? There are two short FERPA steps.">
            <button type="button" role="radio" aria-checked={yes === true} className={yes === true ? "on" : ""} onClick={() => setYes(true)}>{signed ? "Yes, contact my school" : "Yes, contact my school. I\u2019ll sign my FERPA permission."}</button>
            <button type="button" role="radio" aria-checked={yes === false} className={yes === false ? "on" : ""} onClick={() => setYes(false)}>No, I&rsquo;ll do it myself</button>
          </div>
          {yes === true ? (
            <>
              <div className="bs-perm bs-form">
                <span className="bs-tag">Step 1 · do this first</span>
                <h4>Your school&rsquo;s own FERPA form</h4>
                <p>Your school can&rsquo;t talk with EFF about your account until its own release form is on file. File it first, then we can get real answers.</p>
                <SchoolForm f={c.school_found} school={school} />
                <p><b>Did you file it?</b></p>
                <div className="bs-yn bs-three" role="radiogroup" aria-label="Did you file your school's own FERPA form?">
                  {FORM_SAID.map(([k, l]) => <button type="button" key={k} role="radio" aria-checked={rel === k} className={rel === k ? "on" : ""} onClick={() => setRel(k)}>{l}</button>)}
                </div>
                {rel ? <p role="status">{rel === "on_file" ? "Good. That lets your school answer us too." : "That\u2019s okay, keep going. We\u2019ll still write to your school, and its answers come to you until the form is on file."}</p> : null}
              </div>
              <div className="bs-perm">
                <span className="bs-tag">Step 2</span>
                <h4>Your FERPA permission for EFF</h4>
                {signed ? <p className="bs-ok">✓ {signedLine(c)}</p> : (
                  <>
                    {terms ? (
                      <>
                        <TermsText terms={terms} school={school} />
                        <SignFields name={sign} setName={setSign} agree={agree} setAgree={setAgree} />
                      </>
                    ) : <p className="sc-small">{failed ? "The permission didn't load. Check your connection and try again." : "Loading…"}</p>}
                  </>
                )}
              </div>
              <details className="bs-someone" open={Boolean(name || email)}>
                <summary>Already talking to someone there? Add them (optional)</summary>
                <ContactFields list={OFFICES_REACH} office={office} setOffice={setOffice} name={name} setName={setName} email={email} setEmail={setEmail} found={found} />
                {own ? <p className="bs-err">That&rsquo;s your own address. Give the office&rsquo;s address, or leave it empty.</p>
                  : bad ? <p className="bs-err">That email address doesn&rsquo;t look right.</p> : null}
              </details>
              <div className="sc-acts">
                <button type="button" className="sc-btn" disabled={busy || own || bad || !rel || !signOk} onClick={() => save(true)}>{busy ? "Saving…" : signed ? "Yes, contact my school" : "Sign and contact my school"}</button>
                {sc ? <button type="button" className="sc-btn ghost" disabled={busy} onClick={() => { setEdit(false); setMsg(null); }}>Cancel</button> : null}
              </div>
              {(!rel || !signOk) && !busy ? <p className="sc-small">{!rel ? "Answer step 1 first." : "Type your full name and tick the box to sign."}</p> : null}
            </>
          ) : yes === false ? (
            <div className="sc-acts">
              <button type="button" className="sc-btn" disabled={busy} onClick={() => save(false)}>{busy ? "Saving…" : "Save my answer"}</button>
              {sc ? <button type="button" className="sc-btn ghost" disabled={busy} onClick={() => { setEdit(false); setMsg(null); }}>Cancel</button> : null}
            </div>
          ) : null}
        </>
      )}
      {msg ? <p className={msg.bad ? "bs-err" : "sc-small"} role="status">{msg.t}</p> : null}
      <p className="sc-small bs-decides">EFF teaches and navigates. Your school&rsquo;s financial aid office decides.</p>
    </section>
  );
}

/* Her letters (Case Plan, 4 Dec 2026). EFF writes them from her answers; she fills in every [bracket] and sends each one
   herself (copy, or open in her own email), or presses "Send it for me": REACH sends it from "<her name> via REACH",
   replies come to her, and she is copied (eff_bal_letter_send). EFF never speaks for her account here. */
function Letters({ c, token, reload }: { c: Case; token: string; reload: () => Promise<Me | null> }) {
  const [open, setOpen] = useState<string | null>(null);
  const [edit, setEdit] = useState<Record<string, { subject: string; body: string; to: string }>>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const letters = c.plan_letters || [];
  const get = (l: Letter) => edit[l.key] || { subject: l.subject, body: l.body, to: "" };
  const put = (l: Letter, patch: Partial<{ subject: string; body: string; to: string }>) => setEdit((x) => ({ ...x, [l.key]: { ...get(l), ...patch } }));
  const brackets = (t: string) => (t.match(/\[[^\]]*\]/g) || []).length;
  return (
    <div className="bs-letters">
      <h3>Your letters</h3>
      <p className="sc-small">EFF wrote {letters.length === 1 ? "this letter" : `these ${letters.length} letters`} for you from your answers. Fill in everything in [brackets] (or delete what doesn&rsquo;t fit), then send each one to the office it&rsquo;s for. You can send it from your own email, or press &ldquo;Send it for me&rdquo;: we send it with your name, replies come straight to you, and you get a copy.</p>
      {letters.map((l) => {
        const v = get(l); const left = brackets(v.subject) + brackets(v.body);
        const sent = (c.letter_sends || []).filter((x) => x.key === l.key);
        return (
          <div key={l.key} className={`bs-letter${open === l.key ? " on" : ""}`}>
            <button className="bs-letter-h" onClick={() => setOpen(open === l.key ? null : l.key)}>
              <b>{l.title}</b><span>To: {l.office}{sent.length ? ` · sent to ${sent.map((x) => x.to).join(", ")}` : ""}</span>
            </button>
            {open === l.key ? (
              <div className="bs-letter-b">
                <label className="sc-field"><span>Subject</span><input value={v.subject} onChange={(e) => put(l, { subject: e.target.value })} /></label>
                <label className="sc-field"><span>Letter</span><textarea rows={12} value={v.body} onChange={(e) => put(l, { body: e.target.value })} /></label>
                {left ? <p className="sc-small bs-warn">{left} thing{left === 1 ? "" : "s"} in [brackets] still to fill in.</p> : <p className="sc-small">Ready to send.</p>}
                <label className="sc-field"><span>The {l.office.toLowerCase()} office&rsquo;s email</span><input type="email" value={v.to} onChange={(e) => put(l, { to: e.target.value })} placeholder="finaid@yourschool.edu" /></label>
                <div className="sc-acts">
                  <button className="sc-btn" disabled={busy || !!left || !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(v.to.trim())} onClick={async () => {
                    if (!window.confirm(`Send this letter to ${v.to.trim()}? It goes out with your name, replies come to you, and you get a copy.`)) return;
                    setBusy(true); setMsg("");
                    try { await call("eff_bal_letter_send", { p_token: token, p_case: c.id, p_key: l.key, p_to: v.to.trim(), p_subject: v.subject, p_body: v.body }); fetch(`${MYEFF}/api/email/flush`, { method: "POST" }).catch(() => null); setMsg(`Sent to ${v.to.trim()}. Check your email for your copy.`); await reload(); }
                    catch (e) { setMsg(e instanceof Error ? e.message : "It didn't send."); }
                    setBusy(false);
                  }}>Send it for me</button>
                  <a className="sc-btn ghost" href={`mailto:${encodeURIComponent(v.to.trim())}?subject=${encodeURIComponent(v.subject)}&body=${encodeURIComponent(v.body)}`}>Open in my email</a>
                  <button className="sc-btn ghost" onClick={() => { navigator.clipboard?.writeText(`${v.subject}\n\n${v.body}`).then(() => setMsg("Copied."), () => setMsg("Select the letter and copy it.")); }}>Copy</button>
                </div>
              </div>) : null}
          </div>
        );
      })}
      {msg ? <p className="sc-small">{msg}</p> : null}
      <p className="sc-small">EFF teaches and navigates. Your school&rsquo;s financial aid office decides.</p>
    </div>
  );
}
