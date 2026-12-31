"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { call, readPass, startCode, upload, decideBy, shown, shortLabel, blockedPick, roundFull, SignedOut, STATUS_WORDS, type App, type Me, type Program, type Question } from "../../myreach/pass";
import { count } from "../../Count";
import "./apply.css";
import { SiteTop, SiteFoot } from "../../myreach/ui";
import { SignIn } from "../../account/SignIn";
import Wizard, { PreCheck, Tracker, WhileYouWait } from "./Wizard";
import EarlyAccess from "./EarlyAccess";
import MoneyDates from "../../myreach/MoneyDates";
import Answer, { addedSince } from "./Answer";
import GiftEmail from "../../myreach/GiftEmail";

/* "January 20" from the closing time, and the Friday after the last Thursday review ("Friday, January 22"). */
const closesOn = (s: string) => new Date(s).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "America/New_York" });
const answerBy = (s: string) => {
  const d = new Date(s); const dow = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(d.toLocaleDateString("en-US", { weekday: "short", timeZone: "America/New_York" }));
  const toThu = ((4 - dow + 7) % 7) || 7;
  return new Date(d.getTime() + (toThu + 1) * 86400000).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "America/New_York" });
};

/* What it pays for, what it doesn't, and what to have ready (31 Dec 2026, Shayna: "please explain the break down and how to
   prepare! explain what does not qualify as well"). The same facts as the form's own lists (MyEFF eff_programs and
   eff_settings.grant_request_blocks) and the announcement email: change them together. */
function Ready() {
  return (
    <div className="ap-ready">
      <section><h2>What it pays for</h2>
        <p>Pick the one that matters most.</p>
        <ul>
          <li><b>Up to $500:</b> required books or course materials</li>
          <li><b>Up to $250:</b> gas to get to class</li>
          <li><b>Up to $250:</b> a bus, train or ride pass to class</li>
          <li><b>Up to $250:</b> groceries</li>
          <li><b>Up to $250:</b> school supplies</li>
          <li><b>Up to $250:</b> a laptop or school device repair</li>
        </ul>
      </section>
      <section className="no"><h2>What it doesn&rsquo;t pay for</h2>
        <ul>
          <li>Tuition, fees, a school balance or a registration hold. Get a free <Link href="/screening">Balance Screening</Link> instead.</li>
          <li>Rent or housing</li>
          <li>Phone, utility or other bills</li>
          <li>Car payments, car loans or car repairs</li>
          <li>Medical bills or prescriptions</li>
          <li>Childcare</li>
          <li>A new laptop (repairs only)</li>
        </ul>
        <p>EFF gives one grant per student. If EFF gave you money last round (October to December 2026), you can&rsquo;t apply this time.</p>
      </section>
      <section className="wide"><h2>Have these ready before you start</h2>
        <ol>
          <li><b>Your Spring 2027 class schedule,</b> showing your name, the term and your classes.</li>
          <li><b>Your transcript.</b> Unofficial is fine. GPA doesn&rsquo;t matter.</li>
          <li><b>Proof of what you need, with the price showing.</b> Books: your book list or cart. A repair: the shop&rsquo;s quote. Gas: a gas receipt, or a map from home to campus. A pass: the pass and its price. Groceries: your cart or list. Supplies: the list from your class.</li>
          <li><b>Two emails:</b> your school email, and a personal one (like Gmail) for the gift card.</li>
        </ol>
      </section>
    </div>
  );
}

/* One EFF program: what it is, then the application. Drafts save as you go
   (eff_reach_application_save); documents upload straight to the private bucket;
   Send checks every required answer and file (eff_reach_application_submit).
   A question with "must" is an eligibility question: the wrong answer says so at once, in the program's own words.
   Programs with a clock (the EFF Emergency Grant: 24 hours) show the promised decision time; awards show what
   EFF paid and to whom, and the check-ins EFF sends after. */
export default function Apply({ programKey }: { programKey: string }) {
  const [prog, setProg] = useState<Program | null | undefined>(undefined);
  const [me, setMe] = useState<Me | null>(null);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [app, setApp] = useState<App | null>(null);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [state, setState] = useState<"idle" | "saving" | "saved" | "sending">("idle");
  const [err, setErr] = useState("");
  const [upBusy, setUpBusy] = useState("");
  // A private invitation (?invite=CODE): EFF opens a closed program for one student. Kept for this tab only.
  const [invite, setInvite] = useState<"none" | "ok" | "mine" | "bad">("none");
  const [inviteErr, setInviteErr] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Emergency programs: the 30-second eligibility check before sign-in, kept for this tab.
  const PRE = `reach-pre:${programKey}`;
  const [pre, setPre] = useState<Record<string, string> | null>(null);
  useEffect(() => { try { const v = sessionStorage.getItem(PRE); if (v) setPre(JSON.parse(v)); } catch { /* blocked */ } }, [PRE]);

  async function load() {
    const p = await call<Program | null>("eff_reach_program", { p_key: programKey }).catch(() => null);
    setProg(p);
    const KEY = `reach-invite:${programKey}`;
    let code = "";
    try {
      const q = new URLSearchParams(window.location.search).get("invite");
      if (q) sessionStorage.setItem(KEY, q.trim().toUpperCase());
      code = sessionStorage.getItem(KEY) || "";
    } catch { /* storage blocked */ }
    if (code) {
      const peek = await call<{ valid: boolean; program?: string }>("eff_reach_invite_peek", { p_code: code }).catch(() => null);
      setInvite(peek?.valid && peek.program === programKey ? "ok" : "bad");
    }
    const pass = readPass();
    if (!pass) { setSignedIn(false); return; }
    try {
      const m = await call<Me>("eff_reach_me", { p_token: pass.token });
      setMe(m); setSignedIn(true);
      if (code) {
        try { await call("eff_reach_invite_claim", { p_token: pass.token, p_code: code }); setInvite("mine"); }
        catch (e) { setInvite("bad"); setInviteErr(e instanceof Error ? e.message : "This invitation can't be used."); }
      }
      const mine = m.applications.find((a) => a.program === programKey && (a.cycle || "") === (p?.cycle || ""));
      let base: Record<string, unknown> = mine?.answers || {};
      if (mine) { setApp(mine); }
      try {
        const p0 = JSON.parse(sessionStorage.getItem(`reach-pre:${programKey}`) || "null") as Record<string, string> | null;
        if (p0 && (!mine || ["draft", "more_info"].includes(mine.status)) && Object.keys(p0).some((k) => base[k] == null || base[k] === "")) {
          base = { ...p0, ...Object.fromEntries(Object.entries(base).filter(([, v]) => v != null && v !== "")) };
          if (p?.open || code) call<App>("eff_reach_application_save", { p_token: pass.token, p_program: programKey, p_answers: base }).then((a) => setApp((cur) => ({ ...(cur || {}), ...a }))).catch(() => {});
        }
      } catch { /* storage blocked */ }
      setAnswers(base);
    } catch (e) { if (e instanceof SignedOut) setSignedIn(false); }
  }
  useEffect(() => { load(); }, [programKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const editable = !app || ["draft", "more_info"].includes(app.status);

  async function save(next: Record<string, unknown>) {
    const pass = readPass(); if (!pass) return null;
    setState("saving");
    try {
      const a = await call<App>("eff_reach_application_save", { p_token: pass.token, p_program: programKey, p_answers: next });
      setApp((cur) => ({ ...(cur || {}), ...a })); setState("saved"); setErr("");
      return a;
    } catch (e) { setErr(e instanceof Error ? e.message : "That didn't save."); setState("idle"); return null; }
  }
  function change(key: string, value: unknown) {
    const next: Record<string, unknown> = { ...answers, [key]: value };
    /* How EFF sends it only applies to groceries and gas: a new category starts that choice over. */
    if (key === "category" && !/^(Groceries|Gas)/.test(String(value)) && next.send_how) next.send_how = "";
    setAnswers(next); setState("idle");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => save(next), 900);
  }
  async function attach(key: string, file: File) {
    const pass = readPass(); if (!pass) return false;
    setUpBusy(key); setErr("");
    let ok = false;
    try {
      const a = app?.id ? app : await save(answers);
      if (!a) throw new Error("Save your answers first.");
      const next = await upload(pass.token, a.id, key, file);
      setApp((cur) => ({ ...(cur || {}), ...next })); ok = true;
    } catch (e) { setErr(e instanceof Error ? e.message : "The upload didn't finish."); }
    setUpBusy("");
    return ok;
  }
  /* The optional "More proof" spots (31 Dec 2026: Vanessa's phone couldn't add her cart because every spot was full).
     Only the ones in use and the next empty one show, so the form stays short, and she can pick several screenshots
     at once: each goes into its own spot, starting with the one she tapped. */
  const isExtra = (key: string) => key.startsWith("extra");
  const hasDoc = (key: string) => Boolean(app?.documents?.some((x) => x.key === key));
  const docsShown = () => {
    let empty = false;
    return (prog?.documents || []).filter((d) => { if (!isExtra(d.key) || hasDoc(d.key)) return true; if (empty) return false; empty = true; return true; });
  };
  async function attachMany(key: string, files: File[]) {
    const spots = [key, ...(isExtra(key) ? (prog?.documents || []).filter((d) => isExtra(d.key) && d.key !== key && !hasDoc(d.key)).map((d) => d.key) : [])];
    for (let i = 0; i < files.length && i < spots.length; i++) if (!(await attach(spots[i], files[i]))) return;
    if (files.length > spots.length) setErr(`We saved the first ${spots.length}. That's every spot on this application. If you need room for another one, remove a picture you don't need.`);
  }
  async function removeDoc(key: string) {
    const pass = readPass(); if (!pass || !app) return;
    try { const a = await call<App>("eff_reach_doc_remove", { p_token: pass.token, p_id: app.id, p_key: key }); setApp((cur) => ({ ...(cur || {}), ...a })); }
    catch (e) { setErr(e instanceof Error ? e.message : "That didn't work."); }
  }
  /* Her answer to what EFF asked when it sent the application back (Shayna, 30 Nov 2026). Shown to reviewers beside the ask. */
  const [reply, setReply] = useState("");
  const [whole, setWhole] = useState(false);   // she asked to open her whole application instead of the answer screen
  const [answered, setAnswered] = useState(false);
  async function send() {
    const pass = readPass(); if (!pass) return;
    const wasAsked = app?.status === "more_info";
    const files = app && wasAsked ? addedSince(app).length : 0;
    if (wasAsked && !files && reply.trim().length < 2) { setErr("Answer what EFF asked in the box at the top before you send it again."); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    const no = (prog?.questions || []).find((q) => shown(q, answers) && blockedPick(q, answers[q.key]));
    if (no) { setErr(blockedPick(no, answers[no.key])?.note || "EFF can't pay for this."); return; }
    /* Tuition, a school balance or rent in her written answers is an automatic no (21 Dec 2026, Shayna). The database
       refuses it too; asking first means she reads why before anything is sent. */
    if (prog) {
      const hit = await call<{ word: string; message: string } | null>("eff_grant_screen_check", { p_program: prog.key, p_answers: answers }).catch(() => null);
      if (hit) { count(`grant-words-${hit.word}`, "act"); setErr(hit.message); return; }
    }
    setState("sending"); setErr("");
    try {
      if (timer.current) clearTimeout(timer.current);
      const saved = await save(answers);
      if (!saved) { setState("idle"); return; }
      if (wasAsked) await call("eff_reach_reply", { p_token: pass.token, p_id: saved.id, p_text: reply.trim() || `Added ${files} ${files === 1 ? "file" : "files"}.` });
      const a = await call<App>("eff_reach_application_submit", { p_token: pass.token, p_id: saved.id });
      setApp((cur) => ({ ...(cur || {}), ...a })); setState("idle");
      if (wasAsked) { setAnswered(true); setReply(""); setWhole(false); }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) { setErr(e instanceof Error ? e.message : "That didn't send."); setState("idle"); }
  }

  const field = (q: Question) => {
    const v = answers[q.key];
    const dis = !editable;
    switch (q.kind) {
      case "long": return <textarea rows={6} maxLength={q.max || 5000} value={String(v ?? "")} disabled={dis} onChange={(e) => change(q.key, e.target.value)} />;
      case "choice": return (
        <select value={String(v ?? "")} disabled={dis} onChange={(e) => change(q.key, e.target.value)}>
          <option value="">Pick one</option>
          {(q.options || []).map((o) => <option key={o}>{o}</option>)}
          {q.blocked?.length ? (
            <optgroup label={q.blocked_heading || "EFF can't help with these"}>
              {q.blocked.map((b) => <option key={b.key} value={b.label}>{shortLabel(b.label)}{b.kind === "paused" ? " (not right now)" : ""}</option>)}
            </optgroup>
          ) : null}
        </select>
      );
      case "yesno": return <select value={String(v ?? "")} disabled={dis} onChange={(e) => change(q.key, e.target.value)}><option value="">Pick one</option><option>Yes</option><option>No</option></select>;
      case "checkboxes": {
        const arr = Array.isArray(v) ? (v as string[]) : [];
        return <div className="sc-pills">{(q.options || []).map((o) => <button type="button" key={o} disabled={dis} className={`sc-pill${arr.includes(o) ? " on" : ""}`} aria-pressed={arr.includes(o)} onClick={() => change(q.key, arr.includes(o) ? arr.filter((x) => x !== o) : [...arr, o])}>{o}</button>)}</div>;
      }
      case "number": return q.key === "amount" ? <span className="ap-money"><b>$</b><input inputMode="decimal" placeholder="0" value={String(v ?? "")} disabled={dis} onChange={(e) => change(q.key, e.target.value.replace(/[^0-9.,]/g, ""))} /></span> : <input inputMode="decimal" value={String(v ?? "")} disabled={dis} onChange={(e) => change(q.key, e.target.value)} />;
      case "date": return <input type="date" value={String(v ?? "")} disabled={dis} onChange={(e) => change(q.key, e.target.value)} />;
      default: return <input value={String(v ?? "")} maxLength={q.max || 300} disabled={dis} onChange={(e) => change(q.key, e.target.value)} />;
    }
  };

  if (prog === undefined) return <main className="sc"><SiteTop on="/apply" /><p className="sc-wrap sc-small" style={{ padding: 40 }}>Loading…</p></main>;
  if (!prog) return <main className="sc"><SiteTop on="/apply" /><div className="sc-wrap sc-section"><div className="sc-empty" style={{ marginTop: 30 }}><h2>That program isn&rsquo;t here.</h2><p><Link href="/apply">See what EFF has open</Link>.</p></div></div><SiteFoot /></main>;

  /* One file for the answer screen: it shows its own progress, so a failure comes back to it. */
  async function answerFile(key: string, file: File) {
    const pass = readPass(); if (!pass || !app) throw new Error("Sign in again to add this.");
    const next = await upload(pass.token, app.id, key, file);
    setApp((cur) => ({ ...(cur || {}), ...next }));
  }
  if (signedIn && app?.status === "more_info" && !whole) return (
    <main className="sc">
      <SiteTop on="/apply" />
      <div className="sc-wrap"><article className="sc-detail">
        <Answer prog={prog} app={app} answers={answers} field={field} reply={reply} setReply={setReply} attach={answerFile} removeDoc={removeDoc} send={send} sending={state === "sending"} err={err} onWhole={() => { setErr(""); setWhole(true); window.scrollTo({ top: 0 }); }} />
      </article></div>
      <SiteFoot />
    </main>
  );

  const docsBox = (
    <section className="sc-step">
                  <h2>Documents</h2>
                  <p className="sc-small" style={{ marginTop: 0 }}>PDF, photo or Word, up to 10 MB each. Private: only EFF National can open them. Never upload your Social Security card or bank details.</p>
                  {docsShown().map((d) => {
                    const have = app?.documents?.find((x) => x.key === d.key);
                    return (
                      <div key={d.key} style={{ padding: "12px 0", borderTop: "1px solid var(--b)" }}>
                        <b>{d.label}{d.required ? " *" : ""}</b>{d.help ? <div className="sc-small">{d.help}</div> : null}
                        {have ? <p style={{ margin: "6px 0" }}>✓ {have.name}{editable ? <> · <button type="button" className="sc-link" style={{ background: "none", border: 0, color: "var(--p)", textDecoration: "underline", cursor: "pointer", minHeight: 44 }} onClick={() => removeDoc(d.key)}>Remove</button></> : null}</p> : null}
                        {editable ? (
                          <label className="sc-btn ghost sm" style={{ marginTop: 6 }}>
                            {upBusy === d.key ? "Uploading…" : have ? "Replace file" : isExtra(d.key) ? "Choose files" : "Choose file"}
                            <input type="file" accept=".pdf,.jpg,.jpeg,.png,.heic,.heif,.webp,.doc,.docx,application/pdf,image/*" style={{ display: "none" }} disabled={Boolean(upBusy)} multiple={isExtra(d.key)} onChange={(e) => { const f = Array.from(e.target.files || []); if (f.length) attachMany(d.key, f); e.target.value = ""; }} />
                          </label>
                        ) : null}
                      </div>
                    );
                  })}
                </section>
  );
  const emergency = prog.kind === "emergency";
  /* Not approved: a new request opens 21 days after the decision (the server checks the date too). */
  const reapplyAt = app?.status === "not_selected" && app.decided_at ? new Date(new Date(app.decided_at).getTime() + 21 * 86400000) : null;
  const canReapply = emergency && reapplyAt && Date.now() >= reapplyAt.getTime() && (prog.open || invite === "mine");
  async function reapply() {
    setErr(""); setState("saving");
    const a = await save({});
    if (a) { setApp(a); setAnswers({}); window.scrollTo({ top: 0, behavior: "smooth" }); }
  }
  /* After she sends it, while EFF is reading: more files that support her case. */
  const supportDocs = docsShown().filter((d) => isExtra(d.key));
  const supportBox = emergency && app && ["submitted", "reviewing"].includes(app.status) && supportDocs.length ? (
    <section className="sc-step">
      <h2>Add more to support your case</h2>
      <p className="sc-small" style={{ marginTop: 0 }}>A notice, letter, screenshot, receipt or message. EFF sees it with your request. Never upload your Social Security card or bank details.</p>
      {supportDocs.map((d) => {
        const have = app.documents?.find((x) => x.key === d.key);
        return (
          <div key={d.key} style={{ padding: "12px 0", borderTop: "1px solid var(--b)" }}>
            <b>{d.label}</b>
            {have ? <p style={{ margin: "6px 0" }}>✓ {have.name}</p> : null}
            <label className="sc-btn ghost sm" style={{ marginTop: 6 }}>
              {upBusy === d.key ? "Uploading…" : have ? "Replace file" : isExtra(d.key) ? "Choose files" : "Choose file"}
              <input type="file" accept=".pdf,.jpg,.jpeg,.png,.heic,.heif,.webp,.doc,.docx,application/pdf,image/*" style={{ display: "none" }} disabled={Boolean(upBusy)} multiple={isExtra(d.key)} onChange={(e) => { const f = Array.from(e.target.files || []); if (f.length) attachMany(d.key, f); e.target.value = ""; }} />
            </label>
          </div>
        );
      })}
      {err ? <p className="sc-note" style={{ color: "#b3123a", fontWeight: 600 }}>{err}</p> : null}
    </section>
  ) : null;
  /* A round takes only the first N applications sent (21 Dec 2026, Shayna). Once they're in, nobody can send, invited or not. */
  const full = roundFull(prog);
  const open = !full && (prog.open || invite === "mine");
  /* Once it's sent, the page is about her request, not about how to apply. */
  const sent = Boolean(app && ["submitted", "reviewing", "awarded", "more_info"].includes(app.status));
  const w0 = app ? STATUS_WORDS[app.status] : null;
  const w = w0 && prog.kind === "emergency" && app?.status === "awarded" ? { ...w0, label: "Approved", line: "EFF approved your request. You'll get an email the moment it's paid." } : w0;
  /* Where her request stands. Once it's sent, this comes first on the page. */
  /* EFF said no before and the grant is open again (31 Dec 2026): the way back in comes first, not under the how-to. */
  const againBox = canReapply ? (
    <section className="ap-again" aria-labelledby="ap-again-t">
      <h2 id="ap-again-t">Start a new request</h2>
      <p>Your last request wasn&rsquo;t selected, and that doesn&rsquo;t count against you. The grant is open, so you can send a new one now.</p>
      <button type="button" className="sc-btn coral" disabled={state === "saving"} onClick={reapply}>{state === "saving" ? "Opening…" : "Start a new request"}</button>
      {err ? <p className="sc-small" role="alert" style={{ color: "#b3123a", fontWeight: 700, margin: "10px 0 0" }}>{err}</p> : null}
    </section>
  ) : null;
  const statusBox = app && w ? (
            <section className="sc-box" style={{ borderColor: app.status === "awarded" ? "#1f8a5b" : undefined }}>
              <h2>{canReapply ? "Your last request" : w.label} · {app.number}</h2>
              {answered && ["submitted", "reviewing"].includes(app.status) ? <p className="an-sent" role="status"><b>Sent. EFF has your answer.</b> You don&rsquo;t need to email us.</p> : null}
              <p style={{ margin: 0 }}>{canReapply ? "Not selected in the last round." : w.line}</p>
              <GiftEmail a={app} onDone={(x) => setApp((cur) => ({ ...(cur || {}), ...x }))} />
              {emergency ? <Tracker app={app} prog={prog} clock={["submitted", "reviewing"].includes(app.status) ? decideBy(app.due_by) : null} /> : ["submitted", "reviewing"].includes(app.status) && decideBy(app.due_by) ? <p className="ap-clock">{decideBy(app.due_by)}</p> : null}
              {app.more_info ? <p className="sc-note"><b>EFF asked:</b> {app.more_info}</p> : null}
              {app.status === "more_info" ? (
                <label className="sc-step" style={{ display: "block", margin: "12px 0 0" }}>
                  <b>Your answer to EFF</b>
                  <textarea rows={4} maxLength={3000} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Answer what EFF asked. If it's a document, upload it below and say so here." style={{ width: "100%", marginTop: 6 }} />
                  <span className="sc-small">Then fix anything below and press &ldquo;Send it again&rdquo;.</span>
                </label>
              ) : null}
              {app.decision_note ? <p className="sc-note">{app.decision_note}</p> : null}
              {emergency && reapplyAt ? (canReapply
                ? null
                : <p className="sc-small" style={{ margin: "10px 0 0", color: "#b3123a", fontWeight: 700 }}>You can&rsquo;t submit a new request until {reapplyAt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/New_York" })}{prog.open ? "" : ", while the grant is open"}. Until then, <Link href="/emergency">REACH Emergency</Link> can help with what you&rsquo;re facing.</p>) : null}
              {app.status === "awarded" && app.award_amount ? <p style={{ margin: "8px 0 0" }}><b>${Number(app.award_amount).toLocaleString()}</b> approved.</p> : null}
              {emergency && app.status === "awarded" ? <p className="sc-small" style={{ margin: "8px 0 0" }}>EFF gives one Emergency Grant per student for Spring 2027, and this is yours.</p> : null}
              {app.payments && app.payments.length ? <ul className="ap-paid">{app.payments.map((x, i) => <li key={i}>EFF paid <b>${Number(x.amount).toLocaleString(undefined, { maximumFractionDigits: 2 })}</b> to {x.to} on {new Date(x.on + "T12:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric" })}</li>)}</ul> : null}
              {app.checkins?.filter((c) => c.code).map((c) => <p key={c.day} style={{ margin: "10px 0 0" }}><Link className="sc-btn sm" href={`/checkin/${c.code}`}>Answer your {c.day}-day check-in</Link></p>)}
            </section>
          ) : null;
  return (
    <main className="sc">
      <SiteTop on="/apply" />
      <div className="sc-wrap">
        <article className="sc-detail">
          <Link className="sc-back" href={sent ? "/account" : "/apply"}>{sent ? "← My REACH" : "← Apply to EFF"}</Link>
          <div hidden={sent}><span className={`sc-due${open ? " hot" : ""}`}>{full ? `The first ${prog.first_cap} applications are in` : invite === "mine" || (invite === "ok" && !prog.open) ? "Private invitation: just for you" : prog.open ? (prog.rolling ? (prog.kind === "emergency" ? "Open while funding is available" : "Open: apply anytime") : prog.closes_at && prog.kind === "emergency" ? `Open now. Closes ${closesOn(prog.closes_at)} or when funds are exhausted for verified, qualifying students` : prog.closes_at ? `Closes ${new Date(prog.closes_at).toLocaleString("en-US", { month: "long", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/New_York" })} ET` : "Open") : "Closed for now"}</span></div>
          <h1>{prog.name}</h1>
          {sent ? null : againBox}
          {sent ? statusBox : (<>
            {prog.amount ? <div className="sc-bigamt">{prog.amount}</div> : null}
            <p style={{ fontSize: 18, lineHeight: 1.55 }}>{prog.summary}</p>
            {prog.who ? <p className="sc-chip" style={{ display: "inline-block" }}>{prog.who}</p> : null}
          </>)}
          {prog.audience === "members" ? <p className="sc-note">For EFF members. Sign in with the email you joined EFF with.</p> : null}
          {sent ? null : prog.kind === "emergency" && prog.review_weekday != null ? (<>
            <div className="ap-promise">
              {prog.open && prog.closes_at ? <div><b>Closes {closesOn(prog.closes_at)}</b><span>11:59 PM ET, or when funds are exhausted for verified, qualifying students.</span></div> : <div><b>Reviewed every Thursday</b><span>Open while funding is available. Applying doesn&rsquo;t guarantee approval.</span></div>}
              {prog.max_award ? <div><b>Up to ${Number(prog.max_award).toLocaleString()}</b><span>per student this semester. A gift, never a loan.</span></div> : null}
              <div><b>About 10 minutes</b><span>on your phone, one step at a time</span></div>
              <div><b>No GPA required</b><span>Undergraduate and graduate students enrolled for Spring 2027</span></div>
            </div>
            <ol className="ap-steps">
              <li><b>Confirm you&rsquo;re a student</b><span>A code to your email signs you in, and a code to your school email confirms you&rsquo;re enrolled.</span></li>
              <li><b>Tell us what you need</b><span>The item and the price. You don&rsquo;t have to write a story.</span></li>
              <li><b>Upload your proof</b><span>Your Spring 2027 class schedule, your transcript, and proof of what you need with the price showing.</span></li>
              <li><b>EFF reviews every Thursday</b><span>A person at EFF makes every decision about money. If you&rsquo;re picked, you&rsquo;ll get an email by Friday 5 PM ET.{prog.open && prog.closes_at ? ` Everyone hears back by ${answerBy(prog.closes_at)}.` : ""}</span></li>
              <li><b>You get a gift card</b><span>If you&rsquo;re selected, it comes from Tremendous to your personal email. The earliest any money goes out is January 10.</span></li>
            </ol>
            {prog.first_cap ? (
              <p className="em-first" role="status">
                {full
                  ? <>The first <b>{prog.first_cap}</b> applications for this round are in, so we can&rsquo;t take more right now.</>
                  : <>This round takes <b>{prog.first_cap}</b> applications, then it closes.{prog.open && prog.first_left != null ? <> <b>{prog.first_left}</b> {prog.first_left === 1 ? "spot is" : "spots are"} left.</> : null} Have your proof ready before you start.</>}
              </p>
            ) : null}
            <Ready />
            <p className="sc-note">Applying doesn&rsquo;t mean you&rsquo;ll be approved. EFF helps as many verified, qualifying students as funds allow, and EFF will never ask you to pay to apply. Trouble with your school email code? Email <a href="mailto:nationals@estherfundsinc.org">nationals@estherfundsinc.org</a>.</p>
          </>) : prog.kind === "emergency" ? (<>
            <div className="ap-promise">
              {prog.turnaround_hours ? <div><b>{prog.turnaround_hours} hours</b><span>to a decision (weekdays). Never a loan.</span></div> : null}
              {prog.max_award ? <div><b>Up to ${Number(prog.max_award).toLocaleString()}</b><span>per student</span></div> : null}
              <div><b>About 10 minutes</b><span>on your phone, one step at a time</span></div>
              <div><b>Paid to the bill</b><span>so you don&rsquo;t front it</span></div>
            </div>
            <ol className="ap-steps">
              <li><b>Tell us what happened</b><span>In your own words. A few sentences is enough.</span></li>
              <li><b>Upload proof</b><span>The bill, estimate or notice, and proof you&rsquo;re enrolled. A phone photo is fine.</span></li>
              <li><b>EFF decides{prog.turnaround_hours ? ` within ${prog.turnaround_hours} weekday hours` : ""}</b><span>A person at EFF makes every decision about money. The clock pauses on Saturday and Sunday.</span></li>
              <li><b>We pay it</b><span>Straight to your landlord, the shop, the utility or your school when we can.</span></li>
            </ol>
          </>) : null}
          {prog.description && !sent ? prog.description.split(/\n\s*\n/).map((para, i) => <p key={i} style={{ lineHeight: 1.6 }}>{para}</p>) : null}
          {prog.kind === "emergency" && !/988/.test(prog.description || "") ? <p className="sc-small ap-safety">In danger, or thinking about hurting yourself? Call or text <a href="tel:988">988</a>, or call <a href="tel:911">911</a>. You don&rsquo;t have to wait for us.</p> : null}

          {prog.key === "emergency-grant" && (app ? ["draft", "submitted", "reviewing", "more_info"].includes(app.status) && (open || app.status !== "draft") : prog.open || invite === "mine" || invite === "ok") ? <MoneyDates where="apply" /> : null}
          {sent ? null : statusBox}

          {!open && app?.status === "draft" && prog.key === "reach-grocery-fund" ? <p className="sc-note">The REACH Grocery Fund reached its limit before this application was sent, so it can&rsquo;t be sent now. <Link href="/notify">Join the waiting list</Link> and we&rsquo;ll email you the day the EFF Emergency Grant opens in January.</p> : null}
          {full && app?.status === "draft" ? <p className="sc-note">The first {prog.first_cap} applications for this round are in, so this request can&rsquo;t be sent. <Link href="/notify">Get an email when the next round opens</Link>.</p> : null}
          {!full && !open && app?.status === "draft" && prog.key === "emergency-grant" ? <p className="sc-note">The EFF Emergency Grant is closed for now, so this request can&rsquo;t be sent. <Link href="/notify">Be notified when it opens again</Link>. Funding goes very quickly, so when you get our email, apply right away.</p> : null}
          {invite === "ok" && !prog.open && signedIn === false ? <p className="sc-note">EFF opened this application just for you. Sign in (or make your free account) with your email to start. Your answers save as you type.</p> : null}
          {invite === "bad" && !prog.open && !app ? <p className="sc-note" style={{ color: "#b3123a", fontWeight: 600 }}>{inviteErr || "This invitation link has expired or isn't valid. Ask EFF for a new one."}</p> : null}
          {!full && !open && emergency && app && ["not_selected", "draft"].includes(app.status) && invite !== "ok" ? <EarlyAccess program={prog.key} signedIn={signedIn} onSignedIn={load} /> : null}
          {!open && !app && !(invite === "ok" && signedIn === false) ? (
            full ? (
              <div className="sc-empty"><p><b>The first {prog.first_cap} applications for this round are in,</b> so we can&rsquo;t take more right now.</p><p>Get an email when the next round opens. Funding goes quickly, so apply the day you hear from us.</p><p style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}><Link className="sc-btn coral" href="/notify">Email me when it opens</Link><Link className="sc-btn ghost" href="/emergency">Get help now</Link></p></div>
            ) : prog.key === "reach-grocery-fund" ? (
              <div className="sc-empty"><p><b>The REACH Grocery Fund has reached its limit for this round,</b> so we aren&rsquo;t taking new applications. Join the waiting list and we&rsquo;ll email you the day the EFF Emergency Grant opens in January.</p><p style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}><Link className="sc-btn coral" href="/notify">Join the waiting list</Link><a className="sc-btn ghost" href="https://my.estherfundsfoundation.org/kit/food">Find food help near me</a></p></div>
            ) : prog.key === "emergency-grant" ? (
              <><div className="sc-empty"><p><b>The EFF Emergency Grant is closed for now.</b> Sign up and we&rsquo;ll email you the day it opens again.</p><p>Funding goes very quickly. When you get our email, apply right away.</p><p style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}><Link className="sc-btn coral" href="/notify">Be notified when it opens again</Link></p></div><EarlyAccess program={prog.key} signedIn={signedIn} onSignedIn={load} /></>
            ) : (
            <div className="sc-empty"><p>Applications aren&rsquo;t open right now. {signedIn ? "It will show on My REACH the day it opens." : "Make your free account so you're ready the day it opens."}</p>{!signedIn ? <Link className="sc-btn" href="/account">Make my account</Link> : null}</div>
            )
          ) : signedIn === false && emergency && !pre ? (
            <PreCheck prog={prog} onPass={(a) => { try { sessionStorage.setItem(PRE, JSON.stringify(a)); } catch { /* blocked */ } setPre(a); }} />
          ) : signedIn === false ? (
            <SignIn onIn={load} startCode={startCode} title={<>Sign in to <em>apply.</em></>} />
          ) : signedIn && (open || app) && emergency && editable ? (
            <Wizard prog={prog} app={app} answers={answers} field={field} docs={docsBox} send={send} sending={state === "sending"} saveState={state} err={err} />
          ) : signedIn && (open || app) ? (
            <form onSubmit={(e) => { e.preventDefault(); send(); }}>
              {!me?.profile.first_name ? <p className="sc-note">Add your name on <Link href="/account">My REACH</Link> so EFF knows who you are.</p> : null}
              {(prog.questions || []).filter((q) => shown(q, answers)).map((q) => (
                <section className="sc-step" key={q.key}>
                  <label className="sc-field" style={{ color: "var(--i)", fontSize: 16 }}>
                    <span style={{ fontWeight: 700 }}>{q.label}{q.required ? " *" : ""}</span>
                    {q.help ? <span className="sc-small" style={{ fontWeight: 400 }}>{q.help}</span> : null}
                    {field(q)}
                  </label>
                  {q.must && answers[q.key] && String(answers[q.key]) !== q.must ? <p className="ap-must" role="alert">{q.must_note || "This program isn't open to you based on this answer."}</p> : null}
                  {q.kind === "long" && q.max ? <p className="sc-small" style={{ margin: "4px 0 0", textAlign: "right" }}>{String(answers[q.key] ?? "").length} / {q.max}</p> : null}
                </section>
              ))}
              {(prog.documents || []).length ? docsBox : null}
              {err ? <p className="sc-note" style={{ color: "#b3123a", fontWeight: 600 }}>{err}</p> : null}
              {editable ? (
                <div className="sc-acts" style={{ margin: "18px 0 40px" }}>
                  <button className="sc-btn coral" style={{ minHeight: 56, fontSize: 18 }} disabled={state === "sending"}>{state === "sending" ? "Sending…" : app?.status === "more_info" ? "Send it again" : "Send my application"}</button>
                  <span className="sc-small">{state === "saving" ? "Saving…" : state === "saved" ? "Draft saved on My REACH" : app ? "Your draft saves as you type" : ""}</span>
                </div>
              ) : <p className="sc-note">Sent. You can follow it on <Link href="/account">My REACH</Link>.</p>}
            </form>
          ) : null}
          {supportBox}
          {emergency && app && ["submitted", "reviewing", "more_info"].includes(app.status) ? <WhileYouWait /> : null}
        </article>
      </div>
      <SiteFoot />
    </main>
  );
}
