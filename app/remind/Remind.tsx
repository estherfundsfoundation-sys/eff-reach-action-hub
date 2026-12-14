"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SiteTop, SiteFoot } from "../myreach/ui";
import { count } from "../Count";
import { call, readPass, writePass, SignedOut, type Pass } from "../myreach/pass";
import { parseReminder, type Kind, type Repeat } from "./parse";
import { KINDS, kindLabel, BUCKETS, bucket, possible, timesFor, defaultNudges, fromParts, ymd, hm, sayWhen, sayIn, sayNudge, sayDay, sayTime, readLocal, writeLocal, localId, isLocal, gcalUrl, type Item, type Me, type Prefs } from "./lib";
import { buildIcs, downloadIcs } from "./ics";
import { SignInBox, useComfort, ComfortBar } from "./parts";

/* Remind me (14 Dec 2026, Shayna: "email reminders like hey reach send me a reminder of how this homework assignment
   and they can sink it and it sends them an email so they never forget"). She says it in her own words; REACH reads
   the day, the time and the kind (rules in parse.ts, no AI, nothing sent), shows what it heard so she can fix it,
   and saves it. Signed in (an email and a code), it lives in her My REACH account: REACH emails her before it's due
   and her whole list is a calendar Google and Apple can subscribe to. Signed out, it stays in this browser and every
   reminder still goes into her calendar with one tap. Private to her: nobody at EFF has a screen that reads them. */

type Draft = { id?: string; title: string; day: string; time: string; allDay: boolean; kind: Kind; note: string; nudges: string[]; touched: boolean; heard?: string; repeat: "" | Repeat };
const REPEATS: Record<Repeat, { n: number; days: number; label: string }> = {
  day: { n: 7, days: 1, label: "Every day for a week" }, week: { n: 12, days: 7, label: "Every week for 12 weeks" }, "2week": { n: 6, days: 14, label: "Every other week, 6 times" },
};
const TRY = ["Turn in my English essay Friday at 11:59pm", "Email my advisor tomorrow at 10", "FAFSA due March 1", "Do laundry Sunday afternoon", "Study group every Thursday at 6pm"];

type SpeechRec = { lang: string; interimResults: boolean; maxAlternatives: number; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: (() => void) | null; onend: (() => void) | null; start: () => void; stop: () => void };
const speech = (): (new () => SpeechRec) | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition || w.webkitSpeechRecognition || null) as (new () => SpeechRec) | null;
};
const uuid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () => Math.floor(Math.random() * 16).toString(16)));

function makeDraft(raw: string): Draft {
  const p = parseReminder(raw, new Date());
  const allDay = !p.hasTime;
  const due = p.date ? fromParts(ymd(p.date), hm(p.date), allDay) : null;
  return { title: p.title || raw.trim(), day: p.date ? ymd(p.date) : "", time: p.hasTime && p.date ? hm(p.date) : "", allDay, kind: p.kind, note: "", nudges: due ? defaultNudges(p.kind, due, allDay) : [], touched: false, heard: raw.trim(), repeat: p.repeat || "" };
}
const upsert = (list: Item[], it: Item) => (list.some((x) => x.id === it.id) ? list.map((x) => (x.id === it.id ? it : x)) : [...list, it]);
const byDue = (a: Item, b: Item) => new Date(a.due_at).getTime() - new Date(b.due_at).getTime();

export default function Remind() {
  const { c, set, attrs } = useComfort();
  const [pass, setPass] = useState<Pass | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [ready, setReady] = useState(false);
  const [text, setText] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [flash, setFlash] = useState<{ item: Item; n: number } | null>(null);
  const [gone, setGone] = useState<Item | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [stop, setStop] = useState<"" | "ok" | "bad">("");
  const [listening, setListening] = useState(false);
  const [canHear, setCanHear] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("https://reach.estherfundsfoundation.org");
  const [signing, setSigning] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const recRef = useRef<SpeechRec | null>(null);

  const commit = useCallback((next: Item[]) => { setItems(next); writeLocal(next.filter((x) => isLocal(x.id))); }, []);

  const load = useCallback(async (p: Pass) => {
    try {
      let m = await call<Me>("eff_reach_remind_me", { p_token: p.token });
      /* what she saved on this phone before signing in moves into her account */
      const local = readLocal(); const t = Date.now();
      const movable = local.filter((it) => !it.done_at && new Date(it.due_at).getTime() > t - 20 * 3600000);
      if (movable.length) {
        try {
          for (let i = 0; i < movable.length; i += 12) {
            await call("eff_reach_remind_save", { p_token: p.token, p: movable.slice(i, i + 12).map((it) => ({ title: it.title, note: it.note, kind: it.kind, due_at: it.due_at, all_day: it.all_day, nudge_keys: it.nudge_keys, remind_at: timesFor(new Date(it.due_at), it.all_day, it.nudge_keys.filter((k) => k !== "soon")), group_id: it.group_id, step_no: it.step_no, est_minutes: it.est_minutes })) });
          }
          writeLocal(local.filter((it) => !movable.includes(it)));
          m = await call<Me>("eff_reach_remind_me", { p_token: p.token });
        } catch { /* they stay on this phone; nothing is lost */ }
      }
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz && m.prefs.tz !== tz && !localStorage.getItem("reach-remind-tzpick")) {
        try { const pr = await call<Prefs>("eff_reach_remind_prefs_set", { p_token: p.token, p: { tz } }); m = { ...m, prefs: pr }; } catch { /* keeps the zone she had */ }
      }
      setMe(m); setItems([...m.items, ...readLocal()]);
    } catch (x) {
      if (x instanceof SignedOut) { setPass(null); setMe(null); }
      else setErr("REACH couldn’t load your list just now. What’s on this phone is below; try again in a minute.");
      setItems(readLocal());
    }
  }, []);

  useEffect(() => {
    setOrigin(window.location.origin); setCanHear(Boolean(speech()));
    const q = new URLSearchParams(window.location.search);
    const code = q.get("stop");
    if (code) call<{ ok: boolean }>("eff_reach_remind_stop", { p_code: code }).then((r) => setStop(r.ok ? "ok" : "bad")).catch(() => setStop("bad"));
    const p = readPass(); setPass(p);
    (async () => {
      if (p) await load(p); else setItems(readLocal());
      setReady(true);
      const pre = (q.get("q") || "").slice(0, 200);
      const given = (q.get("title") || "").replace(/\s+/g, " ").trim().slice(0, 140); const gday = q.get("day") || "";
      if (given && /^\d{4}-\d{2}-\d{2}$/.test(gday)) {
        /* another REACH page (a scholarship's deadline, say) handed over a day and a title: no guessing needed */
        const gtime = /^\d{2}:\d{2}$/.test(q.get("time") || "") ? (q.get("time") as string) : ""; const allDay = !gtime;
        const k = KINDS.some((x) => x.k === q.get("kind")) ? (q.get("kind") as Kind) : "other";
        const due = fromParts(gday, gtime, allDay);
        setDraft({ title: given, day: gday, time: gtime, allDay, kind: k, note: (q.get("note") || "").slice(0, 300), nudges: due ? defaultNudges(k, due, allDay) : [], touched: false, heard: given, repeat: "" });
      } else if (pre.trim()) { setText(pre); setDraft(makeDraft(pre)); }
    })();
    const tick = setInterval(() => setNow(new Date()), 60000);
    const onPass = () => { const np = readPass(); setPass(np); if (!np) { setMe(null); setItems(readLocal()); } };
    window.addEventListener("reach-pass", onPass);
    return () => { clearInterval(tick); window.removeEventListener("reach-pass", onPass); };
  }, [load]);

  useEffect(() => { if (draft) cardRef.current?.scrollIntoView({ behavior: c.calm ? "auto" : "smooth", block: "nearest" }); }, [draft?.heard, draft?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  function hear(raw: string) {
    if (!raw.trim()) { setErr("Type what you don’t want to forget."); return; }
    setErr(""); setFlash(null); setDraft(makeDraft(raw)); count("remind", "start");
  }
  function listen() {
    const SR = speech(); if (!SR) return;
    if (listening) { recRef.current?.stop(); return; }
    try {
      const rec = new SR(); recRef.current = rec; rec.lang = "en-US"; rec.interimResults = false; rec.maxAlternatives = 1;
      rec.onresult = (e) => { const said = e.results[0]?.[0]?.transcript || ""; if (said) { setText(said); hear(said); } };
      rec.onerror = () => { setErr("REACH couldn’t hear that. You can type it instead."); setListening(false); };
      rec.onend = () => setListening(false);
      setListening(true); rec.start();
    } catch { setListening(false); }
  }

  /* the card: every change keeps the reminder times sensible until she picks her own */
  function edit(patch: Partial<Draft>) {
    setDraft((d) => {
      if (!d) return d;
      const next = { ...d, ...patch };
      const due = fromParts(next.day, next.time, next.allDay);
      if (!due) return { ...next, nudges: [] };
      const ok = possible(due, next.allDay).map((n) => n.k);
      next.nudges = next.touched ? next.nudges.filter((k) => ok.includes(k)) : defaultNudges(next.kind, due, next.allDay);
      return next;
    });
  }
  function toggleNudge(k: string) {
    setDraft((d) => {
      if (!d) return d;
      const has = d.nudges.includes(k);
      if (!has && d.nudges.length >= 4) return d;
      return { ...d, touched: true, nudges: has ? d.nudges.filter((x) => x !== k) : [...d.nudges, k] };
    });
  }
  const draftDue = draft ? fromParts(draft.day, draft.time, draft.allDay) : null;
  const choices = draftDue && draft ? possible(draftDue, draft.allDay) : [];

  async function save() {
    if (!draft || busy) return;
    setErr("");
    const title = draft.title.replace(/\s+/g, " ").trim();
    if (!title) { setErr("Say what to remind you about."); return; }
    const due = fromParts(draft.day, draft.time, draft.allDay);
    if (!due) { setErr("Pick the day."); return; }
    if (due.getTime() < Date.now() - 60000) { setErr(draft.allDay ? "That day already passed. Pick today or later." : "That time already passed. Pick a later time."); return; }
    const editing = Boolean(draft.id);
    const rep = !editing && draft.repeat ? REPEATS[draft.repeat] : null;
    const gid = rep ? uuid() : null;
    const bodies = Array.from({ length: rep ? rep.n : 1 }, (_, i) => {
      const d = new Date(due); d.setDate(d.getDate() + i * (rep ? rep.days : 0));
      const keys = draft.nudges.filter((k) => (i === 0 || k !== "soon") && possible(d, draft.allDay).some((x) => x.k === k));
      return { title, note: draft.note.trim() || null, kind: draft.kind, due_at: d.toISOString(), all_day: draft.allDay, nudge_keys: keys, remind_at: timesFor(d, draft.allDay, keys), email_on: true, group_id: gid, step_no: gid ? i + 1 : null };
    });
    setBusy(true);
    try {
      let saved: Item[];
      if (pass && !(editing && isLocal(draft.id as string))) {
        const r = await call<Item | Item[]>("eff_reach_remind_save", { p_token: pass.token, p: editing ? { ...bodies[0], id: draft.id } : rep ? bodies : bodies[0] });
        saved = Array.isArray(r) ? r : [r];
      } else {
        const old = editing ? items.find((x) => x.id === draft.id) : null;
        saved = bodies.map((b, i) => ({ ...b, id: editing && i === 0 ? (draft.id as string) : localId(), est_minutes: old?.est_minutes ?? null, done_at: null, created_at: old?.created_at || new Date().toISOString(), group_id: editing ? old?.group_id ?? null : b.group_id, step_no: editing ? old?.step_no ?? null : b.step_no }));
      }
      commit(saved.reduce(upsert, items));
      setFlash({ item: saved[0], n: saved.length }); setDraft(null); setText(""); count("remind", "finish");
    } catch (x) {
      if (x instanceof SignedOut) { setPass(null); setMe(null); setErr("You were signed out. Press Save again and it will be kept on this phone, or sign in below."); }
      else setErr(x instanceof Error ? x.message : "That didn’t save. Try again.");
    }
    setBusy(false);
  }

  async function act(it: Item, what: "done" | "undo" | "remove" | "restore") {
    setErr("");
    if (isLocal(it.id) || !pass) {
      if (what === "remove") { commit(items.filter((x) => x.id !== it.id)); setGone(it); }
      else if (what === "restore") { commit(upsert(items, it)); setGone(null); }
      else commit(upsert(items, { ...it, done_at: what === "done" ? new Date().toISOString() : null }));
      return;
    }
    try {
      const r = await call<Item & { removed?: boolean }>("eff_reach_remind_set", { p_token: pass.token, p_id: it.id, p_action: what });
      if (what === "remove") { commit(items.filter((x) => x.id !== it.id)); setGone(it); }
      else { commit(upsert(items, r)); if (what === "restore") setGone(null); }
    } catch (x) { if (x instanceof SignedOut) { setPass(null); setMe(null); } setErr(x instanceof Error ? x.message : "That didn’t go through. Try again."); }
  }
  async function removeSeries(it: Item) {
    const all = items.filter((x) => x.group_id && x.group_id === it.group_id && !x.done_at);
    if (!window.confirm(`Remove all ${all.length} of these from your list?`)) return;
    let next = items;
    for (const one of all) {
      try { if (pass && !isLocal(one.id)) await call("eff_reach_remind_set", { p_token: pass.token, p_id: one.id, p_action: "remove" }); next = next.filter((x) => x.id !== one.id); } catch { /* the rest still go */ }
    }
    commit(next); setOpen(null);
  }
  async function tomorrow(it: Item) {
    const d = new Date(it.due_at); const t = new Date(); t.setDate(t.getDate() + 1); t.setHours(d.getHours(), d.getMinutes(), 0, 0);
    const keys = defaultNudges(it.kind, t, it.all_day);
    const body = { id: it.id, title: it.title, note: it.note, kind: it.kind, due_at: t.toISOString(), all_day: it.all_day, nudge_keys: keys, remind_at: timesFor(t, it.all_day, keys), email_on: it.email_on };
    try {
      if (pass && !isLocal(it.id)) commit(upsert(items, await call<Item>("eff_reach_remind_save", { p_token: pass.token, p: body })));
      else commit(upsert(items, { ...it, ...body }));
    } catch (x) { setErr(x instanceof Error ? x.message : "That didn’t go through. Try again."); }
  }
  function change(it: Item) {
    const d = new Date(it.due_at);
    setFlash(null); setErr("");
    setDraft({ id: it.id, title: it.title, day: ymd(d), time: it.all_day ? "" : hm(d), allDay: it.all_day, kind: it.kind, note: it.note || "", nudges: it.nudge_keys.filter((k) => possible(d, it.all_day).some((n) => n.k === k)), touched: true, repeat: "" });
  }
  async function prefs(p: { email_on?: boolean; tz?: string; new_link?: boolean }) {
    if (!pass || !me) return;
    try { const pr = await call<Prefs>("eff_reach_remind_prefs_set", { p_token: pass.token, p }); setMe({ ...me, prefs: pr }); if (p.tz) localStorage.setItem("reach-remind-tzpick", "1"); }
    catch (x) { if (x instanceof SignedOut) { setPass(null); setMe(null); } setErr(x instanceof Error ? x.message : "That didn’t save. Try again."); }
  }

  const groups = useMemo(() => {
    const g: Record<string, Item[]> = { late: [], today: [], week: [], later: [], done: [] };
    for (const it of items) g[bucket(it, now)].push(it);
    for (const k of Object.keys(g)) g[k].sort(byDue);
    g.done.reverse();
    return g;
  }, [items, now]);
  const active = items.filter((x) => !x.done_at).length;
  const feed = me ? `${origin}/api/cal/${me.prefs.feed}.ics` : "";
  const webcal = feed.replace(/^https?:\/\//, "webcal://");
  const zones = useMemo(() => { const mine = typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : ""; return Array.from(new Set([me?.prefs.tz, mine, "America/New_York", "America/Chicago", "America/Denver", "America/Phoenix", "America/Los_Angeles", "America/Anchorage", "Pacific/Honolulu", "America/Puerto_Rico"].filter(Boolean) as string[])); }, [me?.prefs.tz]);

  return (
    <main className="sc mw" {...attrs}>
      <SiteTop />
      <div className="mw-wrap">
        <header className="mw-head">
          <p className="mw-kick">REACH · Remind me</p>
          <h1 className="mw-h1">Never forget it.</h1>
          <p className="mw-lede">Tell REACH in your own words. It goes on your list, into your calendar, and into your inbox before it&rsquo;s due.</p>
          <ComfortBar c={c} set={set} />
        </header>

        {stop ? <p className={`mw-note ${stop === "ok" ? "ok" : "warn"}`} role="status">{stop === "ok" ? "Done. REACH won’t email you reminders. Your list is still here, and you can turn the emails back on below any time." : "That link has expired. To stop or start the emails, sign in below and use the switch."}</p> : null}

        <section className="mw-card mw-say" aria-labelledby="mw-say-h">
          <label id="mw-say-h" htmlFor="mw-text" className="mw-biglabel">Hey REACH, remind me to&hellip;</label>
          <textarea id="mw-text" rows={2} value={text} maxLength={200} placeholder="turn in my bio lab report Friday at 5pm" onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); hear(text); } }} />
          <div className="mw-acts">
            <button type="button" className="mw-btn" onClick={() => hear(text)}>Remind me</button>
            {canHear ? <button type="button" className={`mw-btn ghost${listening ? " live" : ""}`} aria-pressed={listening} onClick={listen}>{listening ? "Listening… tap to stop" : "Say it out loud"}</button> : null}
          </div>
          {canHear ? <p className="mw-fine">Talking is turned into words by your own browser. REACH never gets the sound.</p> : null}
          {!draft && !items.length ? (
            <div className="mw-try"><span>Try one:</span>{TRY.map((t) => <button key={t} type="button" className="mw-chip" onClick={() => { setText(t); hear(t); }}>{t}</button>)}</div>
          ) : null}
        </section>

        {err ? <p className="mw-err" role="alert">{err}</p> : null}

        {draft ? (
          <section className="mw-card mw-heard" ref={cardRef} aria-labelledby="mw-heard-h">
            <h2 id="mw-heard-h">{draft.id ? "Change this reminder" : "Here’s what REACH heard"}</h2>
            {!draft.id && !draft.day ? <p className="mw-note warn">REACH didn&rsquo;t catch a day. When is it?</p> : !draft.id ? <p className="mw-p">Fix anything that&rsquo;s off, then save it.</p> : null}
            <label className="mw-field">What<input value={draft.title} maxLength={140} onChange={(e) => edit({ title: e.target.value })} /></label>
            <div className="mw-two">
              <label className="mw-field">Day<input type="date" value={draft.day} min={ymd(new Date())} onChange={(e) => edit({ day: e.target.value })} /></label>
              <label className="mw-field">Time<input type="time" value={draft.allDay ? "" : draft.time} disabled={draft.allDay} onChange={(e) => edit({ time: e.target.value, allDay: !e.target.value })} /></label>
            </div>
            <div className="mw-quick">
              {[0, 1, 2, 7].map((n) => { const d = new Date(); d.setDate(d.getDate() + n); const v = ymd(d); return <button key={n} type="button" className={`mw-chip${draft.day === v ? " on" : ""}`} aria-pressed={draft.day === v} onClick={() => edit({ day: v })}>{n === 0 ? "Today" : n === 1 ? "Tomorrow" : n === 7 ? "In a week" : d.toLocaleDateString("en-US", { weekday: "long" })}</button>; })}
            </div>
            <label className="mw-check"><input type="checkbox" checked={draft.allDay} onChange={(e) => edit({ allDay: e.target.checked, time: e.target.checked ? "" : draft.time || "17:00" })} /><span><b>Any time that day</b><small>No exact time. It counts as due by the end of the day.</small></span></label>
            <label className="mw-field">What kind of thing is it?
              <select value={draft.kind} onChange={(e) => edit({ kind: e.target.value as Kind })}>{KINDS.map((k) => <option key={k.k} value={k.k}>{k.label}</option>)}</select>
            </label>

            <fieldset className="mw-set">
              <legend>When should REACH remind you?</legend>
              {draftDue ? (choices.length ? (
                <div className="mw-nudges">
                  {choices.map((n) => { const on = draft.nudges.includes(n.k); return <button key={n.k} type="button" className={`mw-nudge${on ? " on" : ""}`} aria-pressed={on} onClick={() => toggleNudge(n.k)}><b>{n.label}</b><small>{sayNudge(n.at(draftDue, new Date()).toISOString())}</small></button>; })}
                </div>
              ) : <p className="mw-fine">It&rsquo;s due too soon for a reminder before it. It will still be on your list.</p>) : <p className="mw-fine">Pick the day first.</p>}
              {draft.nudges.length >= 4 ? <p className="mw-fine">Four is the most. Take one off to pick another.</p> : null}
            </fieldset>

            {!draft.id ? (
              <label className="mw-field">Does it repeat?
                <select value={draft.repeat} onChange={(e) => edit({ repeat: e.target.value as Draft["repeat"] })}>
                  <option value="">Just once</option>{(Object.keys(REPEATS) as Repeat[]).map((k) => <option key={k} value={k}>{REPEATS[k].label}</option>)}
                </select>
              </label>
            ) : null}
            <label className="mw-field">A note to yourself (optional)<input value={draft.note} maxLength={500} placeholder="Where the file is, the room number, the link…" onChange={(e) => edit({ note: e.target.value })} /></label>
            <div className="mw-acts"><button type="button" className="mw-btn" disabled={busy} onClick={save}>{busy ? "Saving…" : draft.id ? "Save the change" : "Save it"}</button><button type="button" className="mw-btn ghost" onClick={() => { setDraft(null); setErr(""); }}>Never mind</button></div>
          </section>
        ) : null}

        {flash ? (
          <section className="mw-card mw-flash" role="status">
            <h2>Saved{flash.n > 1 ? ` · ${flash.n} times` : ""}.</h2>
            <p className="mw-p"><b>{flash.item.title}</b>, due {sayWhen(flash.item.due_at, flash.item.all_day, now).replace(/^T/, "t")}.</p>
            {me ? (
              me.prefs.email_on && flash.item.remind_at.length ? (
                me.email_live ? <p className="mw-p">REACH will email <b>{me.email}</b>: {flash.item.remind_at.map((t) => sayNudge(t, now)).join(" · ")}.</p>
                  : <p className="mw-p">Your reminder times are set ({flash.item.remind_at.map((t) => sayNudge(t, now)).join(" · ")}). <b>Email reminders are being switched on soon</b>; until then, put it in your calendar so your phone reminds you.</p>
              ) : <p className="mw-p">It&rsquo;s on your list{me.prefs.email_on ? "" : ". Email reminders are off"}.</p>
            ) : <p className="mw-p">It&rsquo;s saved on this phone. Put it in your calendar now, or <button type="button" className="mw-link" onClick={() => { setSigning(true); document.getElementById("mw-sync")?.scrollIntoView({ block: "start" }); }}>sign in</button> so REACH can email you too.</p>}
            <div className="mw-acts"><a className="mw-btn" href={gcalUrl(flash.item)} target="_blank" rel="noreferrer">Add to Google Calendar</a><button type="button" className="mw-btn ghost" onClick={() => downloadIcs("reach-reminder.ics", buildIcs([flash.item]))}>Apple or other calendar</button></div>
          </section>
        ) : null}

        {gone ? <p className="mw-note" role="status">Removed &ldquo;{gone.title}&rdquo;. <button type="button" className="mw-link" onClick={() => act(gone, "restore")}>Put it back</button></p> : null}

        <section className="mw-list" aria-label="Your reminders">
          <div className="mw-listhead"><h2>Your list</h2><p>{ready ? (active ? `${active} to do` : "Nothing waiting") : "Loading…"}</p></div>
          {ready && !items.length ? <p className="mw-empty">Nothing here yet. Tell REACH one thing you can&rsquo;t forget, even a small one.</p> : null}
          {BUCKETS.filter((b) => b.k !== "done").map((b) => groups[b.k].length ? (
            <div key={b.k} className={`mw-group ${b.k}`}>
              <h3>{b.label}{b.hint ? <small>{b.hint}</small> : null}</h3>
              <ul>{groups[b.k].map((it) => <Row key={it.id} it={it} now={now} open={open === it.id} onOpen={() => setOpen(open === it.id ? null : it.id)} late={b.k === "late"} act={act} change={change} tomorrow={tomorrow} removeSeries={removeSeries} series={Boolean(it.group_id) && items.filter((x) => x.group_id === it.group_id && !x.done_at).length > 1} />)}</ul>
            </div>
          ) : null)}
          {groups.done.length ? (
            <div className="mw-group done">
              <button type="button" className="mw-btn ghost small" aria-expanded={showDone} onClick={() => setShowDone(!showDone)}>{showDone ? "Hide" : "Show"} what you finished ({groups.done.length})</button>
              {showDone ? <ul>{groups.done.map((it) => <Row key={it.id} it={it} now={now} open={open === it.id} onOpen={() => setOpen(open === it.id ? null : it.id)} late={false} act={act} change={change} tomorrow={tomorrow} removeSeries={removeSeries} series={false} />)}</ul> : null}
            </div>
          ) : null}
          {items.length > 1 ? <div className="mw-acts"><button type="button" className="mw-btn ghost small" onClick={() => downloadIcs("reach-reminders.ics", buildIcs(items.filter((x) => !x.done_at)))}>Download all of them as one calendar file</button></div> : null}
        </section>

        <section className="mw-card" id="mw-sync" aria-labelledby="mw-sync-h">
          {me ? (<>
            <h2 id="mw-sync-h">Email and calendar</h2>
            <label className="mw-check big"><input type="checkbox" checked={me.prefs.email_on} onChange={(e) => prefs({ email_on: e.target.checked })} /><span><b>Email me my reminders</b><small>To {me.email}, at the times you pick on each reminder.</small></span></label>
            {me.prefs.email_on && !me.email_live ? <p className="mw-note">Email reminders are being switched on soon. Yours are saved and will start by themselves. Until then, add your calendar below so your phone reminds you.</p> : null}

            <h3 className="mw-h3">Put every reminder in your calendar, by itself</h3>
            <p className="mw-p">Add this once. After that, everything you tell REACH shows up in your calendar with no extra step.</p>
            <div className="mw-acts">
              <a className="mw-btn" href={`https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`} target="_blank" rel="noreferrer">Add to Google Calendar</a>
              <a className="mw-btn ghost" href={webcal}>Add to Apple Calendar</a>
              <button type="button" className="mw-btn ghost" onClick={async () => { try { await navigator.clipboard.writeText(feed); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { window.prompt("Copy your calendar link:", feed); } }}>{copied ? "Copied" : "Copy the link"}</button>
            </div>
            <ul className="mw-tips">
              <li><b>Google on a phone:</b> the Google Calendar app can&rsquo;t add a link. Do it once on a computer: copy the link, then in Google Calendar choose Other calendars, the plus sign, From URL, and paste it. It shows on your phone after that.</li>
              <li><b>Google is slow to refresh.</b> It checks a linked calendar a few times a day, so something new can take up to a day to appear there. For anything due soon, use &ldquo;Add to Google Calendar&rdquo; on that reminder.</li>
              <li><b>This link is yours.</b> Anyone who has it can see your reminders. If you shared it by mistake, <button type="button" className="mw-link" onClick={() => { if (window.confirm("Make a new calendar link? The old one stops working, so you will need to add the new one to your calendar again.")) prefs({ new_link: true }); }}>make a new link</button> and the old one stops working.</li>
            </ul>
            <label className="mw-field">Your time zone
              <select value={me.prefs.tz} onChange={(e) => prefs({ tz: e.target.value })}>{zones.map((z) => <option key={z} value={z}>{z.replace(/_/g, " ")}</option>)}</select>
            </label>
            <p className="mw-fine">Signed in as {me.email}. <button type="button" className="mw-link" onClick={() => { writePass(null); setPass(null); setMe(null); setItems(readLocal()); }}>Sign out on this device</button></p>
          </>) : (<>
            <h2 id="mw-sync-h">Want the email too?</h2>
            <p className="mw-p">Right now your list lives on this phone only. Sign in with your email and a code, and REACH will:</p>
            <ul className="mw-ticks"><li>email you before each thing is due</li><li>keep your list on every phone and computer you use</li><li>give you one link that puts every reminder in Google or Apple Calendar by itself</li></ul>
            {signing ? <SignInBox onIn={(p) => { setPass(p); setSigning(false); load(p); }} fine="No password. This makes a free My REACH account, which is where your reminders live. It is not an EFF membership." />
              : <div className="mw-acts"><button type="button" className="mw-btn" onClick={() => setSigning(true)}>Sign in with my email</button></div>}
          </>)}
        </section>

        <p className="mw-private">Your reminders are private. Nobody at EFF has a screen that reads what you write here.</p>
        <Link href="/my-way" className="mw-door"><b>More tools that work the way your brain works</b><span>Break a big assignment into small steps, a two-minute start timer, leave on time, and words for hard moments. For ADHD, autistic and any student. No diagnosis needed.</span></Link>
      </div>
      <SiteFoot />
    </main>
  );
}

function Row({ it, now, open, onOpen, late, act, change, tomorrow, removeSeries, series }: {
  it: Item; now: Date; open: boolean; onOpen: () => void; late: boolean; series: boolean;
  act: (it: Item, what: "done" | "undo" | "remove" | "restore") => void; change: (it: Item) => void; tomorrow: (it: Item) => void; removeSeries: (it: Item) => void;
}) {
  const done = Boolean(it.done_at); const inDays = sayIn(it.due_at, now);
  const left = it.remind_at.filter((t) => new Date(t).getTime() > now.getTime());
  return (
    <li className={`mw-item${done ? " isdone" : ""}`}>
      <button type="button" className="mw-tick" role="checkbox" aria-checked={done} aria-label={done ? `Not done yet: ${it.title}` : `Done: ${it.title}`} onClick={() => act(it, done ? "undo" : "done")}>{done ? "✓" : ""}</button>
      <div className="mw-body">
        <button type="button" className="mw-open" aria-expanded={open} onClick={onOpen}>
          <b>{it.title}</b>
          <span>{sayWhen(it.due_at, it.all_day, now)}{inDays ? ` · ${inDays}` : ""} · {kindLabel(it.kind)}{it.step_no && it.group_id ? ` · part ${it.step_no}` : ""}</span>
        </button>
        {late && !done ? <div className="mw-acts tight"><button type="button" className="mw-btn small" onClick={() => tomorrow(it)}>Move to tomorrow</button><button type="button" className="mw-btn ghost small" onClick={() => change(it)}>Pick a new day</button></div> : null}
        {open ? (
          <div className="mw-more">
            {it.note ? <p className="mw-p">{it.note}</p> : null}
            {!done ? <p className="mw-fine">{left.length ? `Reminders: ${left.map((t) => `${sayDay(new Date(t), now)} ${sayTime(new Date(t))}`).join(" · ")}` : "No reminder times left before it’s due."}</p> : null}
            <div className="mw-acts tight">
              {!done ? <button type="button" className="mw-btn ghost small" onClick={() => change(it)}>Change</button> : null}
              <a className="mw-btn ghost small" href={gcalUrl(it)} target="_blank" rel="noreferrer">Google Calendar</a>
              <button type="button" className="mw-btn ghost small" onClick={() => downloadIcs("reach-reminder.ics", buildIcs([it]))}>Calendar file</button>
              <button type="button" className="mw-btn ghost small" onClick={() => act(it, "remove")}>Remove</button>
              {series ? <button type="button" className="mw-btn ghost small" onClick={() => removeSeries(it)}>Remove the whole series</button> : null}
            </div>
          </div>
        ) : null}
      </div>
    </li>
  );
}
