"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SiteTop, SiteFoot } from "../myreach/ui";
import { count } from "../Count";
import { call, readPass, writePass, startCode, SignedOut, type Pass } from "../myreach/pass";
import { PARTS, FINAL, MOVES, PART_WORD, PROMISES, SOS, type Beat, type Opt } from "./content";
import { day, type Cert } from "./cert";
import { CertImage, CertActions } from "./CertParts";

/* REACH Peer Training (14 Dec 2026, Shayna: "a reach interactive training that trains others like peer to peer
   prevention good for one year and it comes with a certifcate when finished"). Seven short parts, something to do in
   every one, then a final check graded by MyEFF (eff_reach_peer_grade; the answers never reach this page) and a
   certificate good for one year (eff_reach_peer_certs, verified at /peer/certificate/<code>).
   Where she is and what she has practised stay in this browser ("reach-peer"). Only the final check is sent, and it
   needs a My REACH sign-in (an email and a code), so the certificate belongs to someone. */

type Save = { p: number; b: number; far: number; done: Record<string, boolean>; ans: Record<string, string>; name: string };
type Me = { email: string; name: string | null; cert: Cert | null };
type Grade = { passed: boolean; total: number; right?: number; wrong?: string[]; parts?: string[]; cert?: Cert; already?: boolean; renewed?: boolean };
const STORE = "reach-peer";
const FLAT = PARTS.flatMap((part, p) => part.beats.map((_, b) => ({ p, b })));
const at = (p: number, b: number) => FLAT.findIndex((f) => f.p === p && f.b === b);
const KEYS = PARTS.flatMap((p) => p.beats.flatMap((b) => ("k" in b ? [b.k] : [])));
const MINS = PARTS.reduce((n, p) => n + p.mins, 0) + 4;
const EMPTY: Save = { p: 0, b: 0, far: 0, done: {}, ans: {}, name: "" };

export default function Peer() {
  const [view, setView] = useState<"cover" | "part" | "final" | "cert">("cover");
  const [s, setS] = useState<Save>(EMPTY);
  const [ready, setReady] = useState(false);
  const [pass, setPass] = useState<Pass | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [cert, setCert] = useState<Cert | null>(null);
  const [fresh, setFresh] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  const loadMe = useCallback(async (p: Pass | null) => {
    if (!p) { setMe(null); return null; }
    try { const m = await call<Me>("eff_reach_peer_me", { p_token: p.token }); setMe(m); if (m.cert) setCert(m.cert); return m; }
    catch (e) { if (e instanceof SignedOut) setPass(null); return null; }
  }, []);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(STORE) || "null");
      if (v && typeof v === "object") setS({ ...EMPTY, ...v, done: v.done || {}, ans: v.ans || {}, name: typeof v.name === "string" ? v.name : "" });
    } catch { /* private window */ }
    const p = readPass(); setPass(p); loadMe(p); setReady(true);
  }, [loadMe]);
  useEffect(() => { if (ready) try { localStorage.setItem(STORE, JSON.stringify(s)); } catch { /* private window */ } }, [s, ready]);

  const here = at(s.p, s.b);
  const allDone = KEYS.every((k) => s.done[k]);
  const started = s.far > 0 || Object.keys(s.done).length > 0;
  const up = () => top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  const move = useCallback((n: number) => {
    if (n >= FLAT.length) { setView("final"); up(); return; }
    const to = FLAT[Math.max(0, n)];
    setS((v) => ({ ...v, p: to.p, b: to.b, far: Math.max(v.far, Math.max(0, n)) }));
    setView("part"); up();
  }, []);
  const mark = useCallback((k: string) => setS((v) => (v.done[k] ? v : { ...v, done: { ...v.done, [k]: true } })), []);
  const begin = () => { count("peer", "start"); move(started ? Math.min(s.far, FLAT.length - 1) : 0); };

  const beat = PARTS[s.p]?.beats[s.b];
  const locked = view === "part" && beat && "k" in beat && !s.done[beat.k];
  useEffect(() => {
    if (view !== "part") return;
    const onKey = (e: KeyboardEvent) => {
      const t = (e.target as HTMLElement)?.tagName;
      if (t === "INPUT" || t === "TEXTAREA") return;
      if (e.key === "ArrowRight" && !locked) move(here + 1);
      if (e.key === "ArrowLeft" && here > 0) move(here - 1);
    };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, [view, here, locked, move]);

  const pct = view === "cover" ? 0 : view === "part" ? Math.round(((here + 1) / (FLAT.length + 1)) * 100) : 100;

  return (
    <main className="sc ft pe">
      <SiteTop />
      <section className="ft-stage" ref={top}>
        <div className="ft-wrap">
          <div className="ft-top pe-noprint">
            <p className="ft-kick">REACH Peer Training</p>
            <p className="ft-count" aria-live="polite">{view === "cover" ? `About ${MINS} minutes` : view === "part" ? `Part ${s.p + 1} of ${PARTS.length} · ${PARTS[s.p].word}` : view === "final" ? "The final check" : "Your certificate"}</p>
          </div>
          <div className="ft-bar pe-noprint" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="How far you are in the training"><i style={{ width: `${pct}%` }} /></div>

          {view === "cover" ? (
            <div className="ft-card">
              <div className="ft-hello pe-hello"><img src="/xp-nia.webp" alt="" width={720} height={1080} /><p className="ft-bub">Somebody you know is thinking about leaving school. Here&rsquo;s how you help them stay.</p></div>
              <h1 className="ft-h">Be the friend who helps a friend stay.</h1>
              <p className="ft-p">REACH Peer Training teaches five moves for the moment a friend says, &ldquo;I think I&rsquo;m done with school.&rdquo; You practise every one, right here.</p>
              <ol className="pe-moves">{MOVES.map((m, i) => <li key={m}><em>{i + 1}</em>{m}</li>)}</ol>
              <ul className="ft-chips"><li>About {MINS} minutes</li><li>Free</li><li>Certificate good for one year</li></ul>

              {cert && cert.status === "valid" ? (
                <div className="ft-tip pe-have">
                  <b>You&rsquo;re a REACH Peer through {day(cert.expires_at)}.</b>
                  <span>{cert.can_renew ? `Your certificate ends in ${cert.days_left} days. Pass the final check again to add another year.` : `Certificate ${cert.number}.`}</span>
                  <div className="ft-acts"><button type="button" className="ft-btn" onClick={() => { setFresh(false); setView("cert"); up(); }}>See my certificate</button>{cert.can_renew ? <button type="button" className="ft-btn ghost" onClick={() => { setView("final"); up(); }}>Renew now</button> : null}</div>
                </div>
              ) : cert && cert.status === "expired" ? (
                <div className="ft-tip"><b>Your certificate ended on {day(cert.expires_at)}.</b><span>Go back through the training, or go straight to the final check to earn a new one.</span>
                  <div className="ft-acts"><button type="button" className="ft-btn" onClick={() => { setView("final"); up(); }}>Take the final check</button></div></div>
              ) : null}

              <div className="ft-acts"><button type="button" className="ft-btn pe-go" onClick={begin}>{started ? "Keep going" : "Start the training"} →</button></div>
              {started ? (
                <ol className="pe-map">{PARTS.map((part, i) => {
                  const first = at(i, 0); const open = first <= s.far; const done = part.beats.every((b) => !("k" in b) || s.done[b.k]) && at(i, part.beats.length - 1) <= s.far;
                  return <li key={part.key}><button type="button" disabled={!open} onClick={() => move(first)}><em>{done ? "✓" : i + 1}</em><span><b>{part.word}</b><small>{part.line}</small></span></button></li>;
                })}
                  <li><button type="button" disabled={!allDone} onClick={() => { setView("final"); up(); }}><em>★</em><span><b>The final check</b><small>{allDone ? "Twelve situations. Then your certificate." : "Opens when you’ve done every part."}</small></span></button></li>
                </ol>
              ) : null}
              <p className="ft-fine">You&rsquo;ll need an email at the end, so your certificate belongs to you. A REACH Peer is a trained friend, not a counselor or a financial aid officer, and this training says so.</p>
            </div>
          ) : null}

          {view === "part" && beat ? (
            <div className="ft-card" key={`${s.p}-${s.b}`}>
              {s.b === 0 ? <p className="pe-partno"><em>{s.p + 1}</em><span>{PARTS[s.p].word}</span></p> : <p className="pe-crumb">{PARTS[s.p].word} · {s.b + 1} of {PARTS[s.p].beats.length}</p>}
              <BeatView beat={beat} done={"k" in beat ? Boolean(s.done[beat.k]) : true} onDone={() => { if ("k" in beat) mark(beat.k); }} />
            </div>
          ) : null}

          {view === "final" ? (
            <Final s={s} setS={setS} pass={pass} me={me} allDone={allDone}
              onPass={(p) => { setPass(p); loadMe(p); }}
              onReview={(key) => { const i = PARTS.findIndex((p) => p.key === key); if (i >= 0) move(at(i, 0)); }}
              onCert={(c) => { setCert(c); setFresh(true); setView("cert"); count("peer", "finish"); up(); }}
              onOut={() => { setPass(null); setMe(null); }} />
          ) : null}

          {view === "cert" && cert ? <Mine cert={cert} fresh={fresh} pass={pass} onChange={setCert} /> : null}

          {view === "part" ? (
            <>
              <div className="ft-nav pe-noprint">
                <button type="button" className="ft-btn ghost onstage" onClick={() => (here > 0 ? move(here - 1) : setView("cover"))}>← Back</button>
                <button type="button" className="ft-btn next" onClick={() => move(here + 1)} disabled={Boolean(locked)}>{here === FLAT.length - 1 ? "The final check" : s.b === PARTS[s.p].beats.length - 1 ? `Next: ${PARTS[s.p + 1].word}` : "Next"} →</button>
              </div>
              {locked ? <p className="pe-lock" role="status">Finish this one to keep going.</p> : null}
            </>
          ) : null}
          {view !== "cover" ? <p className="ft-skip pe-noprint"><button type="button" onClick={() => { setView("cover"); up(); }}>All parts</button>{allDone && view === "part" ? <> · <button type="button" onClick={() => { setView("final"); up(); }}>Go to the final check</button></> : null}</p> : <p className="ft-skip"><Link href="/">Back to REACH</Link></p>}
          <p className="pe-sos pe-noprint">In crisis right now? {SOS.map((x, i) => <span key={x.t}>{i ? " · " : ""}<a href={x.href}>{x.t}</a></span>)}</p>
        </div>
      </section>
      <SiteFoot />
    </main>
  );
}

/* ---------- one screen of a part ---------- */
function BeatView({ beat, done, onDone }: { beat: Beat; done: boolean; onDone: () => void }) {
  return (
    <>
      <h2 className="ft-h pe-h">{beat.h}</h2>
      {beat.t === "say" ? <Say beat={beat} /> : null}
      {beat.t !== "say" && "p" in beat && beat.p ? <p className="ft-p">{beat.p}</p> : null}
      {beat.t === "sort" ? <Sort beat={beat} onDone={onDone} /> : null}
      {beat.t === "spot" ? <Spot beat={beat} onDone={onDone} /> : null}
      {beat.t === "build" ? <Build beat={beat} onDone={onDone} /> : null}
      {beat.t === "chat" ? <Chat beat={beat} onDone={onDone} /> : null}
      {beat.t === "match" ? <Match beat={beat} onDone={onDone} /> : null}
      {beat.t === "write" ? <Write beat={beat} onDone={onDone} /> : null}
      {beat.t === "myth" ? <Myth beat={beat} onDone={onDone} /> : null}
      {beat.t !== "say" && done ? <p className="ft-done pe-tick">Done. Tap Next when you&rsquo;re ready.</p> : null}
    </>
  );
}

function Say({ beat }: { beat: Extract<Beat, { t: "say" }> }) {
  return (
    <>
      {beat.warn ? <p className="ft-warn pe-warn">{beat.warn}</p> : null}
      {beat.stat ? <div className="pe-stat"><b>{beat.stat.v}</b><span>{beat.stat.cap}</span><small>Source: {beat.stat.src}</small></div> : null}
      {(beat.p || []).map((t) => <p className="ft-p" key={t}>{t}</p>)}
      {beat.lines ? <ul className="pe-lines">{beat.lines.map((l) => <li key={l}>{l}</li>)}</ul> : null}
      {beat.list ? <ul className="ft-rows light">{beat.list.map((r) => <li key={r.b}><b>{r.b}</b><span>{r.s}</span></li>)}</ul> : null}
      {beat.src ? <p className="pe-src">Source: {beat.src}</p> : null}
      {beat.fine ? <p className="ft-fine">{beat.fine}</p> : null}
      {beat.nia ? <div className="pe-nia"><img src="/xp-nia.webp" alt="" width={720} height={1080} /><p>{beat.nia}</p></div> : null}
    </>
  );
}

function Sort({ beat, onDone }: { beat: Extract<Beat, { t: "sort" }>; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [right, setRight] = useState(0);
  const n = beat.cards.length;
  if (i >= n) return (
    <div className="ft-reveal"><h3>{right} of {n} on the first tap.</h3><p>{right === n ? "You’ve got the line between helping and overstepping." : "The ones you missed are the ones worth remembering."}</p>
      <div className="ft-acts"><button type="button" className="ft-btn ghost" onClick={() => { setI(0); setPick(null); setRight(0); }}>Do it again</button></div></div>
  );
  const card = beat.cards[i];
  return (
    <div className="pe-sort">
      <p className="pe-step">{i + 1} of {n}</p>
      <p className="pe-cardx">{card.x}</p>
      {pick === null ? (
        <div className={`pe-buckets n${beat.buckets.length}`}>{beat.buckets.map((b, k) => <button type="button" key={b} onClick={() => { setPick(k); if (k === card.is) setRight((r) => r + 1); }}>{b}</button>)}</div>
      ) : (
        <div className={`pe-fb ${pick === card.is ? "ok" : "no"}`} role="status">
          <b>{pick === card.is ? "Yes." : `Not quite. It’s “${beat.buckets[card.is]}.”`}</b><span>{card.why}</span>
          <button type="button" className="ft-btn" onClick={() => { setPick(null); if (i + 1 >= n) onDone(); setI(i + 1); }}>{i + 1 < n ? "Next one" : "See how I did"}</button>
        </div>
      )}
    </div>
  );
}

function Spot({ beat, onDone }: { beat: Extract<Beat, { t: "spot" }>; onDone: () => void }) {
  const [on, setOn] = useState<Record<number, boolean>>({});
  const [checked, setChecked] = useState(false);
  const word = { yes: "Check in", no: "Probably fine", maybe: "Could go either way" } as const;
  return (
    <div className="pe-spot">
      <ul>{beat.items.map((it, i) => (
        <li key={it.x} className={checked ? `v-${it.v}` : on[i] ? "on" : ""}>
          <button type="button" aria-pressed={Boolean(on[i])} disabled={checked} onClick={() => setOn((o) => ({ ...o, [i]: !o[i] }))}><i aria-hidden="true">{on[i] ? "✓" : ""}</i><span>{it.x}</span></button>
          {checked ? <p><b>{word[it.v]}.</b> {it.why}</p> : null}
        </li>))}</ul>
      {checked ? <div className="ft-reveal"><p>{beat.after}</p></div> : <div className="ft-acts"><button type="button" className="ft-btn" onClick={() => { setChecked(true); onDone(); }}>Check</button></div>}
    </div>
  );
}

function Build({ beat, onDone }: { beat: Extract<Beat, { t: "build" }>; onDone: () => void }) {
  const [sel, setSel] = useState<(string | null)[]>(beat.cols.map(() => null));
  const full = sel.every(Boolean);
  const choose = (c: number, o: string) => { const next = sel.map((v, i) => (i === c ? o : v)); setSel(next); if (next.every(Boolean)) onDone(); };
  return (
    <div className="pe-build">
      {beat.cols.map((col, c) => (
        <div key={col.label}><p className="pe-step">{col.label}</p><div className="pe-opts">{col.opts.map((o) => <button type="button" key={o} className={sel[c] === o ? "on" : ""} onClick={() => choose(c, o)}>{o}</button>)}</div></div>
      ))}
      <div className="pe-thread solo" aria-live="polite"><p className="me">{full ? `Hey. ${sel.join(" ")}` : "Hey. …"}</p></div>
      {full ? <p className="ft-fine">{beat.after}</p> : null}
    </div>
  );
}

function Chat({ beat, onDone }: { beat: Extract<Beat, { t: "chat" }>; onDone: () => void }) {
  const [turn, setTurn] = useState(0);
  const [log, setLog] = useState<{ who: "them" | "me"; x: string }[]>(() => beat.turns[0].them.map((x) => ({ who: "them" as const, x })));
  const [miss, setMiss] = useState<Opt | null>(null);
  const [why, setWhy] = useState("");
  const [tried, setTried] = useState<Record<string, boolean>>({});
  const end = useRef<HTMLDivElement>(null);
  const over = turn >= beat.turns.length;
  function pick(o: Opt) {
    if (!o.ok) { setMiss(o); setTried((t) => ({ ...t, [o.x]: true })); return; }
    const next = turn + 1;
    setLog((l) => [...l, { who: "me", x: o.x }, ...(o.r || []).map((x) => ({ who: "them" as const, x })), ...(beat.turns[next]?.them || []).map((x) => ({ who: "them" as const, x }))]);
    setWhy(o.why); setMiss(null); setTried({}); setTurn(next);
    if (next >= beat.turns.length) onDone();
    setTimeout(() => end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60);
  }
  const reset = () => { setTurn(0); setLog(beat.turns[0].them.map((x) => ({ who: "them" as const, x }))); setMiss(null); setWhy(""); setTried({}); };
  return (
    <div className="pe-chat">
      <p className="pe-from">{beat.from}</p>
      <div className="pe-thread">{log.map((m, i) => <p key={i} className={m.who}>{m.x}</p>)}</div>
      {why ? <p className="pe-coach ok" role="status"><b>Why that works.</b> {why}</p> : null}
      {!over ? (
        <>
          <p className="pe-step">{turn === 0 ? "Your reply" : "And now?"}</p>
          <div className="pe-opts stack">{beat.turns[turn].opts.map((o) => <button type="button" key={o.x} disabled={Boolean(tried[o.x])} className={tried[o.x] ? "tried" : ""} onClick={() => pick(o)}>{o.x}</button>)}</div>
          {miss ? <p className="pe-coach no" role="status">{miss.r?.length ? <><b>{beat.from}:</b> “{miss.r.join(" ")}” </> : null}{miss.why} <b>Try another.</b></p> : null}
        </>
      ) : (
        <div className="ft-reveal"><p>{beat.end}</p><div className="ft-acts"><button type="button" className="ft-btn ghost" onClick={reset}>Play it again</button></div></div>
      )}
      <div ref={end} />
    </div>
  );
}

function Match({ beat, onDone }: { beat: Extract<Beat, { t: "match" }>; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [got, setGot] = useState(false);
  const [bad, setBad] = useState<Record<string, boolean>>({});
  const n = beat.items.length;
  if (i >= n) return <div className="ft-reveal"><h3>Six doors. You know where they are.</h3><p>When you don&rsquo;t, open REACH&rsquo;s menu together. Every tool is in it.</p><div className="ft-acts"><button type="button" className="ft-btn ghost" onClick={() => { setI(0); setGot(false); setBad({}); }}>Do it again</button></div></div>;
  const it = beat.items[i];
  return (
    <div className="pe-match">
      <p className="pe-step">{i + 1} of {n}</p>
      <div className="pe-thread solo"><p className="them">{it.x.replace(/^“|”$/g, "")}</p></div>
      <div className="pe-opts stack">{it.opts.map((o) => <button type="button" key={o.x} disabled={got || Boolean(bad[o.x])} className={got && o.ok ? "on" : bad[o.x] ? "tried" : ""} onClick={() => (o.ok ? setGot(true) : setBad((b) => ({ ...b, [o.x]: true })))}>{o.x}</button>)}</div>
      {!got && Object.keys(bad).length ? <p className="pe-coach no" role="status">Not the first door for this one. <b>Try another.</b></p> : null}
      {got ? (
        <div className="pe-fb ok" role="status"><b>That&rsquo;s the door.</b><span>{it.why}</span>
          <div className="ft-acts">{it.href ? <a className="ft-btn ghost" href={it.href} target="_blank" rel="noopener noreferrer">Open {it.tool} ↗</a> : null}
            <button type="button" className="ft-btn" onClick={() => { setGot(false); setBad({}); if (i + 1 >= n) onDone(); setI(i + 1); }}>{i + 1 < n ? "Next friend" : "Done"}</button></div>
        </div>
      ) : null}
    </div>
  );
}

function ics(text: string, days: number) {
  const d = new Date(); d.setDate(d.getDate() + days); d.setHours(10, 0, 0, 0);
  const e = new Date(d.getTime() + 15 * 60000);
  const f = (v: Date) => `${v.getFullYear()}${String(v.getMonth() + 1).padStart(2, "0")}${String(v.getDate()).padStart(2, "0")}T${String(v.getHours()).padStart(2, "0")}${String(v.getMinutes()).padStart(2, "0")}00`;
  const esc = (t: string) => t.replace(/[\\;,]/g, (m) => `\\${m}`).replace(/\r?\n/g, "\\n");
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//REACH//Peer//EN", "BEGIN:VEVENT", `UID:${Date.now()}@reach.estherfundsfoundation.org`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(d)}`, `DTEND:${f(e)}`,
    "SUMMARY:Check in with a friend", `DESCRIPTION:${esc(text)}`, "BEGIN:VALARM", "TRIGGER:PT0M", "ACTION:DISPLAY", "DESCRIPTION:Check in with a friend", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type: "text/calendar" })); a.download = "check-in-with-a-friend.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function Write({ beat, onDone }: { beat: Extract<Beat, { t: "write" }>; onDone: () => void }) {
  const [text, setText] = useState("");
  const [days, setDays] = useState(2);
  const [saved, setSaved] = useState(false);
  const set = (v: string) => { setText(v); if (v.trim().length >= 8) onDone(); };
  return (
    <div className="pe-write">
      <div className="pe-opts stack">{beat.starters.map((t) => <button type="button" key={t} className={text === t ? "on" : ""} onClick={() => set(t)}>{t}</button>)}</div>
      <label className="pe-area">Your text<textarea value={text} onChange={(e) => set(e.target.value)} rows={3} maxLength={300} placeholder="Write it the way you’d really send it" /></label>
      <p className="pe-step">When will you send it?</p>
      <div className="pe-days">{[[1, "Tomorrow"], [2, "In 2 days"], [3, "In 3 days"]].map(([n, t]) => <button type="button" key={n} className={days === n ? "on" : ""} onClick={() => setDays(n as number)}>{t}</button>)}</div>
      <div className="ft-acts"><button type="button" className="ft-btn ghost" disabled={text.trim().length < 8} onClick={() => { ics(text.trim(), days); setSaved(true); }}>Put it on my calendar</button></div>
      {saved ? <p className="ft-fine" role="status">A calendar file was saved. Open it to add the reminder. No name is in it, only your text.</p> : null}
    </div>
  );
}

function Myth({ beat, onDone }: { beat: Extract<Beat, { t: "myth" }>; onDone: () => void }) {
  const [a, setA] = useState<boolean | null>(null);
  return (
    <div className="pe-myth">
      <p className="pe-cardx">{beat.myth}</p>
      {a === null ? <div className="pe-buckets n2"><button type="button" onClick={() => { setA(true); onDone(); }}>True</button><button type="button" onClick={() => { setA(false); onDone(); }}>False</button></div>
        : <div className={`pe-fb ${a ? "no" : "ok"}`} role="status"><b>{a ? "Lots of people think so." : "Right."}</b><span>{beat.truth}</span><small>Source: {beat.src}</small><span className="pe-big">{beat.after}</span></div>}
    </div>
  );
}

/* ---------- sign in, the twelve situations, and what came back ---------- */
function SignIn({ onIn }: { onIn: (p: Pass) => void }) {
  const [email, setEmail] = useState("");
  const [hp, setHp] = useState("");
  const [session, setSession] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function send(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setBusy(true);
    try { const r = await startCode(email.trim(), hp); setSession(r.session); } catch (x) { setErr(x instanceof Error ? x.message : "The code didn’t send. Try again."); }
    setBusy(false);
  }
  async function verify(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setBusy(true);
    try { const r = await call<Pass>("eff_reach_code_verify", { p_session: session, p_code: code.trim() }); const p = { token: r.token, email: r.email }; writePass(p); onIn(p); }
    catch (x) { setErr(x instanceof Error ? x.message : "That code didn’t work."); }
    setBusy(false);
  }
  return !session ? (
    <form onSubmit={send} className="pe-sign">
      <label className="ft-field">Your email<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@school.edu" /></label>
      <label className="pe-hp" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} /></label>
      {err ? <p className="pe-err" role="alert">{err}</p> : null}
      <div className="ft-acts"><button className="ft-btn" disabled={busy}>{busy ? "Sending…" : "Email me a code"}</button></div>
      <p className="ft-fine">No password. This makes a free My REACH account, which is where your certificate lives. It is not an EFF membership.</p>
    </form>
  ) : (
    <form onSubmit={verify} className="pe-sign">
      <p className="ft-p">We sent a 6-digit code to <b>{email}</b>. It works for 15 minutes. Check spam if you don&rsquo;t see it.</p>
      <label className="ft-field">Code<input className="pe-code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required value={code} onChange={(e) => setCode(e.target.value)} /></label>
      {err ? <p className="pe-err" role="alert">{err}</p> : null}
      <div className="ft-acts"><button className="ft-btn" disabled={busy}>{busy ? "Checking…" : "Sign in"}</button><button type="button" className="ft-btn ghost" onClick={() => { setSession(null); setCode(""); }}>Use a different email</button></div>
    </form>
  );
}

function Final({ s, setS, pass, me, allDone, onPass, onReview, onCert, onOut }: {
  s: Save; setS: React.Dispatch<React.SetStateAction<Save>>; pass: Pass | null; me: Me | null; allDone: boolean;
  onPass: (p: Pass) => void; onReview: (part: string) => void; onCert: (c: Cert) => void; onOut: () => void;
}) {
  const [step, setStep] = useState<"intro" | "q" | "result">("intro");
  const [order, setOrder] = useState<string[]>(FINAL.map((q) => q.k));
  const [qi, setQi] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [res, setRes] = useState<Grade | null>(null);
  const name = s.name || me?.name || "";
  const nameOk = name.trim().length >= 2;
  const q = useMemo(() => FINAL.find((x) => x.k === order[qi]), [order, qi]);
  const answered = FINAL.every((x) => s.ans[x.k]);
  const renewing = Boolean(me?.cert);

  async function check() {
    if (!pass) return;
    setBusy(true); setErr(""); count("peer", "act");
    try {
      const r = await call<Grade>("eff_reach_peer_grade", { p_token: pass.token, p_answers: s.ans, p_name: name.trim() });
      if (r.passed && r.cert) { onCert(r.cert); return; }
      setRes(r); setStep("result");
    } catch (x) { if (x instanceof SignedOut) onOut(); setErr(x instanceof Error ? x.message : "That didn’t go through. Try again."); }
    setBusy(false);
  }

  if (!allDone && !renewing) return (
    <div className="ft-card"><h2 className="ft-h">Almost there.</h2><p className="ft-p">The final check opens when you&rsquo;ve done the practice in every part. Tap All parts below to see which ones are left.</p></div>
  );

  if (step === "intro") return (
    <div className="ft-card">
      <p className="pe-partno"><em>★</em><span>The final check</span></p>
      <h2 className="ft-h">Twelve situations. Get every one right.</h2>
      <p className="ft-p">Miss a few? REACH shows you which ones and where to look again, and you try as many times as you need. It never shows the answers.</p>
      <ul className="ft-rows light pe-promise">{PROMISES.map((p) => <li key={p}><span>{p}</span></li>)}</ul>
      <p className="ft-fine">Those four lines are what a REACH Peer stands for. They&rsquo;re on your certificate&rsquo;s page too.</p>
      {!pass ? (<><h3 className="pe-sub">First, where should your certificate live?</h3><SignIn onIn={onPass} /></>) : (
        <>
          <label className="ft-field pe-name">Your name, the way it should print on your certificate
            <input value={name} maxLength={60} autoComplete="name" onChange={(e) => setS((v) => ({ ...v, name: e.target.value }))} placeholder="First and last name" /></label>
          <p className="ft-fine">Signed in as {pass.email}. Check the spelling. You can fix it twice afterwards.</p>
          <div className="ft-acts"><button type="button" className="ft-btn pe-go" disabled={!nameOk} onClick={() => { setOrder(FINAL.map((x) => x.k)); setQi(0); setStep("q"); }}>{answered ? "Review my answers" : "Start the final check"} →</button></div>
        </>
      )}
    </div>
  );

  if (step === "q" && q) return (
    <div className="ft-card" key={q.k}>
      <p className="pe-crumb">Situation {qi + 1} of {order.length}</p>
      <h2 className="pe-q">{q.q}</h2>
      <div className="pe-opts stack final" role="radiogroup" aria-label="Your answer">{(["a", "b", "c", "d"] as const).map((l) => (
        <button type="button" key={l} role="radio" aria-checked={s.ans[q.k] === l} className={s.ans[q.k] === l ? "on" : ""} onClick={() => setS((v) => ({ ...v, ans: { ...v.ans, [q.k]: l } }))}><em>{l.toUpperCase()}</em><span>{q[l]}</span></button>))}</div>
      {err ? <p className="pe-err" role="alert">{err}</p> : null}
      <div className="ft-acts pe-qnav">
        <button type="button" className="ft-btn ghost" onClick={() => (qi > 0 ? setQi(qi - 1) : setStep("intro"))}>← Back</button>
        {qi < order.length - 1 ? <button type="button" className="ft-btn" disabled={!s.ans[q.k]} onClick={() => setQi(qi + 1)}>Next →</button>
          : <button type="button" className="ft-btn pe-go" disabled={!answered || busy} onClick={check}>{busy ? "Checking…" : "Check my answers"}</button>}
      </div>
      {qi === order.length - 1 && !answered ? <p className="ft-fine">Answer every situation first.</p> : null}
    </div>
  );

  const wrong = res?.wrong || [];
  return (
    <div className="ft-card">
      <h2 className="ft-h">{res?.right} of {res?.total}. Close.</h2>
      <p className="ft-p">Look again at {wrong.length === 1 ? "this one" : `these ${wrong.length}`}. The part to reread is beside each.</p>
      <ul className="pe-wrong">{FINAL.filter((x) => wrong.includes(x.k)).map((x) => (
        <li key={x.k}><span>{x.q}</span><button type="button" onClick={() => onReview(x.part)}>Reread “{PART_WORD[x.part]}”</button></li>))}</ul>
      <div className="ft-acts"><button type="button" className="ft-btn pe-go" onClick={() => { setOrder(wrong); setQi(0); setRes(null); setStep("q"); }}>Fix {wrong.length === 1 ? "it" : `these ${wrong.length}`} →</button></div>
      <p className="ft-fine">Your other answers are kept. Nobody passes this by guessing, and nobody needs to.</p>
    </div>
  );
}

/* ---------- her certificate ---------- */
function Mine({ cert, fresh, pass, onChange }: { cert: Cert; fresh: boolean; pass: Pass | null; onChange: (c: Cert) => void }) {
  const [src, setSrc] = useState("");
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState(cert.name);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function rename(e: React.FormEvent) {
    e.preventDefault(); if (!pass) return;
    setBusy(true); setErr("");
    try { const c = await call<Cert>("eff_reach_peer_rename", { p_token: pass.token, p_name: name }); onChange({ ...cert, ...c }); setEdit(false); }
    catch (x) { setErr(x instanceof Error ? x.message : "That didn’t save."); }
    setBusy(false);
  }
  return (
    <div className="ft-card pe-mine">
      {fresh ? <div className="pe-burst" aria-hidden="true">{Array.from({ length: 14 }).map((_, i) => <i key={i} style={{ ["--i" as string]: i }} />)}</div> : null}
      <h2 className="ft-h pe-noprint">{fresh ? "You’re a REACH Peer." : "Your REACH Peer certificate."}</h2>
      <p className="ft-p pe-noprint">{fresh ? "Every answer right. This is yours for one year." : `Valid through ${day(cert.expires_at)}.`}</p>
      <CertImage cert={cert} onReady={setSrc} />
      <CertActions cert={cert} src={src} />
      <ul className="ft-rows light pe-noprint">
        <li><b>Good through {day(cert.expires_at)}</b><span>To keep it, pass the final check again in the last 60 days. REACH adds a year to what you have left.</span></li>
        <li><b>Anyone can check it</b><span>The QR code and the link open a page that shows it&rsquo;s real and current.</span></li>
        <li><b>What it says about you</b><span>You&rsquo;re a trained friend. Not a counselor, not a financial aid officer.</span></li>
      </ul>
      {pass && (cert.renames_left ?? 0) > 0 ? (edit ? (
        <form onSubmit={rename} className="pe-sign pe-noprint">
          <label className="ft-field">Name on the certificate<input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} /></label>
          {err ? <p className="pe-err" role="alert">{err}</p> : null}
          <div className="ft-acts"><button className="ft-btn" disabled={busy}>{busy ? "Saving…" : "Save the name"}</button><button type="button" className="ft-btn ghost" onClick={() => setEdit(false)}>Cancel</button></div>
        </form>
      ) : <p className="ft-fine pe-noprint">Name spelled wrong? <button type="button" className="pe-link" onClick={() => setEdit(true)}>Fix it</button> ({cert.renames_left} {cert.renames_left === 1 ? "change" : "changes"} left).</p>) : null}
      <div className="ft-tip peer pe-noprint"><b>Now pass it on.</b><span>The more of your friends who know the five moves, the fewer leave quietly. Send them the training.</span>
        <button type="button" className="ft-btn" onClick={async () => { const u = "https://reach.estherfundsfoundation.org/peer"; try { if (navigator.share) await navigator.share({ title: "REACH Peer Training", text: "Learn how to help a friend stay in school. About half an hour, with a certificate.", url: u }); else await navigator.clipboard.writeText(u); } catch { /* closed */ } }}>Send the training to a friend</button></div>
    </div>
  );
}
