"use client";

import { useEffect, useState } from "react";
import { MYEFF, readPass } from "../myreach/pass";

/* REACH AI: build this scholarship's kit (31 Dec 2026). MyEFF's /api/reach/ai/kit reads the scholarship off its own
   page, then builds each essay from her own essay bank (her words, arranged and fitted; [ADD: ...] where something
   is missing), breaks down every requirement, drafts the short answers from her profile, and coaches her.
   "Use this essay" puts the draft in her kit below, where she edits it. She submits on their page herself. */

type Q = { question: string; limit: number | null; source: string };
type E = { question: string; draft: string; built_from: string[]; missing: string[]; words: number; adds: number };
type R = { item: string; status: "you have it" | "you need to get it" | "check"; how: string };
type Kit = {
  title: string; page: { status: string; deadline: string | null; amount: string | null; apply_url: string | null } | null;
  questions: Q[]; essays: E[]; requirements: R[]; short_answers: Array<{ field: string; answer: string }>; coach: string[]; next_step: string;
  created_at?: string; cached?: boolean; note?: string; error?: string;
};

const STEPS = ["Opening their page…", "Reading every question they ask…", "Going through your essay bank…", "Building your essays from your own words…", "Breaking down what you need…", "Almost ready…"];
const TONE: Record<R["status"], string> = { "you have it": "ok", "you need to get it": "need", check: "check" };
const LABEL: Record<R["status"], string> = { "you have it": "You have it", "you need to get it": "Get this", check: "Check" };

function Copy({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return <button type="button" className={`aw-copy${done ? " done" : ""}`} onClick={async () => { try { await navigator.clipboard.writeText(text); } catch { /* old browser */ } setDone(true); setTimeout(() => setDone(false), 1600); }}>{done ? "Copied ✓" : label}</button>;
}

export function AiKit({ appId, applyEssay }: { appId: string; applyEssay: (q: Q | null, draft: string) => void }) {
  const [kit, setKit] = useState<Kit | null>(null);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [err, setErr] = useState("");
  const [used, setUsed] = useState<number | null>(null);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 12000);
    return () => clearInterval(t);
  }, [busy]);

  async function go(refresh = false) {
    const p = readPass();
    if (!p) { setErr("Sign in to My REACH first."); return; }
    setErr(""); setBusy(true); setStep(0); setUsed(null);
    try {
      const r = await fetch(`${MYEFF}/api/reach/ai/kit`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pass: p.token, app: appId, refresh }) });
      const j = (await r.json().catch(() => ({}))) as Kit;
      if (!r.ok) throw new Error(j.error || "Your kit didn't finish. Try again in a minute.");
      setKit(j);
    } catch (e) { setErr(e instanceof Error ? e.message : "Your kit didn't finish. Try again in a minute."); }
    setBusy(false);
  }

  return (
    <section className="aw-ai" aria-live="polite">
      <div className="aw-ai-head">
        <span className="aw-ai-tag">REACH AI</span>
        <h2>Build my kit</h2>
        <p>REACH opens their page, finds every question, builds your essays from <b>your own words</b> in your essay bank, and breaks down everything you need. Where something is missing it writes <b>[ADD: …]</b> for you to fill in. It never makes anything up. You read every line and submit it yourself.</p>
        {!kit && !busy ? <button type="button" className="sc-btn" onClick={() => go(false)}>Build my kit</button> : null}
      </div>
      {busy ? <div className="aw-ai-wait"><span className="aw-ai-dot" aria-hidden /> {STEPS[step]}</div> : null}
      {err ? <p className="aw-err">{err}</p> : null}
      {kit && !busy ? (
        <div className="aw-aik">
          {kit.next_step ? <p className="aw-ai-overall"><b>Today:</b> {kit.next_step.replace(/^today[,:]?\s*/i, "")}</p> : null}
          {kit.page ? <p className="sc-small">Their page: <b>{kit.page.status === "open" ? "open now" : kit.page.status === "closed" ? "looks closed" : kit.page.status === "not_yet" ? "not open yet" : "check it"}</b>{kit.page.deadline ? ` · closes ${kit.page.deadline}` : ""}{kit.page.amount ? ` · ${kit.page.amount}` : ""}{kit.page.apply_url ? <> · <a href={kit.page.apply_url} target="_blank" rel="noreferrer">Their application ↗</a></> : null}</p> : <p className="sc-small">REACH couldn&rsquo;t read their page. Paste their question below so your essay answers it.</p>}

          {kit.questions?.length ? (
            <div className="aw-aik-block">
              <h3>What they ask</h3>
              <ol className="aw-aik-qs">{kit.questions.map((q) => <li key={q.question}>{q.question}{q.limit ? <span className="sc-small"> · {q.limit} words</span> : null}</li>)}</ol>
            </div>
          ) : null}

          {kit.essays?.map((e, i) => (
            <div key={i} className="aw-aik-block aw-draft">
              <div className="aw-drafthead"><h3>Essay {kit.essays.length > 1 ? i + 1 : ""}</h3><span className="sc-small">{e.words} words{e.adds ? ` · ${e.adds} [ADD] to fill in` : ""}</span></div>
              <p className="sc-small"><i>{e.question}</i></p>
              {e.built_from?.length ? <p className="sc-small">Built from: {e.built_from.join(", ")}</p> : null}
              <div className="aw-aik-essay">{e.draft.split(/(\[ADD:[^\]]*\])/g).map((part, k) => /^\[ADD:/.test(part) ? <mark key={k}>{part}</mark> : <span key={k}>{part}</span>)}</div>
              {e.missing?.length ? <ul className="aw-why">{e.missing.map((m) => <li key={m} className="c">{m}</li>)}</ul> : null}
              <div className="sc-acts">
                <button type="button" className="sc-btn sm" onClick={() => { applyEssay(kit.questions?.[i] || null, e.draft); setUsed(i); }}>{used === i ? "In your kit below ✓" : "Use this essay"}</button>
                <Copy text={e.draft} label="Copy" />
              </div>
            </div>
          ))}

          {kit.requirements?.length ? (
            <div className="aw-aik-block">
              <h3>What you need</h3>
              <div className="aw-aik-reqs">{kit.requirements.map((r) => (
                <div key={r.item} className={`aw-aik-req ${TONE[r.status] || "check"}`}><span>{LABEL[r.status] || "Check"}</span><div><b>{r.item}</b><p className="sc-small">{r.how}</p></div></div>
              ))}</div>
            </div>
          ) : null}

          {kit.short_answers?.length ? (
            <div className="aw-aik-block">
              <h3>Short answers for their form</h3>
              <div className="aw-answers">{kit.short_answers.map((a) => <div key={a.field} className="aw-ans"><span>{a.field}</span><p>{a.answer}</p><Copy text={a.answer} /></div>)}</div>
            </div>
          ) : null}

          {kit.coach?.length ? (
            <div className="aw-aik-block">
              <h3>Before you submit</h3>
              <ul className="aw-why">{kit.coach.map((c) => <li key={c}>{c}</li>)}</ul>
            </div>
          ) : null}

          <p className="sc-small">{kit.created_at ? `Built ${new Date(kit.created_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/New_York" })}. ` : ""}{kit.note ? `${kit.note} ` : ""}Every word must be true and yours. <button type="button" className="aw-link" onClick={() => go(true)}>Build again</button></p>
        </div>
      ) : null}
    </section>
  );
}
