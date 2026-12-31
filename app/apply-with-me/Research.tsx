"use client";

import { useEffect, useState } from "react";
import { MYEFF, readPass } from "../myreach/pass";

/* REACH AI: "Research scholarships for me" (31 Dec 2026). MyEFF's /api/reach/ai/research reads her Apply With Me
   profile, has Claude pick the scholarships in EFF's directory that truly fit her, and checks each one on the
   provider's own page (once for every student, saved 14 days). Her research is saved for a day. She still
   applies on the provider's page herself. */

type Page = { status: "open" | "closed" | "not_yet" | "unclear"; deadline: string | null; amount: string | null; requires: string[]; essay: string | null; apply_url: string | null; note: string | null; checked_at: string };
type Pick = {
  slug: string; title: string; sponsor: string | null; amount: string | null; deadline: string | null; deadline_kind: string; checked_by_eff: boolean;
  fit: "strong" | "good" | "stretch"; why: string[]; need: string[]; effort: "quick" | "medium" | "big"; first_step: string; page: Page | null;
};
type WebFind = { title: string; provider: string | null; amount: string | null; deadline: string | null; who: string; why: string[]; need: string[]; url: string; source: string };
type SchoolFind = WebFind & { kind: string; level: string | null };
type Res = { picks: Pick[]; web?: WebFind[]; school?: { name: string; items: SchoolFind[] } | null; overall: string; add_to_profile: string[]; considered?: number; created_at?: string; cached?: boolean; note?: string; error?: string };

const KIND: Record<string, string> = { foundation: "Your college\u2019s foundation", alumni: "Alumni", dean: "Dean of Students", department: "Your department", community: "Near campus", other: "Near campus" };
const STEPS = ["Reading your profile…", "Going through every open scholarship in EFF's directory…", "Searching JLV, The Scholarship Collective and providers' own sites…", "Looking at your college's foundation, alumni and Dean of Students…", "Picking the ones that really fit you…", "Checking each one on its own page…", "Breaking down what each one needs…", "Almost done…"];
const FIT = { strong: "Strong fit", good: "Good fit", stretch: "Worth a stretch" };
const EFFORT = { quick: "Quick to apply", medium: "A few hours", big: "Big application" };
const STATUS = { open: "Open now", closed: "Looks closed", not_yet: "Not open yet", unclear: "Check their page" };
const day = (s: string | null | undefined) => (s ? new Date(s.length === 10 ? `${s}T12:00:00` : s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" }) : "");

export function Research({ mine, add, addWeb, openKit }: { mine: Map<string, string>; add: (slug: string) => void; addWeb: (w: { title: string; url: string; deadline: string }) => void; openKit: (id: string) => void }) {
  const [res, setRes] = useState<Res | null>(null);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 14000);
    return () => clearInterval(t);
  }, [busy]);

  async function go(refresh = false) {
    const p = readPass();
    if (!p) { setErr("Sign in to My REACH first."); return; }
    setErr(""); setBusy(true); setStep(0);
    try {
      const r = await fetch(`${MYEFF}/api/reach/ai/research`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pass: p.token, refresh }) });
      const j = (await r.json().catch(() => ({}))) as Res;
      if (!r.ok) throw new Error(j.error || "The research didn't finish. Try again in a minute.");
      setRes(j);
    } catch (e) { setErr(e instanceof Error ? e.message : "The research didn't finish. Try again in a minute."); }
    setBusy(false);
  }

  return (
    <section className="aw-ai" aria-live="polite">
      <div className="aw-ai-head">
        <span className="aw-ai-tag">REACH</span>
        <h2>Research scholarships for me</h2>
        <p>REACH reads your profile, goes through every open scholarship in EFF&rsquo;s directory, picks the ones that really fit you, and checks each one on its own page. It also searches JLV College Counseling, The Scholarship Collective and providers&rsquo; own sites. It takes a minute or two. You still apply on their page yourself.</p>
        {!res && !busy ? <button type="button" className="sc-btn" onClick={() => go(false)}>Research for me</button> : null}
      </div>
      {busy ? (
        <div className="aw-ai-wait"><span className="aw-ai-dot" aria-hidden /> {STEPS[step]}</div>
      ) : null}
      {err ? <p className="aw-err">{err}</p> : null}
      {res && !busy ? (
        <>
          {res.overall ? <p className="aw-ai-overall">{res.overall}</p> : null}
          {res.add_to_profile?.length ? <p className="sc-small">To find even more: {res.add_to_profile.join(" · ")}</p> : null}
          <div className="aw-matches">
            {res.picks.map((m) => (
              <article key={m.slug} className={`aw-mcard aw-ai-card ${m.fit}`}>
                <div className="aw-ai-tags">
                  <span className={`aw-conf ${m.fit === "strong" ? "strong" : ""}`}>{FIT[m.fit]}</span>
                  <span className="aw-ai-chip">{EFFORT[m.effort]}</span>
                  {m.checked_by_eff ? <span className="aw-ai-chip ok">Checked by EFF</span> : null}
                </div>
                <h3><a href={`/scholarships/${m.slug}`} target="_blank" rel="noreferrer">{m.title}</a></h3>
                <p className="sc-small">{[m.sponsor, m.page?.amount || m.amount].filter(Boolean).join(" · ")}</p>
                <p className="sc-small">Closes: {m.page?.deadline || (m.deadline ? day(m.deadline) : m.deadline_kind === "rolling" ? "Rolling" : "See their page")}</p>
                <b className="aw-ai-l">Why it fits you</b>
                <ul className="aw-why">{m.why.map((w) => <li key={w}>{w}</li>)}</ul>
                {m.need.length ? (<><b className="aw-ai-l">What you&rsquo;ll need</b><ul className="aw-why">{m.need.map((w) => <li key={w} className="c">{w}</li>)}</ul></>) : null}
                {m.page ? (
                  <div className={`aw-ai-page ${m.page.status}`}>
                    <b>{STATUS[m.page.status]}</b> <span className="sc-small">· REACH read their page {day(m.page.checked_at)}</span>
                    {m.page.requires.length ? <p className="sc-small">They ask for: {m.page.requires.join("; ")}</p> : null}
                    {m.page.essay ? <p className="sc-small"><i>Essay: &ldquo;{m.page.essay}&rdquo;</i></p> : null}
                    {m.page.note ? <p className="sc-small">{m.page.note}</p> : null}
                  </div>
                ) : <p className="sc-small">REACH couldn&rsquo;t read their page this time. Check it before you apply.</p>}
                <p className="aw-ai-first"><b>Today:</b> {m.first_step}</p>
                {mine.has(m.slug) ? <button type="button" className="sc-btn ghost sm" onClick={() => openKit(mine.get(m.slug)!)}>Open my kit</button>
                  : <button type="button" className="sc-btn sm" onClick={() => add(m.slug)}>Apply With Me</button>}
              </article>
            ))}
          </div>
          {res.school?.items?.length ? (
            <>
              <h3 className="aw-ai-webh">At {res.school.name} and nearby</h3>
              <p className="sc-small">Money and help only students at your college can get, from its foundation, alumni, the Dean of Students, departments and the community around campus. Most students never hear about these. Read their page before you apply.</p>
              <div className="aw-matches">
                {res.school.items.map((w) => (
                  <article key={w.url} className="aw-mcard aw-ai-card">
                    <div className="aw-ai-tags"><span className="aw-ai-chip">{KIND[w.kind] || "Near campus"}</span></div>
                    <h3><a href={w.url} target="_blank" rel="noreferrer">{w.title}</a></h3>
                    <p className="sc-small">{[w.provider, w.amount].filter(Boolean).join(" · ")}</p>
                    <p className="sc-small">Closes: {w.deadline ? day(w.deadline) : "See their page"}</p>
                    {w.who ? <p className="sc-small">Who can apply: {w.who}</p> : null}
                    {w.why.length ? (<><b className="aw-ai-l">Why look at it</b><ul className="aw-why">{w.why.map((x) => <li key={x}>{x}</li>)}</ul></>) : null}
                    {w.need.length ? (<><b className="aw-ai-l">What you&rsquo;ll need</b><ul className="aw-why">{w.need.map((x) => <li key={x} className="c">{x}</li>)}</ul></>) : null}
                    <button type="button" className="sc-btn sm" onClick={() => addWeb({ title: w.title, url: w.url, deadline: w.deadline || "" })}>Apply With Me</button>
                  </article>
                ))}
              </div>
            </>
          ) : null}
          {res.web?.length ? (
            <>
              <h3 className="aw-ai-webh">Found on the web for you</h3>
              <p className="sc-small">Not in EFF&rsquo;s directory yet. REACH found these on JLV College Counseling, The Scholarship Collective and providers&rsquo; own sites, and opened each link. Read their page before you apply.</p>
              <div className="aw-matches">
                {res.web.map((w) => (
                  <article key={w.url} className="aw-mcard aw-ai-card">
                    <div className="aw-ai-tags"><span className="aw-ai-chip">{w.source === "provider" ? "Provider\u2019s own site" : `Found on ${w.source}`}</span></div>
                    <h3><a href={w.url} target="_blank" rel="noreferrer">{w.title}</a></h3>
                    <p className="sc-small">{[w.provider, w.amount].filter(Boolean).join(" · ")}</p>
                    <p className="sc-small">Closes: {w.deadline ? day(w.deadline) : "See their page"}</p>
                    {w.who ? <p className="sc-small">Who can apply: {w.who}</p> : null}
                    {w.why.length ? (<><b className="aw-ai-l">Why it fits you</b><ul className="aw-why">{w.why.map((x) => <li key={x}>{x}</li>)}</ul></>) : null}
                    {w.need.length ? (<><b className="aw-ai-l">What you&rsquo;ll need</b><ul className="aw-why">{w.need.map((x) => <li key={x} className="c">{x}</li>)}</ul></>) : null}
                    <button type="button" className="sc-btn sm" onClick={() => addWeb({ title: w.title, url: w.url, deadline: w.deadline || "" })}>Apply With Me</button>
                  </article>
                ))}
              </div>
            </>
          ) : null}
          <p className="sc-small">
            {res.created_at ? `Researched ${day(res.created_at)}. ` : ""}{res.note ? `${res.note} ` : ""}
            Always confirm the rules on the provider&rsquo;s page: REACH can be wrong.{" "}
            <button type="button" className="aw-link" onClick={() => go(true)}>Research again</button>
          </p>
        </>
      ) : null}
    </section>
  );
}
