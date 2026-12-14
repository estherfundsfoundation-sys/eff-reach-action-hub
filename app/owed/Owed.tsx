"use client";

import { count } from "../Count";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { SiteFoot, SiteTop } from "../myreach/ui";
import { GLOSSARY, QUESTIONS, buildMoves, letter, totalUpTo, usd, type Ans, type LetterKey, type Me, type Move, type Q } from "./rules";

/* What You May Be Owed (reach.estherfundsfoundation.org/owed), 3 Dec 2026, Shayna: "the most automated tools
   would be the best ... knowing exactly what to say, what terminology to use". A student with a balance or a
   hold answers plain questions and gets, in order, the aid she may be missing, in dollars, with the words to
   say, a letter she sends herself and the two-office script. Rules only (rules.ts), no AI, nothing sent:
   answers stay on this phone (localStorage "reach-owed", with Erase). */

type Saved = { a: Ans; i: number; done: boolean; me: Me };
const KEY = "reach-owed";
const EMPTY: Saved = { a: {}, i: 0, done: false, me: { name: "", school: "", sid: "" } };

function load(): Saved { try { const s = localStorage.getItem(KEY); return s ? { ...EMPTY, ...(JSON.parse(s) as Saved) } : EMPTY; } catch { return EMPTY; } }

function Copy({ text, label = "Copy" }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" className="sc-btn ghost sm" onClick={async () => {
      try { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 2200); } catch { /* fine */ }
    }}>{ok ? "Copied ✓" : label}</button>
  );
}

function Letter({ k, me, a, onMe }: { k: LetterKey; me: Me; a: Ans; onMe: (m: Me) => void }) {
  const [open, setOpen] = useState(false);
  const l = letter(k, me, a);
  const mail = `mailto:?subject=${encodeURIComponent(l.subject)}&body=${encodeURIComponent(l.body)}`;
  if (!open) return <button type="button" className="sc-btn sm" onClick={() => setOpen(true)}>Write the email for me</button>;
  return (
    <div className="ow-letter">
      <div className="ow-me">
        <label>Your name<input className="hu-in" value={me.name} onChange={(e) => onMe({ ...me, name: e.target.value })} autoComplete="name" /></label>
        <label>Your school<input className="hu-in" value={me.school} onChange={(e) => onMe({ ...me, school: e.target.value })} /></label>
        <label>Student ID<input className="hu-in" value={me.sid} onChange={(e) => onMe({ ...me, sid: e.target.value })} inputMode="text" /></label>
      </div>
      <p className="ow-to">To: {l.to} · Subject: {l.subject}</p>
      <pre className="ow-body">{l.body}</pre>
      <p className="ow-fine">Fill in anything in [brackets] before you send it. Send it from your school email.</p>
      <div className="sc-acts">
        <Copy text={`Subject: ${l.subject}\n\n${l.body}`} label="Copy the email" />
        <a className="sc-btn sm" href={mail}>Open in my email</a>
        <button type="button" className="hu-link" onClick={() => setOpen(false)}>Hide</button>
      </div>
    </div>
  );
}

function MoveCard({ m, me, a, onMe }: { m: Move; me: Me; a: Ans; onMe: (m: Me) => void }) {
  return (
    <li className="hu-step ow-move">
      <p className="ow-office">{m.office === "You" ? "You do this" : `Ask: ${m.office}`}</p>
      <h3>{m.title}</h3>
      {m.upTo ? <p className="ow-upto">Up to <b>{usd(m.upTo)}</b></p> : null}
      <p>{m.why}</p>
      <ol className="ow-steps">{m.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      {m.say ? <><p className="ow-lab">Say this, word for word</p><blockquote>{m.say}</blockquote></> : null}
      {m.words?.length ? <p className="ow-words"><span>Words to use:</span> {m.words.map((w) => <i key={w}>{w}</i>)}</p> : null}
      {m.honest ? <p className="hu-warn ow-honest">{m.honest}</p> : null}
      <div className="sc-acts">
        {m.say ? <Copy text={m.say} label="Copy what to say" /> : null}
        {m.link ? (m.link.href.startsWith("/") ? <Link className="sc-btn ghost sm" href={m.link.href}>{m.link.label}</Link> : <a className="sc-btn ghost sm" href={m.link.href} target="_blank" rel="noopener noreferrer">{m.link.label}</a>) : null}
      </div>
      {m.letter ? <Letter k={m.letter} me={me} a={a} onMe={onMe} /> : null}
    </li>
  );
}

export default function Owed() {
  const [s, setS] = useState<Saved>(EMPTY);
  const [ready, setReady] = useState(false);
  const [started, setStarted] = useState(false);
  useEffect(() => { const v = load(); setS(v); setStarted(v.done || v.i > 0 || Object.keys(v.a).length > 0); setReady(true); }, []);
  useEffect(() => { if (ready) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* fine */ } } }, [s, ready]);

  const qs = useMemo(() => QUESTIONS.filter((q) => !q.show || q.show(s.a)), [s.a]);
  const i = Math.min(s.i, qs.length - 1);
  const q: Q = qs[i];
  const val = s.a[q.key];
  const answered = q.optional || (q.multi ? Array.isArray(val) && val.length > 0 : q.kind === "money" ? String(val || "").trim() !== "" : !!val);
  const moves = useMemo(() => (s.done ? buildMoves(s.a) : []), [s.done, s.a]);
  useEffect(() => { if (ready && s.done) count("owed"); }, [ready, s.done]);
  const total = totalUpTo(moves);

  const set = (k: keyof Ans, v: unknown) => setS((p) => ({ ...p, a: { ...p.a, [k]: v } }));
  const next = () => { if (i >= qs.length - 1) { setS((p) => ({ ...p, done: true })); setTimeout(() => document.getElementById("ow-result")?.scrollIntoView({ behavior: "smooth" }), 60); } else setS((p) => ({ ...p, i: i + 1 })); };
  const pick = (v: string) => {
    if (q.multi) {
      const cur = Array.isArray(val) ? (val as string[]) : [];
      const nv = v === "none" ? ["none"] : cur.includes(v) ? cur.filter((x) => x !== v) : [...cur.filter((x) => x !== "none"), v];
      set(q.key, nv);
    } else { set(q.key, v); setTimeout(next, 160); }
  };
  const erase = () => { try { localStorage.removeItem(KEY); } catch { /* fine */ } setS(EMPTY); setStarted(false); window.scrollTo({ top: 0 }); };

  const script = moves.length ? [
    "FINANCIAL AID OFFICE", ...moves.filter((m) => m.office === "Financial aid" || m.office === "Both offices").map((m, n) => `${n + 1}. ${m.say}`),
    "", "STUDENT ACCOUNTS (BURSAR)", ...moves.filter((m) => m.office === "Student accounts (bursar)" || m.office === "Both offices").map((m, n) => `${n + 1}. ${m.say}`),
    "", "Before you leave: ask for the person's name, and ask them to confirm everything by email.",
  ].join("\n") : "";

  return (
    <div className="sc hu ow">
      <SiteTop />
      <main>
        <section className="hu-open" aria-labelledby="ow-title">
          <div className="sc-wrap">
            <p className="hu-kick">Before you pay it</p>
            <h1 id="ow-title" className="ow-title">What you may be <span>owed.</span></h1>
            <p className="hu-lede">Owe your college money, or have a hold? Answer a few questions. You&rsquo;ll see the aid you may be missing and the exact words to ask for it.</p>
            {!started ? <div className="sc-acts"><button type="button" className="hu-cta" onClick={() => { setStarted(true); setTimeout(() => document.getElementById("ow-quiz")?.scrollIntoView({ behavior: "smooth" }), 60); }}>Check what I may be owed</button></div> : null}
            <p className="hu-promise">Free. No sign-in. About five minutes. Your answers stay on this phone.</p>
          </div>
        </section>

        {started && !s.done ? (
          <section id="ow-quiz" className="sc-wrap hu-anchor">
            <div className="hu-card ow-q">
              <p className="ow-count">Question {i + 1} of {qs.length}</p>
              <div className="ow-bar"><i style={{ width: `${((i + 1) / qs.length) * 100}%` }} /></div>
              <h2>{q.q}</h2>
              {q.help ? <p className="hu-sub">{q.help}</p> : null}
              {q.kind === "money" ? (
                <div className="hu-row2 ow-money"><span className="hu-dollar">$</span><input className="hu-in hu-amt" inputMode="decimal" value={String(val || "")} onChange={(e) => set(q.key, e.target.value)} placeholder={q.optional ? "Leave blank if unsure" : "0"} aria-label={q.q} /></div>
              ) : (
                <div className="ow-opts" role={q.multi ? "group" : "radiogroup"} aria-label={q.q}>
                  {q.options!.map(([v, label]) => {
                    const on = q.multi ? Array.isArray(val) && (val as string[]).includes(v) : val === v;
                    return <button key={v} type="button" className={`ow-opt${on ? " on" : ""}`} aria-pressed={on} onClick={() => pick(v)}>{label}</button>;
                  })}
                </div>
              )}
              <div className="sc-acts ow-nav">
                {i > 0 ? <button type="button" className="hu-link" onClick={() => setS((p) => ({ ...p, i: i - 1 }))}>← Back</button> : null}
                {(q.multi || q.kind === "money" || val) ? <button type="button" className="sc-btn" disabled={!answered} onClick={next}>{i >= qs.length - 1 ? "Show me what I may be owed" : "Next"}</button> : null}
              </div>
            </div>
          </section>
        ) : null}

        {s.done ? (
          <section id="ow-result" className="sc-wrap hu-result hu-anchor">
            <div className="hu-nums">
              <div className="hu-num big"><span>{total ? "You may be able to unlock" : "Moves to make"}</span><b>{total ? `up to ${usd(total)}` : moves.length}</b><small className="ow-small">{total ? "in your own name this year, plus anything below" : "in the order to try them"}</small></div>
              <div className="hu-num"><span>Start with</span><b className="ow-first">{moves[0]?.title}</b></div>
            </div>
            <p className="ow-note">REACH teaches you what to ask for. Your school&rsquo;s financial aid office makes the decision. Amounts are the most the rules allow, and your school sets the real number.</p>

            <div className="hu-plan">
              <h2 className="hu-h">Your moves, in order</h2>
              <ol>{moves.map((m) => <MoveCard key={m.key} m={m} me={s.me} a={s.a} onMe={(me) => setS((p) => ({ ...p, me }))} />)}</ol>
            </div>

            <div className="hu-card ow-script">
              <h2>Your two-office script</h2>
              <p className="hu-sub">Go to financial aid first, then student accounts. Read these out loud or send them by email. Get every answer in writing.</p>
              <pre className="ow-body">{script}</pre>
              <div className="sc-acts"><Copy text={script} label="Copy my script" /><button type="button" className="sc-btn ghost sm" onClick={() => window.print()}>Print or save</button></div>
            </div>

            <div className="hu-card">
              <h2>Words that get results</h2>
              <p className="hu-sub">Offices listen differently when you use their words.</p>
              <dl className="ow-gloss">{GLOSSARY.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
            </div>

            <div className="hu-card ow-next">
              <h2>Still short after all of this?</h2>
              <p className="hu-sub">Open a Balance Screening. You upload your student account, and a person at EFF reads it and sends you a plan.</p>
              <div className="sc-acts">
                <Link className="sc-btn" href="/screening">Open a Balance Screening</Link>
                <Link className="sc-btn ghost" href="/holdup">Find my real number with HOLD UP</Link>
                <Link className="sc-btn ghost" href="/my-college">What my college offers</Link>
              </div>
              <p className="ow-fine">In crisis? Call or text <a href="tel:988">988</a>. In danger, call <a href="tel:911">911</a>.</p>
            </div>

            <div className="sc-acts hu-end">
              <button type="button" className="hu-link" onClick={() => setS((p) => ({ ...p, done: false, i: 0 }))}>Change my answers</button>
              <button type="button" className="hu-link" onClick={erase}>Erase everything from this phone</button>
            </div>
            <p className="ow-fine">General information for the 2026&ndash;27 school year from Federal Student Aid&rsquo;s public rules (studentaid.gov). It is not legal or financial advice, and loans must be repaid.</p>
          </section>
        ) : null}

        {!started ? (
          <section className="sc-wrap hu-how">
            <ol>
              <li><b>Answer plain questions.</b> Your year, your aid, what changed. No account, no documents.</li>
              <li><b>See what you may be missing.</b> In dollars where we can, in the order to try it.</li>
              <li><b>Know exactly what to say.</b> A script, the right words, and emails written for you to send.</li>
            </ol>
          </section>
        ) : null}
      </main>
      <SiteFoot />
    </div>
  );
}
