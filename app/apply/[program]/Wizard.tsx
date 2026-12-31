"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { call, MYEFF, readPass, shown, blockedPick, shortLabel, proofFor, personalEmailProblem, type App, type DocReq, type Program, type Question } from "../../myreach/pass";
import { count } from "../../Count";
import NoBox from "./NoBox";
import AiNote from "../../myreach/AiNote";

/* The EFF Emergency Grant, one small screen at a time (after Beam's emergency-aid flow:
   bybeam.co). The questions and their keys are the program's own (eff_programs.questions);
   this only groups them into steps, so National can still edit the questions. A question
   whose key is not in a group lands in "Anything else". Nothing here saves on its own:
   Apply.tsx autosaves every change and sends through eff_reach_application_submit. */

const GROUPS: Array<{ key: string; title: string; line: string; keys: string[] }> = [
  { key: "you", title: "Can you apply?", line: "A few quick questions first.", keys: ["pre_balance", "pre_rent", "us_enrolled", "level", "undergrad", "spring_enrolled", "prior_award", "proof_ready", "ack_review"] },
  { key: "edu", title: "Confirm you're a student", line: "We send a code to your college email, the one ending in .edu. It's how EFF knows you're a student.", keys: [] },
  { key: "school", title: "You and your school", line: "So we know where you are. GPA doesn't matter.", keys: ["first_name", "last_name", "phone", "school", "state", "student_id", "classification", "enrollment", "major", "grad_term", "living", "about_me"] },
  { key: "what", title: "What you need", line: "Just the item and the price. You don't have to write a story.", keys: ["category", "need_detail", "amount", "book_voucher", "what_happened", "school_impact"] },
  { key: "bill", title: "Your gift card", line: "If you're selected, your grant comes as a digital gift card from Tremendous, by email. The earliest any money goes out is January 10.", keys: ["giftcard_ok", "bill_total", "book_voucher_more", "rest_plan", "due_date", "send_how", "zelle_name", "zelle_contact", "zelle_confirm", "cashapp_tag", "cashapp_name", "cashapp_confirm", "pay_to", "vendor_name", "vendor_contact", "account_ref", "acct_name", "pay_how", "pay_link", "mail_to", "pay_other", "lease_unit", "service_zip", "store", "giftcard_email"] },
  { key: "proof", title: "Proof", line: "Your Spring 2027 schedule and transcript, plus proof of what you need with the price showing. A phone photo or screenshot is fine.", keys: [] },
  { key: "aid", title: "Money you've already tried", line: "So we know what's left.", keys: ["bal_screened", "loans_accepted", "parent_plus", "plus_unsub", "tried", "eff_before", "eff_before_what"] },
  { key: "more", title: "Anything else", line: "Optional, but it helps us help you.", keys: ["anything_else"] },
  { key: "send", title: "Check it and send", line: "Read it over once. Then it's on its way to EFF.", keys: ["truth"] },
];

type Props = {
  prog: Program; app: App | null; answers: Record<string, unknown>;
  field: (q: Question) => ReactNode; docs: ReactNode; send: () => void;
  sending: boolean; saveState: string; err: string;
};

export function filled(q: Question, v: unknown) {
  if (Array.isArray(v)) return v.length > 0;
  return String(v ?? "").trim() !== "";
}

/* The proof question names the proof for what she picked ("Can you upload your book list ... before you send this?"). */
export function labelFor(q: Question, category: unknown) {
  const proof = q.key === "proof_ready" ? proofFor(q, category) : "";
  return proof ? `Can you upload ${proof} before you send this?` : q.label;
}

/* A must answer that rules her out: why, and one place to go instead. */
export function MustNo({ q }: { q: Question }) {
  const href = q.must_link?.href ? q.must_link.href.replace(/^https:\/\/reach\.estherfundsfoundation\.org(?=\/)/, "") : "";
  useEffect(() => { count(`grant-pre-${q.key}`.slice(0, 40), "act"); }, [q.key]);
  return (
    <div className="ap-must" role="alert">
      {q.must_note || "This grant isn't open to you based on this answer."}
      {href && q.must_link
        ? <div style={{ marginTop: 10 }}><a className="sc-btn" href={href}>{q.must_link.label}</a></div>
        : <div style={{ marginTop: 8, fontWeight: 400 }}>You still have options: <Link href="/emergency">REACH Emergency</Link> builds a plan for what you&rsquo;re facing.</div>}
    </div>
  );
}

type ScreenHit = { word: string; key: string; label: string; message: string };

/* Why it can't be sent, with the place to go as a button instead of a long address that runs off a phone. */
function ScreenNo({ hit, onFix }: { hit: ScreenHit; onFix: (() => void) | null }) {
  const m = hit.message.match(/^([\s\S]*?)(?::\s*)?reach\.estherfundsfoundation\.org(\/\S*)\s*$/);
  const lead = (m ? m[1] : hit.message).replace(/\s*(For a school balance, a free REACH Balance Screening can help|REACH Emergency can help you find rent help near you)\s*$/, "");
  const href = m ? m[2] : "";
  return (
    <div className="ap-must" role="alert">
      {lead}
      <div style={{ marginTop: 10, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        {onFix ? <button type="button" className="sc-btn" onClick={onFix}>Go to that answer</button> : null}
        {href ? <a className="sc-btn ghost" href={href}>{hit.word === "rent" ? "Find rent help near you" : "Get a free REACH Balance Screening"}</a> : null}
      </div>
    </div>
  );
}

export default function Wizard({ prog, app, answers, field, docs, send, sending, saveState, err }: Props) {
  const qs = (prog.questions || []).filter((q) => shown(q, answers));
  const known = new Set(GROUPS.flatMap((g) => g.keys));
  const steps = GROUPS.map((g) => ({
    ...g,
    qs: g.key === "more" ? [...qs.filter((q) => g.keys.includes(q.key)), ...qs.filter((q) => !known.has(q.key))] : qs.filter((q) => g.keys.includes(q.key)),
  })).filter((g) => g.key === "proof" ? (prog.documents || []).length > 0 : g.key === "edu" ? Boolean(prog.require_edu) : g.qs.length > 0);

  /* EFF sent it back for something: open on the files, not on step 1 (31 Dec 2026). Back still reaches every answer. */
  const [i, setI] = useState(() => app?.status === "more_info" ? Math.max(0, steps.findIndex((s) => s.key === "proof")) : 0);
  const [warn, setWarn] = useState("");
  useEffect(() => { setWarn(""); }, [i]);

  const step = steps[Math.min(i, steps.length - 1)];
  const needDoc = (d: DocReq) => d.required || (d.required_when ? shown({ key: d.key, label: d.label, kind: "doc", show_if: d.required_when }, answers) : false);
  const docsMissing = (prog.documents || []).filter((d) => needDoc(d) && !app?.documents?.find((x) => x.key === d.key));
  const [edu, setEdu] = useState<string | null>(null);
  /* Tuition, a school balance or rent in her written answers can't be sent (21 Dec 2026, Shayna: "any words or
     explanations of tuition or balance is auto deny or rent"). MyEFF's eff_grant_screen_check decides, the same rule
     the database enforces at Send, so she sees why while she can still fix it. */
  const [screen, setScreen] = useState<ScreenHit | null>(null);
  useEffect(() => {
    if (step.key !== "send") return;
    let gone = false;
    const t = setTimeout(() => {
      call<ScreenHit | null>("eff_grant_screen_check", { p_program: prog.key, p_answers: answers })
        .then((h) => { if (gone) return; setScreen(h || null); if (h) count(`grant-words-${h.word}`, "act"); })
        .catch(() => { if (!gone) setScreen(null); });
    }, 300);
    return () => { gone = true; clearTimeout(t); };
  }, [step.key, answers, prog.key]);
  const screenAt = screen ? steps.findIndex((s) => s.qs.some((q) => q.key === screen.key)) : -1;
  const blocked = step.qs.find((q) => (q.must && filled(q, answers[q.key]) && String(answers[q.key]) !== q.must) || blockedPick(q, answers[q.key]));
  const anyNo = qs.some((q) => blockedPick(q, answers[q.key]));

  function next() {
    const miss = step.qs.filter((q) => q.required && !filled(q, answers[q.key]));
    if (miss.length) { setWarn(`Answer ${miss.length === 1 ? "this one" : "these"} to keep going: ${miss.map((q) => q.label.replace(/\?$/, "")).join("; ")}.`); return; }
    const badMail = step.qs.find((q) => q.personal && filled(q, answers[q.key]) && personalEmailProblem(answers[q.key]));
    if (badMail) { setWarn(personalEmailProblem(answers[badMail.key]) || ""); return; }
    if (overCat) { setWarn(`For this kind of help the most EFF can give is $${catCap}. Ask for up to $${catCap}.`); return; }
    if (step.key === "edu" && !edu) { setWarn("Confirm your college email to keep going."); return; }
    if (step.key === "proof" && docsMissing.length) { setWarn(`Add ${docsMissing.map((d) => d.label.toLowerCase()).join(" and ")} to keep going.`); return; }
    if (blocked) return;
    setI((n) => Math.min(n + 1, steps.length - 1));
    window.scrollTo({ top: document.getElementById("em-wiz")?.offsetTop ? (document.getElementById("em-wiz")!.offsetTop - 80) : 0, behavior: "smooth" });
  }

  const amt = Number(String(answers.amount ?? "").replace(/[^0-9.]/g, ""));
  /* Each category carries its own limit in its label, e.g. "Groceries (up to $150)". */
  const catCap = Number((String(answers.category ?? "").match(/up to \$(\d+)/) || [])[1] || 0);
  const asksAmount = step.qs.some((q) => q.key === "amount");
  const overCat = asksAmount && catCap > 0 && amt > catCap;
  const over = asksAmount && prog.max_award && amt > Number(prog.max_award) && !overCat;
  /* A bill much bigger than what EFF can give: she may still send it, but say plainly what usually happens. */
  const billTotal = Number(String(answers.bill_total ?? "").replace(/[^0-9.]/g, ""));
  const canGive = catCap || Number(prog.max_award || 0);
  const gap = step.key === "bill" && billTotal > 0 && canGive > 0 ? billTotal - Math.min(amt || canGive, canGive) : 0;
  const bigGap = gap > 0 && billTotal > canGive * 1.5;
  const hasPlan = String(answers.rest_plan ?? "").trim().length >= 20;
  /* A question added after she passed its step (or skipped some other way) never stopped her: name it on the
     last step with a button straight to it, instead of only the server's refusal. */
  const unanswered = steps.flatMap((s, at) => s.key === "send" ? [] : s.qs.filter((q) => q.required && !filled(q, answers[q.key])).map((q) => ({ q, at })));
  const pct = Math.round(((i + 1) / steps.length) * 100);

  return (
    <section className="em-wiz" id="em-wiz" aria-label="Your emergency grant request">
      <div className="em-top">
        <span className="em-count">Step {i + 1} of {steps.length}</span>
        <span className="em-save">{saveState === "saving" ? "Saving…" : saveState === "saved" ? "Saved" : ""}</span>
      </div>
      <div className="em-bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
      <ol className="em-dots" aria-hidden="true">{steps.map((s, n) => <li key={s.key} className={n < i ? "done" : n === i ? "on" : ""}>{s.title}</li>)}</ol>

      <div className="em-card" key={step.key}>
        <h2>{step.title}</h2>
        <p className="em-line">{step.line}</p>

        {step.key === "edu" ? <EduCheck onDone={setEdu} /> : null}
        {step.key === "proof" && prog.key === "emergency-grant" ? <AiNote /> : null}
        {step.key === "proof" ? docs : step.qs.map((q) => (
          <div className="em-q" key={q.key}>
            <label className="sc-field" style={{ color: "var(--i)", fontSize: 17 }}>
              <span style={{ fontWeight: 700 }}>{labelFor(q, answers.category)}{q.required ? "" : <em className="em-opt"> (optional)</em>}</span>
              {q.help ? <span className="sc-small" style={{ fontWeight: 400 }}>{q.help}</span> : null}
              {field(q)}
            </label>
            {blockedPick(q, answers[q.key]) ? <NoBox b={blockedPick(q, answers[q.key])!} where="grant" /> : null}
            {q.must && filled(q, answers[q.key]) && String(answers[q.key]) !== q.must ? <MustNo q={q} /> : null}
            {q.kind === "long" && q.max ? <p className="sc-small" style={{ margin: "4px 0 0", textAlign: "right" }}>{String(answers[q.key] ?? "").length} / {q.max}</p> : null}
          </div>
        ))}

        {overCat ? <p className="sc-note" role="alert" style={{ color: "#b3123a", fontWeight: 600 }}>For this kind of help the most EFF can give is ${catCap}. Ask for up to ${catCap}.</p> : null}
        {bigGap ? (
          <div className="sc-note em-gap" role="status">
            <b>Your bill is ${billTotal.toLocaleString()}, and the most EFF can give for this is ${canGive.toLocaleString()}.</b> That leaves about <b>${Math.round(gap).toLocaleString()}</b> still owed.
            {hasPlan
              ? <> Thank you for telling us how you&rsquo;ll cover the rest. That helps your request.</>
              : <> Our grant is meant to finish a bill, not chip at it, so requests like this are often not approved when we can&rsquo;t see how the rest gets paid. You can still send it. Your chance is much better if you tell us below how you&rsquo;ll cover the other ${Math.round(gap).toLocaleString()} (a payment plan, financial aid on the way, family, a loan or another grant).</>}
          </div>
        ) : null}
        {over ? <p className="sc-note">EFF can give up to <b>${Number(prog.max_award).toLocaleString()}</b> right now. You can still ask; if it&rsquo;s more, tell us in &ldquo;Anything else&rdquo; how the rest will be covered.</p> : null}

        {step.key === "send" ? (
          <dl className="em-review">
            {steps.filter((s) => s.key !== "send").map((s, n) => (
              <div key={s.key}>
                <dt>{s.title} <button type="button" className="em-edit" onClick={() => setI(n)}>Edit</button></dt>
                <dd>
                  {s.key === "edu" ? (edu || "Not confirmed yet") : s.key === "proof"
                    ? (app?.documents || []).map((d) => d.name).join(", ") || "No files yet"
                    : s.qs.filter((q) => filled(q, answers[q.key])).map((q) => {
                        const v = answers[q.key];
                        const t = Array.isArray(v) ? v.join(", ") : String(v);
                        return <span key={q.key}>{q.key === "amount" ? `$${t}` : t.length > 140 ? t.slice(0, 140) + "…" : t}</span>;
                      })}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}

        {step.key === "send" && screen ? <ScreenNo hit={screen} onFix={screenAt >= 0 ? () => setI(screenAt) : null} /> : null}
        {step.key === "send" && unanswered.length ? (
          <div className="sc-note" role="alert" style={{ color: "#b3123a", fontWeight: 600 }}>
            {unanswered.length === 1 ? "One question still needs an answer before you can send:" : `${unanswered.length} questions still need an answer before you can send:`}
            <ul style={{ margin: "8px 0 0", paddingLeft: 18, fontWeight: 400 }}>
              {unanswered.map((u) => (
                <li key={u.q.key} style={{ marginBottom: 6 }}>
                  {u.q.label} <button type="button" className="em-edit" onClick={() => setI(u.at)}>Answer it</button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {warn ? <p className="sc-note" role="alert" style={{ color: "#b3123a", fontWeight: 600 }}>{warn}</p> : null}
        {err && !(step.key === "send" && unanswered.length) ? <p className="sc-note" role="alert" style={{ color: "#b3123a", fontWeight: 600 }}>{err}</p> : null}

        {step.key === "send" && filled({ key: "giftcard_email", label: "", kind: "text" }, answers.giftcard_email) ? (
          <p className="sc-note em-mail"><b>If you&rsquo;re selected, your gift card goes to {String(answers.giftcard_email).trim()}.</b> It comes from Tremendous. Check the spelling now, because that&rsquo;s where the money goes.</p>
        ) : null}
        {step.key === "send" && prog.key === "emergency-grant" ? <AiNote /> : null}
        <div className="em-nav">
          {i > 0 ? <button type="button" className="sc-btn ghost" onClick={() => setI(i - 1)}>Back</button> : <span />}
          {step.key === "send"
            ? <button type="button" className="sc-btn coral em-go" disabled={sending || anyNo || Boolean(screen) || unanswered.length > 0 || step.qs.some((q) => q.must && String(answers[q.key] ?? "") !== q.must)} onClick={send}>{sending ? "Sending…" : app?.status === "more_info" ? "Send it again" : "Send my request"}</button>
            : <button type="button" className="sc-btn em-go" disabled={Boolean(blocked)} onClick={next}>Next</button>}
        </div>
      </div>
      <p className="sc-small em-foot">Your answers save as you go. Close this and come back anytime on <Link href="/account">My REACH</Link>.</p>
    </section>
  );
}

/* Confirm a college .edu email (the same check Finals Fuel uses: MyEFF's /api/finals/code emails a code to it,
   eff_finals_code_verify checks it, eff_reach_edu_status reads it back). The personal email got the sign-in code. */
function EduCheck({ onDone }: { onDone: (e: string | null) => void }) {
  const [se, setSe] = useState("");
  const [code, setCode] = useState("");
  const [stage, setStage] = useState<"load" | "ask" | "code" | "none" | "done">("load");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [backup, setBackup] = useState(false);
  const [noneCollege, setNoneCollege] = useState("");
  const [sentAt, setSentAt] = useState<number>(0);
  const [now, setNow] = useState(Date.now());
  const tok = () => readPass()?.token || "";
  useEffect(() => {
    call<{ verified: string | null; pending: string | null; pending_at?: string | null; backup?: string | null; none?: string | null }>("eff_reach_edu_status", { p_token: tok() })
      .then((s) => {
        if (s.verified) { setSe(s.verified); setStage("done"); onDone(s.verified); }
        else if (s.backup) { setSe(s.backup); setNoneCollege(s.none || ""); setBackup(true); setStage("done"); onDone(s.backup); }
        else { if (s.pending) { setSe(s.pending); setSentAt(s.pending_at ? new Date(s.pending_at).getTime() : Date.now()); } setStage(s.pending ? "code" : "ask"); }
      })
      .catch(() => setStage("ask"));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (stage !== "code") return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [stage]);
  const wait = Math.max(0, Math.ceil((sentAt + 125000 - now) / 1000));
  async function send() {
    setBusy(true); setMsg("");
    try {
      const r = await fetch(`${MYEFF}/api/finals/code`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: tok(), school_email: se.trim(), purpose: "grant" }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "The code didn't send. Try again.");
      setSentAt(Date.now()); setNow(Date.now()); setStage("code");
    } catch (e) { setMsg(e instanceof Error ? e.message : "The code didn't send."); }
    setBusy(false);
  }
  async function verify() {
    setBusy(true); setMsg("");
    try {
      await call("eff_finals_code_verify", { p_token: tok(), p_school_email: se.trim(), p_code: code.trim() });
      setStage("done"); onDone(se.trim().toLowerCase());
    } catch (e) { setMsg(e instanceof Error ? e.message : "That code didn't work."); }
    setBusy(false);
  }
  // The code never came (some colleges' mail servers hold outside email): go on without it. Her schedule and
  // transcript are required anyway, and a reviewer checks the name and school on them by hand.
  async function skip() {
    setBusy(true); setMsg("");
    try {
      await call("eff_reach_edu_backup", { p_token: tok(), p_school_email: se.trim() });
      setBackup(true); setStage("done"); onDone(se.trim().toLowerCase());
    } catch (e) { setMsg(e instanceof Error ? e.message : "That didn't work. Try again."); }
    setBusy(false);
  }
  // Her college gives students no email at all: she names the college and goes on; the reviewer checks her documents.
  async function none() {
    setBusy(true); setMsg("");
    try {
      const s = await call<{ backup?: string | null }>("eff_reach_edu_none", { p_token: tok(), p_college: noneCollege.trim() });
      setBackup(true); setStage("done"); onDone((s && s.backup) || null);
    } catch (e) { setMsg(e instanceof Error ? e.message : "That didn't work. Try again."); }
    setBusy(false);
  }
  if (stage === "load") return <p className="sc-small">Checking…</p>;
  if (stage === "done") return backup
    ? <p className="sc-note" style={{ fontWeight: 600 }}>✓ {noneCollege ? <>Continuing without a college email ({noneCollege}).</> : <>Continuing without the code for {se}.</>} Make sure your Spring 2027 schedule and transcript show your name and school: a person at EFF checks them.</p>
    : <p className="sc-note" style={{ fontWeight: 600 }}>✓ Confirmed: {se}</p>;
  return (
    <div className="em-q">
      {stage === "ask" ? (<>
        <label className="sc-field" style={{ color: "var(--i)", fontSize: 17 }}>
          <span style={{ fontWeight: 700 }}>The email your college gave you (most end in .edu)</span>
          <input type="email" inputMode="email" autoComplete="email" placeholder="you@yourcollege.edu" value={se} onChange={(e) => setSe(e.target.value)} />
        </label>
        <button type="button" className="sc-btn" disabled={busy || !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(se.trim())} onClick={send}>{busy ? "Sending…" : "Send my code"}</button>
        <p className="sc-small">Your school email doesn&rsquo;t end in .edu? Use it anyway. Only personal emails like Gmail or iCloud won&rsquo;t work. Not sure what it is? It&rsquo;s usually the email you use to sign in to your college portal or Canvas.</p>
        <button type="button" className="sc-btn ghost" onClick={() => { setMsg(""); setStage("none"); }}>My college didn&rsquo;t give me an email</button>
      </>) : stage === "none" ? (<>
        <label className="sc-field" style={{ color: "var(--i)", fontSize: 17 }}>
          <span style={{ fontWeight: 700 }}>The name of your college</span>
          <input autoComplete="organization" placeholder="e.g. Miami Dade College" value={noneCollege} onChange={(e) => setNoneCollege(e.target.value)} />
        </label>
        <p className="sc-small">Almost every college gives students an email, so check your college portal first. If yours truly doesn&rsquo;t, you can keep going: your Spring 2027 schedule and transcript (you&rsquo;ll upload them later) must show your name and school, and a person at EFF checks them.</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" className="sc-btn" disabled={busy || noneCollege.trim().length < 3} onClick={none}>{busy ? "Saving…" : "Continue"}</button>
          <button type="button" className="sc-btn ghost" disabled={busy} onClick={() => setStage("ask")}>I do have one</button>
        </div>
      </>) : (<>
        <label className="sc-field" style={{ color: "var(--i)", fontSize: 17 }}>
          <span style={{ fontWeight: 700 }}>Type the 6-digit code we sent to {se}</span>
          <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
        </label>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" className="sc-btn" disabled={busy || code.length !== 6} onClick={verify}>{busy ? "Checking…" : "Confirm"}</button>
          <button type="button" className="sc-btn ghost" disabled={busy} onClick={() => { setCode(""); setStage("ask"); }}>Use a different email or resend</button>
        </div>
        <p className="sc-small">Check your college inbox, its junk or spam folder, and any &ldquo;quarantine&rdquo; email from your school. It can take a few minutes.</p>
        <div className="em-q" style={{ marginTop: 8 }}>
          <p className="sc-small" style={{ fontWeight: 700 }}>Code not coming?</p>
          <p className="sc-small">Some colleges block outside email. You don&rsquo;t need to email us: you can keep going without it. Your Spring 2027 schedule and transcript (you&rsquo;ll upload them later) must show your name and school, and a person at EFF checks them.</p>
          <button type="button" className="sc-btn ghost" disabled={busy || wait > 0} onClick={skip}>{wait > 0 ? `Continue without the code (in ${Math.floor(wait / 60)}:${String(wait % 60).padStart(2, "0")})` : "Continue without the code"}</button>
        </div>
      </>)}
      {msg ? <p className="sc-note" role="alert" style={{ color: "#b3123a", fontWeight: 600 }}>{msg}</p> : null}
    </div>
  );
}

/* Where the request is, Beam-style: four stops, lit as it moves. */
export function Tracker({ app, prog, clock }: { app: App; prog: Program; clock: string | null }) {
  const paid = (app.payments || []).length > 0;
  const stop = paid ? 4 : ["awarded", "not_selected"].includes(app.status) ? 3 : ["reviewing", "more_info"].includes(app.status) ? 2 : ["submitted"].includes(app.status) ? 1 : 0;
  const stops = [
    { t: "Sent", s: app.submitted_at ? new Date(app.submitted_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/New_York" }) + " ET" : "" },
    { t: app.status === "more_info" ? "EFF needs something" : "Being read", s: app.status === "more_info" ? "Add it below and send again" : "By EFF" },
    { t: app.status === "not_selected" ? "Decided" : "Approved", s: app.status === "not_selected" ? "Not this time" : app.award_amount ? `$${Number(app.award_amount).toLocaleString()}` : prog.review_weekday != null ? "Reviewed every Thursday" : prog.turnaround_hours ? `Within ${prog.turnaround_hours} weekday hours` : "" },
    { t: "Paid", s: paid ? `to ${app.payments![0].to}` : prog.review_weekday != null ? "A digital gift card from Tremendous, by email" : "Straight to the bill" },
  ];
  if (stop === 0 || app.status === "withdrawn") return null;
  return (
    <div className="em-track" aria-label="Where your request is">
      <ol>{stops.map((x, n) => (
        <li key={x.t} className={n + 1 < stop ? "done" : n + 1 === stop ? (app.status === "more_info" || app.status === "not_selected" ? "warn" : "on") : ""}>
          <i aria-hidden="true">{n + 1 < stop || (n + 1 === stop && stop === 4) ? "✓" : n + 1}</i><b>{x.t}</b><span>{x.s}</span>
        </li>
      ))}</ol>
      {clock ? <p className="ap-clock">{clock}</p> : null}
      {app.status === "not_selected" && app.decided_at ? (
        <p className="ap-clock" style={{ color: "#b3123a", fontWeight: 700 }}>
          You can&rsquo;t submit a new request until {new Date(new Date(app.decided_at).getTime() + 21 * 86400000).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/New_York" })}.
        </p>
      ) : null}
    </div>
  );
}

/* While she waits: help that doesn't wait on EFF. Every link is a page that already exists. */
export function WhileYouWait() {
  const M = "https://my.estherfundsfoundation.org";
  const items = [
    { h: "/emergency", t: "REACH Emergency", d: "A step-by-step plan for tonight, with your campus emergency fund first." },
    { h: `${M}/kit/benefits`, t: "Benefits Check", d: "SNAP, Medicaid, phone and internet help you may already qualify for." },
    { h: `${M}/kit/food`, t: "Food tonight", d: "Pantries, meals and grocery help near your campus." },
    { h: "/holdup", t: "HOLD UP", d: "Paste your school bill and see your real balance before a hold." },
    { h: "/screening", t: "Balance Screening", d: "Owe your school? See what it can do, free. EFF can write to your school for you." },
  ];
  return (
    <section className="em-wait">
      <h2>While you wait</h2>
      <p className="sc-small" style={{ marginTop: 0 }}>You don&rsquo;t have to sit still. These don&rsquo;t change your request.</p>
      <div className="em-wait-grid">{items.map((x) => <a key={x.t} href={x.h}><b>{x.t}</b><span>{x.d}</span></a>)}</div>
      <p className="sc-small">In danger, or thinking about hurting yourself? Call or text <a href="tel:988">988</a>, or call <a href="tel:911">911</a>.</p>
    </section>
  );
}

/* Before sign-in: can you apply? One question at a time, nothing saved but this tab (21 Dec 2026, Shayna: "are you
   applying for a balance? if yes ... u dont qualify, are u applying for books? can u submit proof?"). The order: the
   yes/no questions of the first group (balance, rent, enrolled, registered), then what she needs (with EFF's can't-help
   list, an automatic no), then the ones that only make sense once she's picked: proof of it, and the review promise.
   A question appears only when everything before it is answered the way that lets her apply. */
const AFTER_PICK = ["proof_ready", "ack_review"];
type PreStep = { q: Question; cat: boolean };
export function PreCheck({ prog, onPass }: { prog: Program; onPass: (a: Record<string, string>) => void }) {
  const musts = (prog.questions || []).filter((q) => q.must && GROUPS[0].keys.includes(q.key));
  const cat = (prog.questions || []).find((q) => q.key === "category" && (q.blocked || []).length > 0);
  const [a, setA] = useState<Record<string, string>>({});
  if (!musts.length) return null;
  const order: PreStep[] = [
    ...musts.filter((q) => !AFTER_PICK.includes(q.key)).map((q) => ({ q, cat: false })),
    ...(cat ? [{ q: cat, cat: true }] : []),
    ...AFTER_PICK.map((k) => musts.find((q) => q.key === k)).filter((q): q is Question => Boolean(q)).map((q) => ({ q, cat: false })),
  ];
  const passes = (st: PreStep) => st.cat ? Boolean(a.category) && !blockedPick(st.q, a.category) : a[st.q.key] === st.q.must;
  const showing: PreStep[] = [];
  for (const st of order) { showing.push(st); if (!passes(st)) break; }
  const done = order.every(passes);
  const left = prog.first_cap && prog.first_left != null ? prog.first_left : null;
  /* When the next question appears, bring it up the screen so she doesn't have to hunt for it. */
  const seen = useRef(1);
  useEffect(() => {
    if (showing.length <= seen.current) { seen.current = showing.length; return; }
    seen.current = showing.length;
    const els = document.querySelectorAll(".em-pre .em-q");
    const last = els[els.length - 1] as HTMLElement | undefined;
    const calm = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    last?.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
  }, [showing.length]);
  return (
    <section className="em-pre">
      <span className="em-count">{done ? "You can apply" : `Question ${showing.length} of ${order.length}`}</span>
      <h2>First, can you apply?</h2>
      {prog.first_cap ? (
        <p className="em-first" role="status">
          This round takes <b>{prog.first_cap}</b> applications, then it closes.{left != null ? <> <b>{left}</b> {left === 1 ? "spot is" : "spots are"} left.</> : null} Have your proof ready before you start.
        </p>
      ) : null}
      {showing.map((st) => st.cat ? (
        <div className="em-q" key={st.q.key}>
          <p style={{ fontWeight: 700, margin: "0 0 8px" }}>{st.q.label}</p>
          <div className="sc-pills">{(st.q.options || []).map((o) => <button type="button" key={o} className={`sc-pill${a.category === o ? " on" : ""}`} aria-pressed={a.category === o} onClick={() => setA({ ...a, category: o })}>{o}</button>)}</div>
          <p className="em-no-h">{st.q.blocked_heading || "EFF can't help with these"}</p>
          <div className="sc-pills em-no-pills">{(st.q.blocked || []).map((b) => <button type="button" key={b.key} className={`sc-pill${a.category === b.label ? " on" : ""}`} aria-pressed={a.category === b.label} onClick={() => setA({ ...a, category: b.label })}>{shortLabel(b.label)}{b.kind === "paused" ? " (not right now)" : ""}</button>)}</div>
          {blockedPick(st.q, a.category) ? <NoBox b={blockedPick(st.q, a.category)!} where="grant" /> : null}
        </div>
      ) : (
        <div className="em-q" key={st.q.key}>
          <p style={{ fontWeight: 700, margin: st.q.help ? "0 0 4px" : "0 0 8px" }}>{labelFor(st.q, a.category)}</p>
          {st.q.help ? <p className="sc-small" style={{ margin: "0 0 8px" }}>{st.q.help}</p> : null}
          <div className="sc-pills">{["Yes", "No"].map((o) => <button type="button" key={o} className={`sc-pill${a[st.q.key] === o ? " on" : ""}`} aria-pressed={a[st.q.key] === o} onClick={() => setA({ ...a, [st.q.key]: o })}>{o}</button>)}</div>
          {a[st.q.key] && a[st.q.key] !== st.q.must ? <MustNo q={st.q} /> : null}
        </div>
      ))}
      {done ? <div className="em-nav"><span /><button type="button" className="sc-btn em-go" onClick={() => onPass(a)}>You can apply. Start</button></div> : null}
    </section>
  );
}
