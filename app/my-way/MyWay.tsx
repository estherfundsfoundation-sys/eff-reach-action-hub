"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SiteTop, SiteFoot } from "../myreach/ui";
import { count } from "../Count";
import { readPass, type Pass } from "../myreach/pass";
import { useComfort, ComfortBar } from "../remind/parts";
import { ymd, hm, fromParts, dayDiff, sayDay, sayTime, defaultNudges, timesFor } from "../remind/lib";
import { buildIcs, downloadIcs } from "../remind/ics";
import { saveMany, newGroup, type NewReminder } from "../remind/save";
import { TOOLS, PLANS, BEST, SHOW_CARDS, SIGNS, HELPS, PLEASE, SCRIPTS, ACCOMS, ACCESS_URL } from "./content";

/* My Way (14 Dec 2026, Shayna: "tools for students like neuro divergent students like adhd, autism, we need all
   kinds of practical tools and resources for them"). Seven tools on one calm page. Everything stays in this
   browser except reminders she chooses to save (those go to Remind me). No diagnosis asked for, ever. */

type ToolKey = "" | "break" | "start" | "leave" | "overload" | "words" | "rights";
const KEYS: ToolKey[] = ["break", "start", "leave", "overload", "words", "rights"];
const read = <T,>(k: string, d: T): T => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v ?? d; } catch { return d; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } };

export default function MyWay() {
  const { c, set, attrs } = useComfort();
  const [tool, setTool] = useState<ToolKey>("");
  const [pass, setPass] = useState<Pass | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fromHash = () => { const h = window.location.hash.replace("#", "") as ToolKey; setTool(KEYS.includes(h) ? h : ""); };
    fromHash(); setPass(readPass());
    const onPass = () => setPass(readPass());
    window.addEventListener("hashchange", fromHash); window.addEventListener("reach-pass", onPass);
    return () => { window.removeEventListener("hashchange", fromHash); window.removeEventListener("reach-pass", onPass); };
  }, []);
  const go = useCallback((k: ToolKey) => {
    setTool(k); window.history.replaceState(null, "", k ? `#${k}` : window.location.pathname);
    if (k) count("my-way", "start");
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ block: "start" }));
  }, []);
  const name = TOOLS.find((t) => t.k === tool)?.t;

  return (
    <main className="sc mw" {...attrs}>
      <SiteTop />
      <div className="mw-wrap" ref={topRef}>
        {!tool ? (<>
          <header className="mw-head">
            <p className="mw-kick">REACH · My Way</p>
            <h1 className="mw-h1">Tools that work the way your brain works.</h1>
            <p className="mw-lede">For ADHD, autistic and any student whose brain does school differently. No diagnosis needed, and nobody asks. Pick one thing. You don&rsquo;t have to use them all.</p>
            <ComfortBar c={c} set={set} />
          </header>
          <Three />
          <h2 className="mw-sec">Pick a tool</h2>
          <div className="mw-tools">
            {TOOLS.map((t) => t.href
              ? <Link key={t.k} href={t.href} className="mw-tool"><i aria-hidden="true">{t.mark}</i><span><b>{t.t}</b><small>{t.s}</small></span></Link>
              : <button key={t.k} type="button" className="mw-tool" onClick={() => go(t.k as ToolKey)}><i aria-hidden="true">{t.mark}</i><span><b>{t.t}</b><small>{t.s}</small></span></button>)}
          </div>
          <h2 className="mw-sec">Also on REACH</h2>
          <ul className="mw-also">
            <li><a href="https://selah.estherfundsfoundation.org">Selah</a><span>A quiet place: soft sound, a breath, a verse.</span></li>
            <li><Link href="/practice">Practice the Conversation</Link><span>Rehearse a hard talk before you have it.</span></li>
            <li><Link href="/peer">REACH Peer training</Link><span>How to help a friend who&rsquo;s thinking about leaving school.</span></li>
            <li><Link href="/get-help">Get help near campus</Link><span>Food, housing, health, a person to talk to.</span></li>
          </ul>
          <p className="mw-private">What you do on this page stays on this phone or computer. Only reminders you choose to save go to your account.</p>
        </>) : (<>
          <button type="button" className="mw-back" onClick={() => go("")}>← All tools</button>
          <h1 className="mw-h1 small">{name}</h1>
          {tool === "break" ? <BreakDown pass={pass} /> : null}
          {tool === "start" ? <Starter calm={c.calm} /> : null}
          {tool === "leave" ? <Leave pass={pass} /> : null}
          {tool === "overload" ? <Overload /> : null}
          {tool === "words" ? <Words /> : null}
          {tool === "rights" ? <Rights go={go} /> : null}
          <div className="mw-acts"><button type="button" className="mw-btn ghost" onClick={() => go("")}>← All tools</button></div>
        </>)}
      </div>
      <SiteFoot />
    </main>
  );
}

/* Today, only three. Yesterday's unfinished ones carry over. */
type ThreeSave = { day: string; items: { t: string; done: boolean }[] };
const THREE_LABELS = ["The one that has to happen", "One that would help", "One for you (rest counts)"];
function Three() {
  const [s, setS] = useState<ThreeSave | null>(null);
  useEffect(() => {
    const today = ymd(new Date()); const v = read<ThreeSave | null>("reach-three", null);
    const blank = { day: today, items: [0, 1, 2].map(() => ({ t: "", done: false })) };
    if (!v || !Array.isArray(v.items)) setS(blank);
    else if (v.day !== today) { const keep = v.items.filter((x) => x.t && !x.done).map((x) => ({ t: x.t, done: false })); setS({ day: today, items: [0, 1, 2].map((i) => keep[i] || { t: "", done: false }) }); }
    else setS({ day: today, items: [0, 1, 2].map((i) => v.items[i] || { t: "", done: false }) });
  }, []);
  const edit = (i: number, patch: Partial<{ t: string; done: boolean }>) => setS((old) => { if (!old) return old; const next = { ...old, items: old.items.map((x, j) => (j === i ? { ...x, ...patch } : x)) }; write("reach-three", next); return next; });
  if (!s) return null;
  const all = s.items.filter((x) => x.t).length; const done = s.items.filter((x) => x.t && x.done).length;
  return (
    <section className="mw-card mw-three" aria-labelledby="mw-three-h">
      <h2 id="mw-three-h">Today, only three</h2>
      <p className="mw-p">Not the whole list. Three things. If you do one, today counted.</p>
      {s.items.map((x, i) => (
        <div key={i} className={`mw-threerow${x.done ? " isdone" : ""}`}>
          <button type="button" className="mw-tick" role="checkbox" aria-checked={x.done} aria-label={`${x.done ? "Not done" : "Done"}: ${x.t || THREE_LABELS[i]}`} disabled={!x.t} onClick={() => edit(i, { done: !x.done })}>{x.done ? "✓" : ""}</button>
          <label className="mw-field">{THREE_LABELS[i]}<input value={x.t} maxLength={90} onChange={(e) => edit(i, { t: e.target.value })} /></label>
        </div>
      ))}
      {all && done === all ? <p className="mw-note ok" role="status">All three. That&rsquo;s a real day.</p> : null}
    </section>
  );
}

/* Break it down */
type Step = { label: string; mins: number; at: Date };
function makePlan(tpl: [string, number][], due: Date, best: number, now: Date) {
  const n = tpl.length; const span = Math.max(0, dayDiff(due, now));
  const dueDayWorks = due.getHours() * 60 + due.getMinutes() >= best * 60 + 60;
  const last = dueDayWorks ? span : Math.max(0, span - 1);
  const steps: Step[] = []; const cursor = new Map<number, Date>(); const load = new Map<number, number>(); let tight = false;
  tpl.forEach(([label, mins], i) => {
    const ix = n === 1 ? 0 : Math.round((i * last) / (n - 1));
    let at = cursor.get(ix);
    if (!at) {
      at = new Date(now); at.setDate(at.getDate() + ix); at.setHours(best, 0, 0, 0);
      if (at.getTime() < now.getTime() + 10 * 60000) { at = new Date(now.getTime() + 15 * 60000); at.setMinutes(Math.ceil(at.getMinutes() / 15) * 15, 0, 0); }
    }
    if (at.getTime() + mins * 60000 > due.getTime()) { at = new Date(Math.max(now.getTime() + 5 * 60000, due.getTime() - mins * 60000)); tight = true; }
    steps.push({ label, mins, at: new Date(at) });
    cursor.set(ix, new Date(at.getTime() + (mins + 10) * 60000));
    load.set(ix, (load.get(ix) || 0) + mins);
  });
  if (Array.from(load.values()).some((m) => m > 180)) tight = true;
  return { steps, tight };
}
function BreakDown({ pass }: { pass: Pass | null }) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState("paper");
  const [day, setDay] = useState("");
  const [time, setTime] = useState("");
  const [best, setBest] = useState(19);
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [tight, setTight] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<{ where: "account" | "phone"; n: number; rows: NewReminder[] } | null>(null);
  const tpl = PLANS.find((p) => p.k === type) || PLANS[0];
  const due = fromParts(day, time, !time);

  function build() {
    setErr(""); setSaved(null);
    if (!title.trim()) { setErr("Give it a name, like “History paper”."); return; }
    if (!due) { setErr("Pick the day it’s due."); return; }
    if (due.getTime() < Date.now() + 10 * 60000) { setErr("That’s already past, or minutes away. Pick when it’s really due."); return; }
    const p = makePlan(tpl.steps, due, best, new Date()); setSteps(p.steps); setTight(p.tight); count("my-way", "act");
  }
  const edit = (i: number, patch: Partial<Step>) => setSteps((old) => (old ? old.map((s, j) => (j === i ? { ...s, ...patch } : s)) : old));
  const total = steps ? steps.reduce((n, s) => n + s.mins, 0) : 0;

  async function save() {
    if (!steps || !due || busy) return;
    setBusy(true); setErr("");
    const g = newGroup(); const name = title.trim(); const now = Date.now();
    const rows: NewReminder[] = steps.slice(0, 11).map((s, i) => {
      const at = s.at.getTime() > now + 60000 ? s.at : new Date(now + 5 * 60000);
      return { title: `${s.label} (${name})`.slice(0, 140), kind: "step", due_at: at.toISOString(), all_day: false, nudge_keys: ["at"], remind_at: [at.toISOString()], group_id: g, step_no: i + 1, est_minutes: s.mins };
    });
    const keys = defaultNudges(tpl.kind, due, !time);
    rows.push({ title: `${name}: due`, kind: tpl.kind, due_at: due.toISOString(), all_day: !time, nudge_keys: keys, remind_at: timesFor(due, !time, keys), group_id: g, step_no: rows.length + 1 });
    try { const r = await saveMany(rows, pass); setSaved({ ...r, rows }); count("my-way", "finish"); }
    catch (x) { setErr(x instanceof Error ? x.message : "That didn’t save. Try again."); }
    setBusy(false);
  }

  return (<>
    <section className="mw-card">
      <p className="mw-p">A big assignment is a wall. Small steps are stairs. Tell REACH what it is and when it&rsquo;s due.</p>
      <label className="mw-field">What is it?<input value={title} maxLength={80} placeholder="History paper on Reconstruction" onChange={(e) => setTitle(e.target.value)} /></label>
      <fieldset className="mw-set"><legend>What kind of thing?</legend>
        <div className="mw-quick">{PLANS.map((p) => <button key={p.k} type="button" className={`mw-chip${type === p.k ? " on" : ""}`} aria-pressed={type === p.k} onClick={() => { setType(p.k); setSteps(null); }}>{p.label}</button>)}</div>
      </fieldset>
      <div className="mw-two">
        <label className="mw-field">Due day<input type="date" value={day} min={ymd(new Date())} onChange={(e) => { setDay(e.target.value); setSteps(null); }} /></label>
        <label className="mw-field">Due time (if any)<input type="time" value={time} onChange={(e) => { setTime(e.target.value); setSteps(null); }} /></label>
      </div>
      <fieldset className="mw-set"><legend>When do you work best?</legend>
        <div className="mw-quick">{BEST.map((b) => <button key={b.k} type="button" className={`mw-chip${best === b.k ? " on" : ""}`} aria-pressed={best === b.k} onClick={() => { setBest(b.k); setSteps(null); }}>{b.label}</button>)}</div>
      </fieldset>
      <div className="mw-acts"><button type="button" className="mw-btn" onClick={build}>{steps ? "Build it again" : "Break it down"}</button></div>
    </section>
    {err ? <p className="mw-err" role="alert">{err}</p> : null}

    {steps && due ? (
      <section className="mw-card" aria-labelledby="mw-plan-h">
        <h2 id="mw-plan-h">{steps.length} small steps</h2>
        <p className="mw-p">About {total >= 60 ? `${Math.round(total / 6) / 10} hours` : `${total} minutes`} in all, spread from now to {sayDay(due)}. This is a starting plan. Change any step, day or time.</p>
        {tight ? <p className="mw-note warn"><b>This one is tight.</b> Do the steps in this order and stop when you run out of time. If it can&rsquo;t all fit, ask for more time today, before it&rsquo;s due: <a href="https://my.estherfundsfoundation.org/kit/professor" target="_blank" rel="noreferrer">Talk to My Professor</a> writes the email with you.</p> : null}
        <ol className="mw-steps">
          {steps.map((s, i) => (
            <li key={i}>
              <label className="mw-field"><span className="mw-sr">Step {i + 1}</span><textarea rows={2} value={s.label} maxLength={110} onChange={(e) => edit(i, { label: e.target.value.replace(/\n/g, " ") })} /></label>
              <div className="mw-steprow">
                <label><span className="mw-sr">Day for step {i + 1}</span><input type="date" value={ymd(s.at)} min={ymd(new Date())} max={ymd(due)} onChange={(e) => { const d = fromParts(e.target.value, hm(s.at), false); if (d) edit(i, { at: d }); }} /></label>
                <label><span className="mw-sr">Time for step {i + 1}</span><input type="time" value={hm(s.at)} onChange={(e) => { const d = fromParts(ymd(s.at), e.target.value, false); if (d && e.target.value) edit(i, { at: d }); }} /></label>
                <label><span className="mw-sr">Minutes for step {i + 1}</span><select value={s.mins} onChange={(e) => edit(i, { mins: Number(e.target.value) })}>{[2, 5, 10, 15, 20, 25, 30, 40, 45, 60, 90].map((m) => <option key={m} value={m}>{m} min</option>)}</select></label>
                {steps.length > 2 ? <button type="button" className="mw-x" aria-label={`Take out step ${i + 1}`} onClick={() => setSteps(steps.filter((_, j) => j !== i))}>×</button> : null}
              </div>
            </li>
          ))}
        </ol>
        {steps.length < 11 ? <div className="mw-acts tight"><button type="button" className="mw-btn ghost small" onClick={() => setSteps([...steps, { label: "", mins: 20, at: new Date(steps[steps.length - 1].at.getTime() + 30 * 60000) }])}>Add a step</button></div> : null}
        {!saved ? (<>
          <div className="mw-acts"><button type="button" className="mw-btn" disabled={busy || steps.some((s) => !s.label.trim())} onClick={save}>{busy ? "Saving…" : "Save these as reminders"}</button></div>
          <p className="mw-fine">{pass ? "Each step goes on your Remind me list with a reminder at its time, plus one for the due date." : "They’ll be kept on this phone. Sign in on Remind me and REACH can email you at each step too."}</p>
        </>) : (
          <div className="mw-note ok" role="status">
            <p className="mw-p"><b>Saved {saved.n} reminders</b> {saved.where === "account" ? "to your account." : "on this phone."} The first one is the only one that matters right now.</p>
            <div className="mw-acts tight"><Link href="/remind" className="mw-btn small">See them in Remind me</Link><button type="button" className="mw-btn ghost small" onClick={() => downloadIcs("reach-steps.ics", buildIcs(saved.rows.map((r, i) => ({ id: `${r.group_id}-${i}`, title: r.title, kind: r.kind, due_at: r.due_at, all_day: r.all_day, est_minutes: r.est_minutes, remind_at: r.remind_at }))))}>Put them in my calendar</button></div>
          </div>
        )}
      </section>
    ) : null}
  </>);
}

/* Just start: a timer you can see */
const LENGTHS = [{ s: 120, label: "2 minutes" }, { s: 600, label: "10 minutes" }, { s: 1500, label: "25 minutes" }];
function Starter({ calm }: { calm: boolean }) {
  const [task, setTask] = useState("");
  const [len, setLen] = useState(120);
  const [left, setLeft] = useState(120);
  const [phase, setPhase] = useState<"idle" | "run" | "pause" | "away" | "done">("idle");
  const [mins, setMins] = useState(0);
  const [noise, setNoise] = useState(false);
  const [vol, setVol] = useState(30);
  const [chime, setChime] = useState(false);
  const endRef = useRef(0); const audioRef = useRef<{ ctx: AudioContext; gain: GainNode; src: AudioBufferSourceNode } | null>(null);
  const lenRef = useRef(120); const chimeRef = useRef(false);
  chimeRef.current = chime; lenRef.current = len;

  useEffect(() => { const v = read<{ day: string; mins: number }>("reach-focus", { day: "", mins: 0 }); if (v.day === ymd(new Date())) setMins(v.mins); }, []);
  const stopNoise = useCallback(() => { const a = audioRef.current; if (a) { try { a.src.stop(); a.ctx.close(); } catch { /* already closed */ } audioRef.current = null; } }, []);
  useEffect(() => () => { stopNoise(); document.title = document.title.replace(/^\d+:\d\d · /, ""); }, [stopNoise]);

  const finish = useCallback(() => {
    setPhase("done"); setLeft(0);
    const add = Math.round(lenRef.current / 60);
    setMins((m) => { const next = m + add; write("reach-focus", { day: ymd(new Date()), mins: next }); return next; });
    count("my-way", "finish");
    if (chimeRef.current) {
      try {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; const ctx = new Ctx();
        [0, 0.35].forEach((t, i) => { const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = "sine"; o.frequency.value = i ? 660 : 528; g.gain.setValueAtTime(0.0001, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.9); o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 1); });
        setTimeout(() => ctx.close().catch(() => {}), 2000);
      } catch { /* no sound on this device */ }
    }
  }, []);
  useEffect(() => {
    if (phase !== "run") return;
    const id = setInterval(() => { const l = Math.max(0, Math.round((endRef.current - Date.now()) / 1000)); setLeft(l); if (l <= 0) { clearInterval(id); finish(); } }, 250);
    return () => clearInterval(id);
  }, [phase, finish]);
  useEffect(() => {
    const base = document.title.replace(/^\d+:\d\d · /, "");
    document.title = phase === "run" ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} · ${base}` : base;
  }, [left, phase]);

  function start(seconds: number) { setLen(seconds); lenRef.current = seconds; setLeft(seconds); endRef.current = Date.now() + seconds * 1000; setPhase("run"); count("my-way", "act"); }
  function pause() { setPhase("pause"); }
  function resume() { endRef.current = Date.now() + left * 1000; setPhase("run"); }
  function toggleNoise(on: boolean) {
    setNoise(on);
    if (!on) { stopNoise(); return; }
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; const ctx = new Ctx();
      const size = 6 * ctx.sampleRate; const buf = ctx.createBuffer(1, size, ctx.sampleRate); const d = buf.getChannelData(0); let last = 0;
      for (let i = 0; i < size; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      /* fade the ends into each other so the loop has no click */
      const f = Math.floor(ctx.sampleRate / 4); for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * k + d[size - f + i] * (1 - k); }
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.loopEnd = (size - f) / ctx.sampleRate;
      const gain = ctx.createGain(); gain.gain.value = (vol / 100) * 0.5; src.connect(gain).connect(ctx.destination); src.start();
      audioRef.current = { ctx, gain, src };
    } catch { setNoise(false); }
  }
  useEffect(() => { if (audioRef.current) audioRef.current.gain.gain.value = (vol / 100) * 0.5; }, [vol]);

  const pct = len ? Math.max(0, Math.min(100, (left / len) * 100)) : 0;
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  return (<>
    <section className="mw-card mw-timer">
      {phase === "idle" ? (<>
        <p className="mw-p">You don&rsquo;t have to finish. You don&rsquo;t even have to do it well. Two minutes, then you can stop.</p>
        <label className="mw-field">What are you starting? (optional)<input value={task} maxLength={80} placeholder="Open the doc and write the title" onChange={(e) => setTask(e.target.value)} /></label>
        <div className="mw-acts"><button type="button" className="mw-btn big" onClick={() => start(120)}>Start 2 minutes</button></div>
        <div className="mw-acts tight">{LENGTHS.slice(1).map((l) => <button key={l.s} type="button" className="mw-btn ghost small" onClick={() => start(l.s)}>{l.label}</button>)}<button type="button" className="mw-btn ghost small" onClick={() => start(300)}>5-minute break</button></div>
      </>) : null}
      {phase === "run" || phase === "pause" ? (<>
        {task ? <p className="mw-doing">{task}</p> : null}
        <p className="mw-clock" role="timer" aria-live="off">{clock}</p>
        <div className={`mw-bar${calm ? " still" : ""}`} aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
        <p className="mw-fine center">{phase === "pause" ? "Paused." : "Only this. Nothing else until the bar is empty."}</p>
        <div className="mw-acts center">
          {phase === "run" ? <button type="button" className="mw-btn ghost" onClick={pause}>Pause</button> : <button type="button" className="mw-btn" onClick={resume}>Keep going</button>}
          <button type="button" className="mw-btn ghost" onClick={() => setPhase("away")}>I got pulled away</button>
        </div>
      </>) : null}
      {phase === "away" ? (<>
        <h2>That&rsquo;s okay.</h2>
        <p className="mw-p">Getting pulled away isn&rsquo;t failing. Coming back is the skill, and you just did it.</p>
        <div className="mw-acts"><button type="button" className="mw-btn big" onClick={() => start(120)}>Start 2 minutes again</button><button type="button" className="mw-btn ghost" onClick={() => setPhase("idle")}>Not right now</button></div>
      </>) : null}
      {phase === "done" ? (<>
        <h2>{len <= 120 ? "Two minutes. Done." : len === 300 ? "Break’s over." : `${Math.round(len / 60)} minutes. Done.`}</h2>
        <p className="mw-p">{len === 300 ? "Ready for two more minutes?" : "Starting is the hard part, and you did it. Keep going, or stop here. Both count."}</p>
        <div className="mw-acts"><button type="button" className="mw-btn" onClick={() => start(600)}>10 more minutes</button><button type="button" className="mw-btn ghost" onClick={() => start(1500)}>25 minutes</button><button type="button" className="mw-btn ghost" onClick={() => start(300)}>5-minute break</button><button type="button" className="mw-btn ghost" onClick={() => setPhase("idle")}>Done for now</button></div>
      </>) : null}
      {mins ? <p className="mw-fine center">Today so far: {mins} minute{mins === 1 ? "" : "s"}.</p> : null}
    </section>
    <section className="mw-card">
      <h2>Sound</h2>
      <label className="mw-check"><input type="checkbox" checked={noise} onChange={(e) => toggleNoise(e.target.checked)} /><span><b>Steady sound (brown noise)</b><small>A low, even hum made right here in your browser. Some people find it easier to stay with one thing.</small></span></label>
      {noise ? <label className="mw-field">How loud<input type="range" min={5} max={100} value={vol} onChange={(e) => setVol(Number(e.target.value))} /></label> : null}
      <label className="mw-check"><input type="checkbox" checked={chime} onChange={(e) => setChime(e.target.checked)} /><span><b>Soft chime when time&rsquo;s up</b><small>Off unless you turn it on. The time left also shows in the tab&rsquo;s title.</small></span></label>
    </section>
  </>);
}

/* Leave on time */
function Leave({ pass }: { pass: Pass | null }) {
  const [where, setWhere] = useState("");
  const [day, setDay] = useState(() => ymd(new Date()));
  const [time, setTime] = useState("");
  const [travel, setTravel] = useState(15);
  const [ready, setReady] = useState(20);
  const [early, setEarly] = useState(5);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<{ where: "account" | "phone"; n: number } | null>(null);
  const there = time ? fromParts(day, time, false) : null;
  const leave = there ? new Date(there.getTime() - (travel + early) * 60000) : null;
  const begin = leave ? new Date(leave.getTime() - ready * 60000) : null;
  const now = Date.now();

  async function save() {
    if (!there || !leave || !begin || busy) return;
    const name = where.trim() || "where I need to be";
    if (there.getTime() < now + 60000) { setErr("That time already passed. Pick a later one."); return; }
    setBusy(true); setErr(""); const g = newGroup(); const rows: NewReminder[] = [];
    if (begin.getTime() > now + 60000) rows.push({ title: `Start getting ready: ${name}`.slice(0, 140), kind: "step", due_at: begin.toISOString(), all_day: false, nudge_keys: ["at"], remind_at: [begin.toISOString()], group_id: g, step_no: 1, est_minutes: ready });
    if (leave.getTime() > now + 60000) rows.push({ title: `Walk out the door: ${name}`.slice(0, 140), kind: "step", due_at: leave.toISOString(), all_day: false, nudge_keys: ["at"], remind_at: [leave.toISOString()], group_id: g, step_no: 2, est_minutes: travel + early });
    const keys = defaultNudges("appointment", there, false).filter((k) => k === "eve" || k === "am");
    rows.push({ title: name[0].toUpperCase() + name.slice(1), kind: "appointment", due_at: there.toISOString(), all_day: false, nudge_keys: keys, remind_at: timesFor(there, false, keys), group_id: g, step_no: 3 });
    try { setSaved(await saveMany(rows, pass)); count("my-way", "finish"); } catch (x) { setErr(x instanceof Error ? x.message : "That didn’t save. Try again."); }
    setBusy(false);
  }
  const pick = (label: string, value: number, onPick: (n: number) => void, opts: number[]) => (
    <fieldset className="mw-set"><legend>{label}</legend><div className="mw-quick">{opts.map((n) => <button key={n} type="button" className={`mw-chip${value === n ? " on" : ""}`} aria-pressed={value === n} onClick={() => { onPick(n); setSaved(null); }}>{n === 0 ? "Right on time" : `${n} min`}</button>)}</div></fieldset>
  );
  return (<>
    <section className="mw-card">
      <p className="mw-p">&ldquo;Class is at 10&rdquo; isn&rsquo;t when you leave. Tell REACH when you need to be there and it works backward.</p>
      <label className="mw-field">Where do you need to be?<input value={where} maxLength={70} placeholder="Chem lab, Hall 204" onChange={(e) => { setWhere(e.target.value); setSaved(null); }} /></label>
      <div className="mw-two">
        <label className="mw-field">Day<input type="date" value={day} min={ymd(new Date())} onChange={(e) => { setDay(e.target.value); setSaved(null); }} /></label>
        <label className="mw-field">Be there at<input type="time" value={time} onChange={(e) => { setTime(e.target.value); setSaved(null); }} /></label>
      </div>
      {pick("How long does it take to get there?", travel, setTravel, [5, 10, 15, 20, 30, 45, 60])}
      {pick("How long do you need to get ready?", ready, setReady, [5, 10, 15, 20, 30, 45, 60])}
      {pick("How early do you want to walk in?", early, setEarly, [0, 5, 10, 15])}
    </section>
    {err ? <p className="mw-err" role="alert">{err}</p> : null}
    {there && leave && begin ? (
      <section className="mw-card" aria-live="polite">
        <h2>Your times</h2>
        <ol className="mw-line">
          <li className={begin.getTime() < now ? "past" : ""}><b>{sayTime(begin)}</b><span>Start getting ready{begin.getTime() < now ? " (that’s now)" : ""}</span></li>
          <li className={leave.getTime() < now ? "past" : ""}><b>{sayTime(leave)}</b><span>Walk out the door</span></li>
          <li><b>{sayTime(there)}</b><span>{where.trim() || "Be there"}{early ? `, after walking in ${early} minutes early` : ""} · {sayDay(there)}</span></li>
        </ol>
        {!saved ? (<>
          <div className="mw-acts"><button type="button" className="mw-btn" disabled={busy} onClick={save}>{busy ? "Saving…" : "Remind me at both times"}</button></div>
          <p className="mw-fine">{pass ? "REACH puts both on your Remind me list and in your calendar link." : "Kept on this phone. Sign in on Remind me and REACH can email you too."}</p>
        </>) : <div className="mw-note ok" role="status"><p className="mw-p"><b>Saved</b> {saved.where === "account" ? "to your account." : "on this phone."}</p><div className="mw-acts tight"><Link href="/remind" className="mw-btn small">See them in Remind me</Link></div></div>}
      </section>
    ) : null}
  </>);
}

/* Too much right now */
type Plan = { signs: string[]; helps: string[]; please: string[]; place: string; person: string; own: string };
const PLAN0: Plan = { signs: [], helps: [], please: [], place: "", person: "", own: "" };
function Overload() {
  const [show, setShow] = useState<string | null>(null);
  const [p, setP] = useState<Plan>(PLAN0);
  useEffect(() => { setP({ ...PLAN0, ...read<Partial<Plan>>("reach-overload", {}) }); }, []);
  const edit = (patch: Partial<Plan>) => setP((old) => { const next = { ...old, ...patch }; write("reach-overload", next); return next; });
  const flip = (k: "signs" | "helps" | "please", v: string) => edit({ [k]: p[k].includes(v) ? p[k].filter((x) => x !== v) : [...p[k], v] } as Partial<Plan>);
  useEffect(() => { if (!show) return; const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setShow(null); }; window.addEventListener("keydown", esc); return () => window.removeEventListener("keydown", esc); }, [show]);
  const mine = useMemo(() => { const out: string[] = []; if (p.helps.length) out.push(`What helps me: ${p.helps.join(", ").toLowerCase()}.`); if (p.please.length) out.push(`Please: ${p.please.join(", ").toLowerCase()}.`); return out.join(" "); }, [p.helps, p.please]);
  const chips = (k: "signs" | "helps" | "please", list: string[]) => <div className="mw-quick">{list.map((v) => <button key={v} type="button" className={`mw-chip${p[k].includes(v) ? " on" : ""}`} aria-pressed={p[k].includes(v)} onClick={() => flip(k, v)}>{v}</button>)}</div>;
  return (<>
    <p className="mw-note"><b>If you&rsquo;re in danger or thinking about hurting yourself:</b> call or text <a href="tel:988">988</a>, or text HOME to <a href="sms:741741?&body=HOME">741741</a>. Any time.</p>
    <section className="mw-card">
      <h2>Show a card</h2>
      <p className="mw-p">When words won&rsquo;t come, tap one and turn your phone around.</p>
      <div className="mw-cards">
        {[...SHOW_CARDS, ...(p.own.trim() ? [p.own.trim()] : [])].map((t) => <button key={t} type="button" onClick={() => setShow(t)}>{t}</button>)}
        {mine ? <button type="button" className="mine" onClick={() => setShow(`I’m overloaded. I’m not in danger. ${mine}`)}>My own card (from my plan below)</button> : null}
      </div>
      <label className="mw-field">Write your own card<input value={p.own} maxLength={120} placeholder="I need to sit near the door." onChange={(e) => edit({ own: e.target.value })} /></label>
    </section>
    <section className="mw-card">
      <h2>My overload plan</h2>
      <p className="mw-p">Fill this in on a good day. It&rsquo;s here for the hard ones. It stays on this phone.</p>
      <fieldset className="mw-set"><legend>How I can tell it&rsquo;s starting</legend>{chips("signs", SIGNS)}</fieldset>
      <fieldset className="mw-set"><legend>What helps me</legend>{chips("helps", HELPS)}</fieldset>
      <fieldset className="mw-set"><legend>What I want people to do</legend>{chips("please", PLEASE)}</fieldset>
      <label className="mw-field">My quiet place on campus<input value={p.place} maxLength={90} placeholder="Third floor of the library, back corner" onChange={(e) => edit({ place: e.target.value })} /></label>
      <label className="mw-field">Who I can text<input value={p.person} maxLength={60} placeholder="A first name is enough" onChange={(e) => edit({ person: e.target.value })} /></label>
      {p.signs.length || p.helps.length || p.place || p.person ? (
        <div className="mw-myplan">
          <b>When it starts</b>
          <ol>
            {p.helps.length ? <li>{p.helps.slice(0, 3).join(". ")}.</li> : null}
            {p.place ? <li>Go to: {p.place}.</li> : null}
            {p.person ? <li>Text {p.person}.</li> : null}
            <li>Come back when you&rsquo;re ready. Nothing is ruined.</li>
          </ol>
        </div>
      ) : null}
    </section>
    <p className="mw-fine center">Need a quiet minute now? <a href="https://selah.estherfundsfoundation.org">Open Selah</a>.</p>
    {show ? (
      <div className="mw-show" role="dialog" aria-modal="true" aria-label="Card to show someone" onClick={() => setShow(null)}>
        <p>{show}</p>
        <button type="button" className="mw-btn ghost" onClick={() => setShow(null)}>Close</button>
      </div>
    ) : null}
  </>);
}

/* Words for hard moments */
function Words() {
  const [open, setOpen] = useState<string | null>(SCRIPTS[0].k);
  const [copied, setCopied] = useState("");
  async function copy(k: string, text: string) { try { await navigator.clipboard.writeText(text); setCopied(k); setTimeout(() => setCopied(""), 2200); } catch { window.prompt("Copy this:", text); } }
  return (<>
    <p className="mw-lede sm">Pick the moment. Change the parts in [brackets]. Send it from your own email or phone. Nothing is sent from here.</p>
    <div className="mw-scripts">
      {SCRIPTS.map((s) => (
        <section key={s.k} className="mw-card mw-script">
          <button type="button" className="mw-scripthead" aria-expanded={open === s.k} onClick={() => setOpen(open === s.k ? null : s.k)}><b>{s.t}</b><small>{s.to}</small></button>
          {open === s.k ? (<>
            <pre>{s.body}</pre>
            <div className="mw-acts tight">
              <button type="button" className="mw-btn small" onClick={() => copy(s.k, s.body)}>{copied === s.k ? "Copied" : "Copy the words"}</button>
              <a className="mw-btn ghost small" href={`mailto:?subject=${encodeURIComponent(s.t.replace(/[“”]/g, ""))}&body=${encodeURIComponent(s.body)}`}>Open in my email</a>
            </div>
            {s.more ? <p className="mw-fine"><a href={s.more.href} target="_blank" rel="noreferrer">{s.more.label}</a></p> : null}
          </>) : null}
        </section>
      ))}
    </div>
    <p className="mw-fine">Want to say it out loud first? <Link href="/practice">Practice the Conversation</Link> lets you rehearse.</p>
  </>);
}

/* Accommodations */
function Rights({ go }: { go: (k: ToolKey) => void }) {
  return (<>
    <section className="mw-card">
      <p className="mw-p"><b>About 21% of undergraduates report a disability, but only about 8% register with their school.</b> Your college can&rsquo;t help with what it doesn&rsquo;t know. ADHD, autism, anxiety, dyslexia and many other things count.</p>
      <h2>How it works in college</h2>
      <ol className="mw-num">
        <li><b>You start it.</b> Accommodations go through your school&rsquo;s disability services office (it may be called Accessibility Services or Student Access). A high school IEP or 504 plan doesn&rsquo;t carry over by itself, but it helps as paperwork.</li>
        <li><b>You share documentation.</b> The office meets with you, reads what you have, and decides on accommodations with you. No paperwork yet? Ask what they need and whether you can begin while you get it.</li>
        <li><b>They give you a letter for your professors.</b> It lists your accommodations, not your diagnosis. You send it each term.</li>
        <li><b>Start early.</b> Accommodations usually aren&rsquo;t backdated, so a test you already took won&rsquo;t be redone. Ask now, even mid-semester.</li>
      </ol>
      <div className="mw-acts"><a className="mw-btn" href={ACCESS_URL} target="_blank" rel="noreferrer">Write my request with me</a></div>
      <p className="mw-fine">That opens EFF&rsquo;s Accommodations Request Builder: the letter to disability services and the short email to a professor, never naming a diagnosis.</p>
    </section>
    <section className="mw-card">
      <h2>What students commonly ask for</h2>
      <ul className="mw-ticks">{ACCOMS.map((a) => <li key={a}>{a}</li>)}</ul>
      <p className="mw-fine">Your school decides what fits you. These are examples, not a promise.</p>
    </section>
    <section className="mw-card">
      <h2>Your rights</h2>
      <p className="mw-p">The Americans with Disabilities Act and Section 504 of the Rehabilitation Act protect college students with disabilities. In general, your school must give reasonable accommodations so you have equal access, can&rsquo;t punish you for asking, and must keep your disability information confidential.</p>
      <ul className="mw-tips">
        <li><b>A professor won&rsquo;t follow your letter?</b> Tell disability services first. They step in.</li>
        <li><b>Still stuck?</b> Ask for your school&rsquo;s 504/ADA coordinator and its grievance process.</li>
        <li><b>Beyond your school:</b> the Education Department&rsquo;s <a href="https://www.ed.gov/about/ed-offices/ocr" target="_blank" rel="noreferrer">Office for Civil Rights</a>. Learn more at <a href="https://www.ada.gov" target="_blank" rel="noreferrer">ada.gov</a>.</li>
      </ul>
      <p className="mw-fine">General information, not legal advice. Sources: ada.gov, the Education Department&rsquo;s Office for Civil Rights, and the PNPI fact sheet of January 2026.</p>
      <div className="mw-acts tight"><button type="button" className="mw-btn ghost small" onClick={() => go("words")}>Words for talking to a professor</button></div>
    </section>
  </>);
}
