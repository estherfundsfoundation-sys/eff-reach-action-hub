"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { SiteFoot, SiteTop } from "../myreach/ui";
import { count } from "../Count";
import { CHAPTERS, CHEAT, DATES, TEN, type Chapter } from "./content";
import { Lab, LAB_TITLE } from "./Lab";

/* Financial aid, a story you play (14 Dec 2026, Shayna: "i have adhd ... wish it was more interactive and story
   based ... interactive interactive practical where they can interact with it like a story"). The same eight parts
   and the same facts as the article (content.ts), one small screen at a time: Maya's story, something to DO, the
   plain words, one question, then the next move. Her place is kept in this browser only ("reach-aid-story").
   The article itself is still at /aid-explained/read. When a fact changes, change content.ts and Lab.tsx together. */

const KEY = "reach-aid-story";
const MYEFF = "https://my.estherfundsfoundation.org";
const STEPS = ["Story", "Try it", "Explain", "Check"];
type Do = { t: string; links: { label: string; href: string }[] };
const DO: Record<string, Do> = {
  gap: { t: "Find your own three numbers. Your price tag and your family number are on your aid offer and at StudentAid.gov.", links: [{ label: "See what you may be owed", href: "/owed" }, { label: "StudentAid.gov", href: "https://studentaid.gov" }] },
  pell: { t: "Check your own Pell bank before you change majors or drop to part time.", links: [{ label: "Protect my Pell", href: `${MYEFF}/kit/pell` }, { label: "StudentAid.gov", href: "https://studentaid.gov" }] },
  loans: { t: "Log in and make sure all three locks are open on your own loan. Parent told no? Use the exact words.", links: [{ label: "The Parent PLUS door, word for word", href: "/aid-moves#plus-denied" }, { label: "StudentAid.gov", href: "https://studentaid.gov" }] },
  sap: { t: "If your aid stopped for grades, fix that first. Build the folder, then ask.", links: [{ label: "How to appeal, with the words", href: "/aid-moves" }, { label: "Balance Review", href: "/balance" }] },
  second: { t: "Did your family’s money change after the FAFSA? Ask for a second look, with proof.", links: [{ label: "Second looks, with the words", href: "/aid-moves" }, { label: "What you may be owed", href: "/owed" }] },
  balance: { t: "Ask your bursar for your magic number today, then aim there.", links: [{ label: "Balance Review", href: "/balance" }, { label: "HOLD UP: read my bill", href: "/holdup" }] },
  leave: { t: "Thinking about leaving? Run your own dates before you sign anything.", links: [{ label: "Before You Withdraw", href: `${MYEFF}/kit/withdraw` }, { label: "Talk to a person at EFF", href: "/screening" }] },
  pots: { t: "File the FAFSA early, and don’t count on work-study for a bill that’s due now.", links: [{ label: "Remind me to file", href: `/remind?q=${encodeURIComponent("File my FAFSA")}` }, { label: "A bill is due this week", href: "/emergency" }] },
};
type Saved = { ch: number; step: number; done: string[] };

function Check({ c, onRight }: { c: Chapter; onRight: () => void }) {
  const [pick, setPick] = useState<number | null>(null);
  const chosen = pick === null ? null : c.q.options[pick];
  return (
    <div className="aex-check">
      <p className="aex-ask">{c.q.ask}</p>
      <div className="ae-q-opts">
        {c.q.options.map((o, i) => (
          <button key={o.t} type="button" className={`ae-opt${pick === i ? (o.right ? " yes" : " no") : ""}`} aria-pressed={pick === i}
            onClick={() => { setPick(i); if (o.right) onRight(); }}>{o.t}</button>
        ))}
      </div>
      {chosen ? <p className={`ae-q-why ${chosen.right ? "yes" : "no"}`} aria-live="polite">{chosen.right ? (/^(Yes|Right|Exactly)\b/.test(chosen.why) ? "" : "Yes! ") : (/^(No|Not)\b/.test(chosen.why) ? "" : "Not quite. ")}{chosen.why}{chosen.right ? "" : " Try another one."}</p> : null}
    </div>
  );
}

function Plain({ c }: { c: Chapter }) {
  const first = c.plain.findIndex((p) => typeof p !== "string");
  const [open, setOpen] = useState(first);
  return (
    <div className="aex-plain">
      {c.plain.map((p, i) => typeof p === "string"
        ? <p key={p} className="aex-say">{p}</p>
        : (
          <div key={p[0]} className={`aex-term${open === i ? " open" : ""}`}>
            <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}><b>{p[0]}</b><span aria-hidden="true">{open === i ? "–" : "+"}</span></button>
            {open === i ? <p>{p[1]}</p> : null}
          </div>
        ))}
      {c.table ? (
        <table className="ae-table"><thead><tr><th>{c.table.head[0]}</th><th>{c.table.head[1]}</th></tr></thead>
          <tbody>{c.table.rows.map(([a, b]) => <tr key={a}><td>{a}</td><td>{b}</td></tr>)}</tbody></table>
      ) : null}
      {c.box ? <div className={`ae-box ${c.box.kind}`}><h3>{c.box.title}</h3>{c.box.body.map((b) => <p key={b}>{b}</p>)}</div> : null}
    </div>
  );
}

export default function Play() {
  const [ch, setCh] = useState(-1);
  const [step, setStep] = useState(0);
  const [line, setLine] = useState(1);
  const [done, setDone] = useState<string[]>([]);
  const [last, setLast] = useState<{ ch: number; step: number } | null>(null);
  const [ready, setReady] = useState(false);
  const [right, setRight] = useState(false);
  const [copied, setCopied] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const N = CHAPTERS.length;

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null") as Saved | null;
      if (v && Array.isArray(v.done)) setDone(v.done.filter((k) => CHAPTERS.some((c) => c.key === k)));
      if (v && Number.isInteger(v.ch) && v.ch >= 0 && v.ch <= N && Number.isInteger(v.step)) setLast({ ch: v.ch, step: Math.max(0, Math.min(3, v.step)) });
    } catch { /* a private window: she just starts fresh */ }
    /* a link straight to a part (/aid-explained#balance), on arrival or while she is already here */
    const fromHash = () => {
      const h = window.location.hash.slice(1);
      const at = CHAPTERS.findIndex((c) => c.key === h);
      const to = at >= 0 ? at : h === "cheat" || h === "ten" || h === "next" ? N : -2;
      if (to === -2) return;
      setCh(to); setStep(0); setLine(1); setRight(false);
      if (to >= 0) setLast({ ch: to, step: 0 });
    };
    fromHash();
    setReady(true);
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [N]);

  useEffect(() => {
    if (!ready) return;
    const keep = ch >= 0 ? { ch, step } : last;
    try { localStorage.setItem(KEY, JSON.stringify({ ch: keep ? keep.ch : -1, step: keep ? keep.step : 0, done })); } catch { /* fine */ }
  }, [ch, step, done, last, ready]);

  const go = useCallback((c: number, s = 0) => {
    setCh(c); setStep(s); setLine(1); setRight(false);
    if (c >= 0) setLast({ ch: c, step: s });
    requestAnimationFrame(() => stage.current?.scrollIntoView({ block: "start", behavior: "auto" }));
  }, []);
  const toStep = useCallback((s: number) => {
    setStep(s); setRight(false);
    setLast((l) => (l ? { ...l, step: s } : l));
    requestAnimationFrame(() => stage.current?.scrollIntoView({ block: "start", behavior: "auto" }));
  }, []);

  const c = ch >= 0 && ch < N ? CHAPTERS[ch] : null;
  const finished = c ? done.includes(c.key) : false;
  function markRight() {
    if (!c) return;
    setRight(true);
    if (!done.includes(c.key)) { setDone([...done, c.key]); count("aid-explained"); }
  }
  async function share() {
    const url = "https://reach.estherfundsfoundation.org/aid-explained";
    try { if (navigator.share) { await navigator.share({ title: "Financial aid, a story you play", text: "Financial aid finally made sense to me. Eight short parts, and you do something in each one.", url }); return; } } catch { return; }
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2400); } catch { /* fine */ }
  }

  return (
    <div className="sc ae aex">
      <SiteTop />
      <main>
        {ch === -1 ? (
          <>
            <section className="sc-hero aex-hero"><div className="sc-wrap">
              <span className="sc-kick"><span className="dot" />Financial aid, the simple version</span>
              <h1 className="cr-h1">Financial aid, a story you <em>play</em>.</h1>
              <p>Meet Maya. In eight short parts you follow her through college, and in every part you <b>do</b> something: slide it, tap it, type your own numbers. No hard math. No big word without a translation.</p>
              <div className="sc-acts">
                {last && last.ch >= 0 && (done.length || last.ch > 0 || last.step > 0)
                  ? <button type="button" className="sc-btn coral" onClick={() => go(last.ch, last.ch < N ? last.step : 0)}>Pick up where I left off</button>
                  : <button type="button" className="sc-btn coral" onClick={() => go(0)}>Start with Maya</button>}{" "}
                {done.length ? <button type="button" className="sc-btn ghost" onClick={() => go(0)}>Start over</button> : null}
              </div>
              <p className="aex-time">About 3 minutes a part. It keeps your place on this phone.</p>
            </div></section>

            <section className="sc-wrap" ref={stage}>
              <h2 className="aex-h2">Or jump to what you need right now</h2>
              <div className="aex-map">
                {CHAPTERS.map((x, i) => (
                  <button key={x.key} type="button" className={`aex-tile${done.includes(x.key) ? " done" : ""}`} onClick={() => go(i)}>
                    <span className="aex-num">{done.includes(x.key) ? "✓" : x.n}</span>
                    <b>{x.title}</b>
                    <small>{LAB_TITLE[x.key]}</small>
                  </button>
                ))}
                <button type="button" className="aex-tile end" onClick={() => go(N)}>
                  <span className="aex-num">★</span><b>The numbers worth knowing</b><small>The cheat sheet, the dates and the whole thing in ten sentences</small>
                </button>
              </div>
              <p className="ae-note"><b>One honest thing first.</b> Your school&rsquo;s financial aid office makes the decisions about your aid. This story helps you understand the rules, find the right door, bring the right papers and say the right words.</p>
              <p className="aex-alt">Rather read it all on one page? <Link href="/aid-explained/read">Open the reading version</Link>.</p>
            </section>
          </>
        ) : null}

        {c ? (
          <section className="sc-wrap aex-stagewrap">
            <div className="aex-stage" ref={stage}>
              <div className="aex-bar">
                <button type="button" className="aex-all" onClick={() => go(-1)}>← All parts</button>
                <span className="aex-part">Part {c.n} of {N}{finished ? " · done ✓" : ""}</span>
              </div>
              <div className="aex-prog" aria-hidden="true"><i style={{ width: `${((ch * 4 + step + 1) / (N * 4)) * 100}%` }} /></div>
              <h2 className="aex-h">{c.title}</h2>
              <ol className="aex-steps">
                {STEPS.map((s, i) => (
                  <li key={s} className={i === step ? "on" : i < step ? "was" : ""}>
                    <button type="button" aria-current={i === step ? "step" : undefined} onClick={() => { toStep(i); if (i === 0) setLine(c.story.length); }}><span>{i + 1}</span>{s}</button>
                  </li>
                ))}
              </ol>

              {step === 0 ? (
                <div className="aex-story">
                  {c.story.slice(0, line).map((s, i) => <p key={s} className="aex-bub"><span className="aex-who" aria-hidden="true">{i === 0 ? "M" : ""}</span>{s}</p>)}
                  {line < c.story.length
                    ? <button type="button" className="aex-more" onClick={() => setLine(line + 1)}>Then what? ↓</button>
                    : <p className="aex-cue">Your turn. {LAB_TITLE[c.key]}.</p>}
                </div>
              ) : null}
              {step === 1 ? <Lab k={c.key} key={c.key} /> : null}
              {step === 2 ? <Plain c={c} key={c.key} /> : null}
              {step === 3 ? (
                <>
                  <Check c={c} key={c.key} onRight={markRight} />
                  {right || finished ? (
                    <div className="aex-do" aria-live="polite">
                      <p className="aex-do-k">Part {c.n} done. Now use it</p>
                      <p className="aex-do-t">{DO[c.key].t}</p>
                      <div className="aex-do-links">
                        {DO[c.key].links.map((l) => l.href.startsWith("/")
                          ? <Link key={l.href} className="sc-btn sm ghost" href={l.href}>{l.label}</Link>
                          : <a key={l.href} className="sc-btn sm ghost" href={l.href} target="_blank" rel="noopener noreferrer">{l.label} ↗</a>)}
                      </div>
                    </div>
                  ) : null}
                </>
              ) : null}

              <div className="aex-nav">
                <button type="button" className="sc-btn ghost" onClick={() => (step > 0 ? toStep(step - 1) : ch > 0 ? go(ch - 1, 3) : go(-1))}>← Back</button>
                {step === 0 && line < c.story.length
                  ? <button type="button" className="sc-btn" onClick={() => setLine(line + 1)}>Then what?</button>
                  : step < 3
                    ? <button type="button" className="sc-btn" onClick={() => toStep(step + 1)}>{step === 0 ? "Try it →" : step === 1 ? "Explain it in plain words →" : "One quick question →"}</button>
                    : <button type="button" className={`sc-btn${right || finished ? " coral" : " ghost"}`} onClick={() => go(ch + 1)}>{ch + 1 < N ? (right || finished ? `Part ${CHAPTERS[ch + 1].n}: ${CHAPTERS[ch + 1].title} →` : "Skip for now →") : (right || finished ? "Finish →" : "Skip to the end →")}</button>}
              </div>
            </div>
          </section>
        ) : null}

        {ch === N ? (
          <section className="sc-wrap aex-stagewrap">
            <div className="aex-stage" ref={stage}>
              <div className="aex-bar">
                <button type="button" className="aex-all" onClick={() => go(-1)}>← All parts</button>
                <span className="aex-part">{done.length} of {N} parts done</span>
              </div>
              <p className="ae-kick">{done.length === N ? "You did it" : "Keep this"}</p>
              <h2 className="aex-h">The whole thing in ten sentences</h2>
              <ol className="ae-ten">{TEN.map((t) => <li key={t}>{t}</li>)}</ol>
              <h2 className="aex-h two" id="cheat">The numbers worth knowing</h2>
              <table className="ae-table"><tbody>{CHEAT.map(([a, b]) => <tr key={a}><td>{a}</td><td>{b}</td></tr>)}</tbody></table>
              <h3 className="aex-h3">Your year, in a few dates</h3>
              <ul className="ae-dates">{DATES.map(([d, t]) => <li key={d}><b>{d}</b><span>{t}</span></li>)}</ul>
              <p className="ae-small">Figures are for the 2026–27 aid year and change every year. Your own aid record lives at <a href="https://studentaid.gov" target="_blank" rel="noopener noreferrer">StudentAid.gov</a>.</p>
              <h2 className="aex-h two" id="next">Your next move</h2>
              <div className="ae-doors">
                <a href="/aid-moves"><b>The aid moves nobody tells you</b><span>Second looks, appeals, the Parent PLUS door, with the exact words to say.</span></a>
                <a href="/balance"><b>Balance Review</b><span>Owe your school? Get your plan and the emails already written.</span></a>
                <a href="/holdup"><b>HOLD UP</b><span>Read your bill and find your real balance before a hold stops you.</span></a>
                <a href="/screening"><b>Balance Screening</b><span>A person at EFF reads your case and builds your plan with you.</span></a>
                <a href="/my-college"><b>My college</b><span>The help on your own campus, from your school&rsquo;s own pages.</span></a>
                <a href="/emergency"><b>REACH Emergency</b><span>Something happened this week? Start here.</span></a>
              </div>
              <div className="aex-nav">
                <button type="button" className="sc-btn ghost" onClick={() => go(N - 1, 3)}>← Back</button>
                <button type="button" className="sc-btn" onClick={share}>{copied ? "Link copied ✓" : "Send this to a friend"}</button>
              </div>
            </div>
          </section>
        ) : null}

        <p className="sc-wrap ae-foot">Built by Esther Funds Foundation from the U.S. Department of Education&rsquo;s training for financial aid staff (2026–27). Need help right now? Call or text <a href="tel:988">988</a>. In an emergency, call <a href="tel:911">911</a>.</p>
      </main>
      <SiteFoot />
    </div>
  );
}
