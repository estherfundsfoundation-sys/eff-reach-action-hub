"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { call, readPass, startCode, SignedOut, type Blocked } from "../../myreach/pass";
import NoBox from "./NoBox";
import MoneyDates from "../../myreach/MoneyDates";
import AiNote from "../../myreach/AiNote";
import { SignIn } from "../../account/SignIn";

/* Early access to a closed EFF program (Shayna, 20 Dec 2026: "provide tool where students can request early access
   by invite only"). A student whose bill is due before the program opens asks here: what it's for, how much, when
   it's due and why it can't wait. Since 31 Dec 2026 EFF's AI helper reads it within minutes (MyEFF lib/early-review.ts):
   it invites the ones the grant covers (a private link that works only for her email), points a school balance to Balance
   Screening, and leaves the rest for a person in MyEFF (/approve, National → Programs).
   Reader eff_reach_access_me (works signed out too); writes eff_reach_access_request / eff_reach_access_withdraw. */

type Req = {
  ref: string; status: "waiting" | "invited" | "declined" | "withdrawn" | "expired"; need: string; amount: number; due_on: string;
  term_starts_on: string | null; why: string; first_name: string | null; last_name: string | null; school: string | null;
  note: string | null; created_at: string; decided_at: string | null; invite: { code: string; expires_at: string; live: boolean } | null;
};
type View = {
  offered: boolean; program?: string; name?: string; needs?: string[]; opens_on?: string | null; max_amount?: number; max_days_ahead?: number;
  me?: { first_name: string | null; last_name: string | null; school: string | null } | null;
  request?: Req; applied?: { status: string; number: string; reopen_on: string | null };
  blocked?: Blocked[]; blocked_heading?: string | null;
  /* One grant per student this cycle (22 Dec 2026): the question asked first, and whether this account already had one
     (same email, verified college email or phone, worked out in eff_reach_access_me). */
  prior_q?: { label: string; help?: string | null; no: string } | null;
  already_awarded?: boolean; already_awarded_note?: string | null;
};
type Form = { prior: string; first_name: string; last_name: string; school: string; need: string; amount: string; due_on: string; term_starts_on: string; why: string };

const EMPTY: Form = { prior: "", first_name: "", last_name: "", school: "", need: "", amount: "", due_on: "", term_starts_on: "", why: "" };
const ymd = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "America/New_York" });
const addDays = (s: string, n: number) => { const d = new Date(s + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const day = (s: string) => new Date(s.length === 10 ? s + "T12:00:00Z" : s).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: s.length === 10 ? "UTC" : "America/New_York" });
const short = (n: string) => n.replace(/\s*\(up to [^)]*\)\s*$/, "");
const capOf = (n: string, max: number) => { const m = n.match(/up to \$([0-9,]+)/); return m ? Number(m[1].replace(/,/g, "")) : max; };
const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

export default function EarlyAccess({ program, signedIn, onSignedIn }: { program: string; signedIn: boolean | null; onSignedIn: () => void }) {
  const [v, setV] = useState<View | null>(null);
  const [f, setF] = useState<Form>(EMPTY);
  const [editing, setEditing] = useState(false);
  const [signing, setSigning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const pass = readPass();
    let x: View | null = null;
    try { x = await call<View>("eff_reach_access_me", { p_token: pass?.token || null, p_program: program }); }
    catch (e) {
      if (e instanceof SignedOut) x = await call<View>("eff_reach_access_me", { p_token: null, p_program: program }).catch(() => null);
    }
    setV(x);
    if (x) {
      const r = x.request && x.request.status === "waiting" ? x.request : null;
      setF({
        prior: "", first_name: r?.first_name || x.me?.first_name || "", last_name: r?.last_name || x.me?.last_name || "", school: r?.school || x.me?.school || "",
        need: r?.need || "", amount: r ? String(r.amount) : "", due_on: r?.due_on || "", term_starts_on: r?.term_starts_on || "", why: r?.why || "",
      });
    }
  }, [program]);
  useEffect(() => { void load(); }, [load, signedIn]);
  useEffect(() => { if (v && typeof window !== "undefined" && window.location.hash === "#early") document.getElementById("early")?.scrollIntoView({ block: "start" }); }, [v]);

  if (!v || !v.offered) return null;
  const a = v.applied;
  if (a && ["awarded", "submitted", "reviewing", "more_info"].includes(a.status)) return null;

  const today = ymd(new Date());
  const r = v.request;
  const cap = f.need ? capOf(f.need, v.max_amount || 500) : (v.max_amount || 500);
  let maxDue = addDays(today, v.max_days_ahead || 90);
  if (v.opens_on) { const before = addDays(v.opens_on, -1); if (before < maxDue) maxDue = before; }
  const waitUntil = a?.status === "not_selected" && a.reopen_on && a.reopen_on > today ? a.reopen_on : null;
  // Something EFF can't pay for (tuition, a school balance, rent...): an automatic no right here, nothing is sent.
  const noPick = (v.blocked || []).find((b) => b.label === f.need) || null;
  /* Already had an EFF Emergency Grant this cycle: a no on the spot, nothing is sent. */
  const priorNo = Boolean(v.prior_q) && f.prior === "Yes";
  const priorOk = !v.prior_q || f.prior === "No";
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => { setF({ ...f, [k]: e.target.value }); setErr(""); };

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const pass = readPass(); if (!pass) { setSigning(true); return; }
    if (priorNo) return;
    if (!priorOk) { setErr("Answer the first question."); return; }
    if (!f.need) { setErr("Choose what the bill is for."); return; }
    if (noPick) return;
    if (!f.amount || Number(f.amount) < 1) { setErr("Enter how much you need, in dollars."); return; }
    if (Number(f.amount) > cap) { setErr(`For this, EFF can help with up to ${money(cap)}.`); return; }
    if (!f.due_on) { setErr("Enter the date it's due."); return; }
    if (f.why.trim().length < 20) { setErr("Tell us in a sentence or two why it can't wait."); return; }
    setBusy(true); setErr("");
    try {
      const x = await call<View>("eff_reach_access_request", { p_token: pass.token, p_program: program, p: { ...f, prior_award: f.prior } });
      setV(x); setEditing(false);
      document.getElementById("early")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (e2) {
      if (e2 instanceof SignedOut) { setSigning(true); setErr("Sign in again to send it."); }
      else setErr(e2 instanceof Error ? e2.message : "That didn't send. Try again.");
    }
    setBusy(false);
  }
  async function withdraw() {
    const pass = readPass(); if (!pass) return;
    if (!window.confirm("Take back your early access request?")) return;
    setBusy(true);
    try { setV(await call<View>("eff_reach_access_withdraw", { p_token: pass.token, p_program: program })); setF({ ...f, need: "", amount: "", due_on: "", term_starts_on: "", why: "" }); }
    catch (e2) { setErr(e2 instanceof Error ? e2.message : "That didn't work."); }
    setBusy(false);
  }

  const head = (
    <>
      <p className="ea-kick">Early access · by invitation only</p>
      <h2>Bill due before we open?</h2>
    </>
  );

  /* already had a grant this cycle: say so plainly, with somewhere to go */
  if (v.already_awarded) {
    const note = v.already_awarded_note || "EFF already gave you an Emergency Grant for Spring 2027, and EFF gives one per student, so you can't ask for another one.";
    const cut = note.indexOf(". ");
    return (
      <section className="sc-box ea" id="early">
        {head}
        <div className="ap-no" role="alert">
          <b>{cut > 0 ? note.slice(0, cut + 1) : note}</b>
          {cut > 0 ? <span>{note.slice(cut + 2)}</span> : null}
          <a className="sc-btn" href="/emergency">Get help with REACH Emergency</a>
          <small>REACH Emergency builds you a free plan with help near your school.</small>
        </div>
      </section>
    );
  }

  /* invited: her private link */
  if (r?.status === "invited" && r.invite?.live) {
    return (
      <section className="sc-box ea ea-yes" id="early">
        <p className="ea-kick">Early access · {r.ref}</p>
        <h2>You&rsquo;re invited.</h2>
        <p>EFF opened the {v.name} early, just for you. Your private link works only while you&rsquo;re signed in with this email, and it&rsquo;s good until {day(r.invite.expires_at)}.</p>
        {waitUntil ? <p className="sc-small">Because EFF answered your last request, you can send a new one starting {day(waitUntil)}.</p> : null}
        <MoneyDates where="early" />
        <p className="ea-acts"><a className="sc-btn coral" href={`/apply/${program}?invite=${r.invite.code}`}>Start my application</a></p>
        <p className="sc-small" style={{ margin: 0 }}>Applying doesn&rsquo;t mean you&rsquo;ll be approved. A person at EFF makes every decision about money.</p>
      </section>
    );
  }

  /* waiting: what she asked, and that a person reads it */
  if (r?.status === "waiting" && !editing) {
    return (
      <section className="sc-box ea" id="early">
        {head}
        <div className="ea-have">
          <p className="ea-have-top"><b>We have your request</b><span>{r.ref}</span></p>
          <ul>
            <li><span>For</span>{short(r.need)}</li>
            <li><span>Amount</span>{money(r.amount)}</li>
            <li><span>Due</span>{day(r.due_on)}</li>
            {r.term_starts_on ? <li><span>Classes start</span>{day(r.term_starts_on)}</li> : null}
          </ul>
          <blockquote>{r.why}</blockquote>
        </div>
        <p>If you&rsquo;re invited, we&rsquo;ll email you a private link, and it will show here too. Asking doesn&rsquo;t mean you&rsquo;ll be invited.</p>
        <MoneyDates where="early" />
        <p className="ea-tip"><b>Did EFF ask you for proof?</b> Upload it on the <Link href="/proof">Send your proof</Link> page. No need to email it.</p>
        {err ? <p className="ea-err" role="alert">{err}</p> : null}
        <p className="ea-acts">
          <button type="button" className="sc-btn ghost sm" onClick={() => setEditing(true)} disabled={busy}>Change my request</button>
          <button type="button" className="ea-link" onClick={withdraw} disabled={busy}>Take it back</button>
        </p>
      </section>
    );
  }

  return (
    <section className="sc-box ea" id="early">
      {head}
      <p>The {v.name} is closed right now{v.opens_on ? ` and opens on ${day(v.opens_on)}` : ""}. If you have a bill due before it opens, you can ask EFF to let you apply early. Asking doesn&rsquo;t mean you&rsquo;ll be invited.</p>
      <MoneyDates where="early" />

      {r?.status === "declined" ? (
        <div className="ea-said">
          <p><b>EFF answered your request ({r.ref}).</b></p>
          {r.note ? <blockquote>{r.note}</blockquote> : null}
          <p className="sc-small" style={{ margin: 0 }}>Get an email the day it opens: <Link href="/notify">be notified</Link>. Need help right now? <Link href="/emergency">REACH Emergency</Link> can help you find support near your campus.</p>
        </div>
      ) : null}
      {r?.status === "invited" && r.invite && !r.invite.live ? <p className="sc-note">Your invitation expired on {day(r.invite.expires_at)}. You can ask again below.</p> : null}

      {signedIn === false || !readPass() ? (
        signing ? (
          <SignIn onIn={() => { setSigning(false); onSignedIn(); void load(); }} startCode={startCode} title={<>Sign in to <em>ask.</em></>} />
        ) : (
          <p className="ea-acts"><button type="button" className="sc-btn" onClick={() => setSigning(true)}>Sign in to ask</button><span className="sc-small">A code to your email, no password.</span></p>
        )
      ) : r?.status === "declined" && r.decided_at && new Date(r.decided_at).getTime() > Date.now() - 14 * 86400000 ? null : (
        <form className="ea-form" onSubmit={send} noValidate>
          {waitUntil ? <p className="sc-note">Because EFF answered your last request, a new one can be sent starting {day(waitUntil)}. You can still ask now, and an invitation would let you send it then.</p> : null}
          {v.prior_q ? (
            <div className="ea-q">
              <p className="ea-q-l">{v.prior_q.label}</p>
              {v.prior_q.help ? <span className="ea-hint">{v.prior_q.help}</span> : null}
              <div className="sc-pills">{["Yes", "No"].map((o) => <button type="button" key={o} className={`sc-pill${f.prior === o ? " on" : ""}`} aria-pressed={f.prior === o} onClick={() => { setF({ ...f, prior: o }); setErr(""); }}>{o}</button>)}</div>
            </div>
          ) : null}
          {priorNo && v.prior_q ? (
            <div className="ap-no" role="alert">
              <b>{v.prior_q.no}</b>
              <a className="sc-btn" href="/emergency">Get help with REACH Emergency</a>
              <small>REACH Emergency builds you a free plan with help near your school.</small>
            </div>
          ) : null}
          {priorOk ? (<>
          <div className="ea-row">
            <label className="sc-field">First name<input value={f.first_name} onChange={set("first_name")} autoComplete="given-name" maxLength={80} /></label>
            <label className="sc-field">Last name<input value={f.last_name} onChange={set("last_name")} autoComplete="family-name" maxLength={80} /></label>
          </div>
          <label className="sc-field">Your college or university<input value={f.school} onChange={set("school")} maxLength={160} /></label>
          <label className="sc-field">What&rsquo;s the bill for?
            <select value={f.need} onChange={set("need")}>
              <option value="">Choose one</option>
              {(v.needs || []).map((n) => <option key={n} value={n}>{short(n)} · up to {money(capOf(n, v.max_amount || 500))}</option>)}
              {v.blocked?.length ? (
                <optgroup label={v.blocked_heading || "EFF can't help with these"}>
                  {v.blocked.map((b) => <option key={b.key} value={b.label}>{short(b.label)}{b.kind === "paused" ? " (not right now)" : ""}</option>)}
                </optgroup>
              ) : null}
            </select>
          </label>
          {noPick ? <NoBox b={noPick} where="early" /> : null}
          {!noPick && /book/i.test(f.need) ? <p className="ea-tip"><b>Books:</b> ask your financial aid office or campus bookstore first. Many schools have a book voucher, a book advance or a way to charge books to your student account.</p> : null}
          {!noPick ? <p className="ea-tip">If you&rsquo;re invited, you&rsquo;ll need proof of what you need, like your book list or invoice, a repair quote, a gas receipt, your pass and its price, a screenshot of your grocery cart or list, or your supply list.</p> : null}
          <div className="ea-row">
            <label className="sc-field">How much do you need?
              <span className="ea-money"><b>$</b><input inputMode="decimal" value={f.amount} onChange={set("amount")} placeholder="0" /></span>
              <span className="ea-hint">Up to {money(cap)}</span>
            </label>
            <label className="sc-field">When is it due?<input type="date" value={f.due_on} min={today} max={maxDue} onChange={set("due_on")} /></label>
          </div>
          <label className="sc-field">When do your classes start? (optional)<input type="date" value={f.term_starts_on} onChange={set("term_starts_on")} /></label>
          <label className="sc-field">Why can&rsquo;t it wait until we open?
            <textarea rows={4} maxLength={1000} value={f.why} onChange={set("why")} placeholder="For example: my books are due January 5 and my exams start the first week of classes." />
            <span className="ea-hint">{f.why.trim().length < 20 ? `${20 - f.why.trim().length} more characters` : `${f.why.length} / 1000`}</span>
          </label>
          {!noPick ? <AiNote /> : null}
          {err ? <p className="ea-err" role="alert">{err}</p> : null}
          <p className="ea-acts">
            <button className="sc-btn coral" disabled={busy || Boolean(noPick)}>{busy ? "Sending…" : r?.status === "waiting" ? "Save my changes" : "Ask for early access"}</button>
            {editing ? <button type="button" className="ea-link" onClick={() => { setEditing(false); setErr(""); void load(); }}>Cancel</button> : null}
          </p>
          </>) : null}
          {err && !priorOk ? <p className="ea-err" role="alert">{err}</p> : null}
          <p className="sc-small" style={{ margin: 0 }}>EFF never asks you to pay to apply. Never send your Social Security number, bank details or passwords.</p>
        </form>
      )}
    </section>
  );
}
