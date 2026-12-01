"use client";

import { useEffect, useMemo, useState } from "react";
import { rpc } from "../scholarships/lib";
import type { App, Board } from "./Review";
import { Answered } from "./SendBack";
import { needOf, CATS, REGION_NAMES, type Need } from "./need";

/* Review many at once, for deciders (Shayna, 11 Nov 2026: "i need a way of like a mass review through my review account ...
   this one by one takes forever especially since we are emergency aid and we need that 24-48 hour review and response").
   Every waiting application on one screen, strongest automatic score first: the facts as chips, what they wrote, the flags
   in words, and a tick box. One message and one press awards, declines or asks for more from every ticked student through
   the same /api/review "decide" call the single view uses, so the fund, the most-per-student and never-your-own rules still
   hold and each student gets the usual email. Nothing is decided automatically. */

const MYEFF = "https://my.estherfundsfoundation.org";
const money = (c: number | null | undefined) => `$${((c || 0) / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
const fullName = (a: App) => [a.answers?.first_name, a.answers?.last_name].filter(Boolean).join(" ") || a.name || a.number;
const SKIP = /name|email|phone|address|student_id|birth|dob|confirm|agree|consent|signature/i;
/* Flags that mean "can't be awarded as it stands". */
const HARD = /required document|not enrolled|not an undergraduate|duplicate/i;
const quickKey = (k: string) => `reach-review-quick:${k}`;

/* Why the automatic check flagged it, as one plain reason (Shayna, 1 Dec 2026: "if the system says red flag we click the red flag and then categorized as why"). */
const WHY: [string, RegExp][] = [
  ["Duplicate", /duplicate/i],
  ["School doesn't match", /they wrote .* but their school email/i],
  ["No college email", /not a school email|doesn't end in \.edu|no student email/i],
  ["College not on our list", /isn't on our list of u\.s\. colleges/i],
  ["Email not confirmed", /not confirmed by code/i],
  ["Online school", /online university/i],
  ["Missing document", /required document/i],
  ["Not enrolled or not undergrad", /not enrolled|not an undergraduate/i],
  ["Phone number", /phone number/i],
];
const whyOf = (a: App): string[] => {
  const out = new Set<string>();
  (a.auto_flags || []).forEach((f) => { const hit = WHY.find(([, r]) => r.test(f)); out.add(hit ? hit[0] : "Other flag"); });
  if (/cash/i.test(String(a.answers?.pay_how ?? ""))) out.add("Vendor takes cash only");
  return [...out];
};
/* Who she is (Shayna, 1 Dec 2026: "married students, student parents, off campus, on campus ... first generation, no family support"):
   her own answers (about_me, living) plus what Claude read in her story (ai_summary.tags) for applications sent before the question existed. */
const LIVING: Record<string, string> = { "On campus": "On campus", "Off campus (my own place or with roommates)": "Off campus", "With my family": "With family", "Commuting from home": "Commuter", "No stable place right now": "Experiencing homelessness" };
const whoOf = (a: App): string[] => {
  const out = new Set<string>();
  const me = a.answers?.about_me; if (Array.isArray(me)) me.forEach((x) => out.add(String(x)));
  const lv = String(a.answers?.living ?? ""); if (LIVING[lv]) out.add(LIVING[lv]);
  (a.ai_summary?.tags || []).forEach((t) => out.add(t));
  return [...out];
};
type Pile = "all" | "strong" | "check" | "missing" | "cyes" | "cno" | "aino" | "aifund" | "aicloser" | "ticked";
/* The pools Claude sorted every application into (ai_summary.call), each its own page: /review/fund, /review/closer, /review/no (Shayna, 1 Dec 2026). */
const AI_PILE: Record<string, Pile> = { not: "aino", fund: "aifund", closer: "aicloser" };
const aiCall = (p: Pile) => (p === "aino" ? "not" : p === "aifund" ? "fund" : p === "aicloser" ? "closer" : "");
/* What the committee said in Quick check: more yes than no, or more no than yes. */
const lean = (a: App) => { const c = a.checks || []; const y = c.filter((x) => x.verdict === "yes").length, n = c.filter((x) => x.verdict === "no").length; return y > n ? "cyes" : n > y ? "cno" : ""; };

export default function Mass({ pass, board, view, quickStart, back, say, reviewedOnly, noFirst, aiFirst, swipePool }: { reviewedOnly?: boolean; noFirst?: boolean; aiFirst?: "not" | "fund" | "closer" | null; swipePool?: "yes" | "maybe" | "no" | null; pass: string; board: Board; view: (a: App) => void; quickStart: string; back: (changed: boolean) => void; say: (m: string, bad?: boolean) => void }) {
  const p = board.program;
  const [gone, setGone] = useState<Record<string, string>>({});
  const [tick, setTick] = useState<Record<string, boolean>>({});
  const [openId, setOpenId] = useState<string | null>(null);
  const [pile, setPile] = useState<Pile>(aiFirst ? AI_PILE[aiFirst] : noFirst ? "aino" : "all");
  /* Focus (Shayna, 1 Dec 2026: "if im reviewing a certain pool of people thats the only thing i wanna see"): only the pile and its decision. */
  const [focus, setFocus] = useState(!!(noFirst || aiFirst || reviewedOnly || swipePool));
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(40);
  const [mode, setMode] = useState<"" | "award" | "no" | "more">("");
  const [amount, setAmount] = useState(p.max_award_cents ? String(p.max_award_cents / 100) : "");
  const [awardNote, setAwardNote] = useState("");
  const [noNote, setNoNote] = useState(quickStart);
  const [moreNote, setMoreNote] = useState("");
  const [run, setRun] = useState<{ done: number; total: number; failed: string[] } | null>(null);
  const [topN, setTopN] = useState("");
  /* Scores decide, for every program (Shayna, 11 Nov 2026: "its not about first complete either we need to go by scores"). */
  const [sort, setSort] = useState<"need" | "ai" | "high" | "low" | "old" | "cmte">("need");
  /* Sort a mass pile by what matters (Shayna, 30 Nov 2026: "my school, region, need etc"). */
  const [why, setWhy] = useState("");
  const [who, setWho] = useState("");
  const grid = true;
  const [cat, setCat] = useState(""); const [region, setRegion] = useState(""); const [school, setSchool] = useState("");
  /* "Reviewed by the EFF team": looked at, no decision yet (Shayna, 30 Nov 2026). */
  const [rev, setRev] = useState<Record<string, { at: string | null; by: string | null }>>({});
  /* Bookmarks: a star on the ones worth coming back to (Shayna, 30 Nov 2026). Shared with the team, starred go first. */
  const [bm, setBm] = useState<Record<string, boolean>>({});
  const [bmOnly, setBmOnly] = useState(false);
  const starred = (a: App) => (a.id in bm ? bm[a.id] : !!a.my_bm);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const noteOf = (a: App) => (a.id in notes ? notes[a.id] : a.my_note || "");
  async function star(a: App) {
    const on = !starred(a);
    setBm((m) => ({ ...m, [a.id]: on }));
    try { await rpc("eff_review_bm_set", { p_token: pass, p_id: a.id, p_on: on, p_note: null }, 0); }
    catch (e) { setBm((m) => ({ ...m, [a.id]: !on })); say(e instanceof Error ? e.message : "That didn't save.", true); }
  }
  async function saveNote(a: App, text: string) {
    try { await rpc("eff_review_bm_set", { p_token: pass, p_id: a.id, p_on: true, p_note: text }, 0); say("Note saved."); }
    catch (e) { say(e instanceof Error ? e.message : "That didn't save.", true); }
  }
  const [revFilter, setRevFilter] = useState<"" | "yes" | "no">(reviewedOnly ? "yes" : "");
  const reviewed = (a: App) => (rev[a.id] ? rev[a.id].at : a.reviewed_at) || null;
  const reviewedBy = (a: App) => (rev[a.id] ? rev[a.id].by : a.reviewed_by) || null;
  const [urgentOnly, setUrgentOnly] = useState(false); const [hidePartial, setHidePartial] = useState(false);
  const [paid, setPaid] = useState(0);
  /* Shayna, 1 Dec 2026: "adjust a number like min and max and it shows who [is] requesting less than 50 70 100". Dollars, blank = no limit. */
  const [amtMin, setAmtMin] = useState(""); const [amtMax, setAmtMax] = useState("");
  const askOf = (a: App) => { if (a.requested_cents) return a.requested_cents / 100; const v = Number(String(a.answers?.amount ?? "").replace(/[^0-9.]/g, "")); return Number.isFinite(v) && v > 0 ? v : null; };
  const inAmt = (a: App) => { if (!amtMin && !amtMax) return true; const v = askOf(a); if (v == null) return false; return (!amtMin || v >= Number(amtMin)) && (!amtMax || v <= Number(amtMax)); };

  useEffect(() => { try { const v = localStorage.getItem(quickKey(p.key)); if (v != null) setNoNote(v); } catch { /* private window */ } }, [p.key]);

  const facts = useMemo(() => p.questions.filter((x) => x.kind !== "long" && x.kind !== "text" && !SKIP.test(x.key)), [p.questions]);
  const longs = useMemo(() => p.questions.filter((x) => x.kind === "long"), [p.questions]);
  const waiting = useMemo(() => board.applications.filter((a) => ["submitted", "reviewing"].includes(a.status) && !gone[a.id] && (!swipePool || a.my_swipe === swipePool)).sort((x, y) => (starred(y) ? 1 : 0) - (starred(x) ? 1 : 0) || (y.auto_score ?? -1) - (x.auto_score ?? -1)), [board.applications, gone, swipePool]);
  const need = useMemo(() => Object.fromEntries(waiting.map((a) => [a.id, needOf(a)])) as Record<string, Need>, [waiting]);
  const schoolOf = (a: App) => String(a.answers?.school ?? a.school ?? "").trim();
  const schools = useMemo(() => { const m = new Map<string, number>(); waiting.forEach((a) => { const k = schoolOf(a); if (k) m.set(k, (m.get(k) || 0) + 1); }); return [...m.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])); }, [waiting]);
  const facet = (a: App) => { const n = need[a.id]; return inAmt(a) && (!why || whyOf(a).includes(why)) && (!who || whoOf(a).includes(who)) && (!cat || n?.cat === cat) && (!region || n?.region === region) && (!school || schoolOf(a) === school) && (!urgentOnly || n?.urgent) && (!hidePartial || !n?.partial) && (!bmOnly || starred(a)) && (!revFilter || (revFilter === "yes" ? !!reviewed(a) : !reviewed(a))); };
  const kind = (a: App): Pile => (a.auto_flags?.some((f) => HARD.test(f)) ? "missing" : a.auto_flags?.length ? "check" : "strong");
  const counts = useMemo(() => ({ all: waiting.length, strong: waiting.filter((a) => kind(a) === "strong").length, check: waiting.filter((a) => kind(a) === "check").length, missing: waiting.filter((a) => kind(a) === "missing").length }), [waiting]);
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const hay = (a: App) => [fullName(a), a.number, a.school, ...Object.values(a.answers || {}).map((v) => (Array.isArray(v) ? v.join(" ") : String(v ?? "")))].join(" ").toLowerCase();
  const aiRank = (x: App) => ({ fund: 3, closer: 2, not: 0 } as Record<string, number>)[x.ai_summary?.call || ""] ?? 1;
  const order = (x: App, y: App) => sort === "ai" ? aiRank(y) - aiRank(x) || (need[y.id]?.score ?? 0) - (need[x.id]?.score ?? 0) : sort === "need" ? (need[y.id]?.score ?? 0) - (need[x.id]?.score ?? 0) || (y.auto_score ?? -1) - (x.auto_score ?? -1) : sort === "high" ? (y.auto_score ?? -1) - (x.auto_score ?? -1) : sort === "low" ? (x.auto_score ?? -1) - (y.auto_score ?? -1) : sort === "old" ? (x.submitted_at || "").localeCompare(y.submitted_at || "") : sort === "cmte" ? (y.score_avg ?? -1) - (x.score_avg ?? -1) : 0;
  const list = waiting.filter((a) => (pile === "all" || (pile === "ticked" ? tick[a.id] : aiCall(pile) ? a.ai_summary?.call === aiCall(pile) : pile === "cyes" || pile === "cno" ? lean(a) === pile : kind(a) === pile)) && facet(a) && words.every((w) => hay(a).includes(w))).sort((x, y) => (starred(y) ? 1 : 0) - (starred(x) ? 1 : 0) || order(x, y));
  /* One press for a whole pile: tick everyone showing and open the decision. Nothing is sent until the confirm in the dock. */
  const whole = (m: "award" | "no" | "more") => { setTick(Object.fromEntries(list.map((a) => [a.id, true]))); setMode(m); };
  const ticked = waiting.filter((a) => tick[a.id]);
  const cents = Math.round((Number(amount.replace(/[^0-9.]/g, "")) || 0) * 100);
  const fundLeft = p.fund_left_cents != null ? p.fund_left_cents - paid : null;
  const over = mode === "award" && fundLeft != null && cents * ticked.length > fundLeft;

  const setMany = (ids: string[], on: boolean) => setTick((t) => { const n = { ...t }; ids.forEach((id) => { if (on) n[id] = true; else delete n[id]; }); return n; });
  /* Fair spread (Shayna, 1 Dec 2026: "make sure we arent OVERLY giving to just one region"): take the strongest one region at a time, in turns. */
  function pickFair() {
    const n = Math.max(0, Math.min(200, Number(topN) || 0));
    if (!n) return;
    const by = new Map<string, App[]>();
    list.filter((a) => kind(a) !== "missing" && !need[a.id]?.partial).forEach((a) => { const r = need[a.id]?.region || "Unknown"; by.set(r, [...(by.get(r) || []), a]); });
    const queues = [...by.values()]; const out: App[] = [];
    while (out.length < n && queues.some((q) => q.length)) queues.forEach((q) => { if (out.length < n && q.length) out.push(q.shift()!); });
    setTick(Object.fromEntries(out.map((a) => [a.id, true])));
    setPile("ticked");
  }
  function pickTop() {
    const n = Math.max(0, Math.min(200, Number(topN) || 0));
    if (!n) return;
    setTick(Object.fromEntries(list.filter((a) => kind(a) !== "missing" && !need[a.id]?.partial).slice(0, n).map((a) => [a.id, true])));
    setPile("ticked");
  }  /* Lowest automatic scores first, flagged ones included: the pile to look at for "not this time". */
  function pickLow() {
    const n = Math.max(0, Math.min(200, Number(topN) || 0));
    if (!n) return;
    setTick(Object.fromEntries([...waiting].sort((a, b) => (a.auto_score ?? -1) - (b.auto_score ?? -1)).slice(0, n).map((a) => [a.id, true])));
    setPile("ticked");
  }


  const [share, setShare] = useState<{ name: string; count: number }[] | null>(null);
  const [sharing, setSharing] = useState(false);
  async function split(notify: boolean) {
    setSharing(true);
    try {
      const r = await rpc<{ shares: { name: string; count: number }[] }>("eff_review_split", { p_token: pass, p_program: p.key, p_notify: notify }, 0);
      setShare(r.shares);
      if (notify) { fetch(`${MYEFF}/api/email/flush`, { mode: "no-cors" }).catch(() => {}); say("Shared out, and each reviewer was emailed."); }
    } catch (e) { say(e instanceof Error ? e.message : "That didn't work.", true); }
    setSharing(false);
  }

  async function mark(ids: string[], on: boolean) {
    if (!ids.length) return;
    try {
      await rpc("eff_review_mark", { p_token: pass, p_ids: ids, p_on: on }, 0);
      const now = new Date().toISOString();
      setRev((m) => ({ ...m, ...Object.fromEntries(ids.map((id) => [id, on ? { at: now, by: "you" } : { at: null, by: null }])) }));
      say(on ? `Marked ${ids.length} reviewed.` : `Took the reviewed mark off ${ids.length}.`);
    } catch (e) { say(e instanceof Error ? e.message : "That didn't save.", true); }
  }

  async function go() {
    const status = mode === "award" ? "awarded" : mode === "no" ? "not_selected" : "more_info";
    const note = (mode === "award" ? awardNote : mode === "no" ? noNote : moreNote).trim();
    if (mode !== "award" && note.length < 10) { say("Write the message they'll read first (10+ characters).", true); return; }
    if (mode === "award" && cents <= 0) { say("Type the amount each student gets.", true); return; }
    const who = ticked;
    const verb = mode === "award" ? `Award ${money(cents)} each to` : mode === "no" ? "Say not this time to" : "Ask for more from";
    if (!window.confirm(`${verb} ${who.length} student${who.length === 1 ? "" : "s"}? Each one is emailed now.`)) return;
    if (mode === "no") { try { localStorage.setItem(quickKey(p.key), note); } catch { /* private window */ } }
    const failed: string[] = [];
    setRun({ done: 0, total: who.length, failed });
    for (let i = 0; i < who.length; i++) {
      const a = who[i];
      try {
        const r = await fetch(`${MYEFF}/api/review`, { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pass, action: "decide", id: a.id, status, note: note || null, amount: mode === "award" ? cents / 100 : null }) });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "didn't save");
        setGone((g) => ({ ...g, [a.id]: status }));
        if (mode === "award") setPaid((x) => x + cents);
        if (!d.emailed) failed.push(`${fullName(a)}: saved, but the email didn't send`);
      } catch (e) { failed.push(`${fullName(a)}: ${e instanceof Error ? e.message : "didn't save"}`); }
      setRun({ done: i + 1, total: who.length, failed: [...failed] });
    }
    setTick({}); setMode(""); setPile("all");
    say(failed.length ? `Done, with ${failed.length} to look at (listed at the top).` : `Done. ${who.length} student${who.length === 1 ? " was" : "s were"} emailed.`, failed.length > 0);
  }

  const busy = !!run && run.done < run.total;
  const changed = Object.keys(gone).length > 0;

  /* The command strip: the numbers a decider needs before reading a single application. */
  const Hud = () => {
    const ns = waiting.map((a) => need[a.id]).filter(Boolean);
    const urgent = ns.filter((n) => n.urgent).length, fix = ns.filter((n) => !n.partial).length;
    const asked = waiting.reduce((t, a) => t + (a.requested_cents || 0), 0);
    const bins = Array.from({ length: 10 }, (_, i) => ns.filter((n) => Math.min(9, Math.max(0, Math.floor(n.score / 10))) === i).length);
    const top = Math.max(1, ...bins);
    return (
      <div className="rv-hud">
        <div><span>Waiting</span><b className="acc">{waiting.length}</b><small>{list.length} in this view</small></div>
        <div><span>Urgent</span><b className="bad">{urgent}</b><small>due within a week, shutoff, eviction or hold</small></div>
        <div><span>Grant can fix it</span><b className="ok">{fix}</b><small>{waiting.length - fix} need a plan, not money</small></div>
        <div><span>Asked for</span><b>{money(asked)}</b><small>{fundLeft != null ? `${money(fundLeft)} left in the fund` : "across everyone waiting"}</small></div>
        <div><span>Need spread</span><div className="rv-spark" aria-hidden>{bins.map((b, i) => <i key={i} style={{ height: `${(b / top) * 100}%` }} />)}</div><small>low need · high need</small></div>
      </div>
    );
  };

  /* What she needs, as toggles beside Who she is (Shayna, 1 Dec 2026: "we need ways to tuggle like that through categories"). */
  /* Pools (Shayna, 1 Dec 2026: "military student in need of gas thats one pool, military student rent"): every who × need pair with its count; tap one to open that pool. */
  const gridRow = grid ? (() => {
    const whos = [...new Set(waiting.flatMap((a) => whoOf(a)))].sort();
    const cats = CATS.filter((c) => waiting.some((a) => need[a.id]?.cat === c.key));
    const n = (w: string, c: string) => waiting.filter((a) => inAmt(a) && whoOf(a).includes(w) && need[a.id]?.cat === c).length;
    return (
      <div className="rv-grid">
        <div className="rv-amt">
          <b>Asking for</b>
          <label>$<input inputMode="numeric" placeholder="min" value={amtMin} onChange={(e) => { setAmtMin(e.target.value.replace(/[^0-9]/g, "")); setShown(40); }} /></label>
          <span>to</span>
          <label>$<input inputMode="numeric" placeholder="max" value={amtMax} onChange={(e) => { setAmtMax(e.target.value.replace(/[^0-9]/g, "")); setShown(40); }} /></label>
          {[50, 70, 100, 150, 250].map((v) => <button key={v} className={!amtMin && amtMax === String(v) ? "on" : ""} onClick={() => { setAmtMin(""); setAmtMax(String(v)); setShown(40); }}>${v} or less</button>)}
          {amtMin || amtMax ? <button onClick={() => { setAmtMin(""); setAmtMax(""); }}>Any amount</button> : null}
          <span className="tiny">{waiting.filter(inAmt).length} of {waiting.length} · asking ${waiting.filter(inAmt).reduce((t, a) => t + (askOf(a) || 0), 0).toLocaleString()} in all</span>
        </div>
        <p className="rv-grid-cap"><b>Pools: student × need.</b> Tap a number to open that pool.{who || cat ? <> Showing <b>{[who, CATS.find((c) => c.key === cat)?.label].filter(Boolean).join(" · ")}</b>. <button className="btn o sm" onClick={() => { setWho(""); setCat(""); setShown(40); }}>Show everyone</button></> : null}</p>
        <table>
        <thead><tr><th>Student</th>{cats.map((c) => <th key={c.key}>{c.label}</th>)}</tr></thead>
        <tbody>{whos.map((w) => (
          <tr key={w}><th>{w}</th>{cats.map((c) => { const k = n(w, c.key); return (
            <td key={c.key}>{k ? <button className={who === w && cat === c.key ? "on" : ""} onClick={() => { setWho(w); setCat(c.key); setShown(40); }}>{k}</button> : <span>·</span>}</td>
          ); })}</tr>
        ))}</tbody>
      </table></div>
    );
  })() : null;
  /* Where the money is going, by region: everyone already awarded this cycle plus who is ticked now. One region over 35% is flagged. */
  const spreadRow = (() => {
    const awarded = board.applications.filter((a) => a.status === "awarded");
    if (!awarded.length && !ticked.length) return null;
    const m = new Map<string, { aw: number; tk: number }>();
    awarded.forEach((a) => { const r = needOf(a)?.region || "Unknown"; const v = m.get(r) || { aw: 0, tk: 0 }; v.aw++; m.set(r, v); });
    ticked.forEach((a) => { const r = need[a.id]?.region || "Unknown"; const v = m.get(r) || { aw: 0, tk: 0 }; v.tk++; m.set(r, v); });
    const total = awarded.length + ticked.length;
    const rows = [...m.entries()].sort((x, y) => (y[1].aw + y[1].tk) - (x[1].aw + x[1].tk));
    const heavy = rows.filter(([, v]) => total >= 6 && (v.aw + v.tk) / total > 0.35).map(([r]) => r);
    return (
      <div className={`rv-spread${heavy.length ? " warn" : ""}`}>
        <b>Spread by region</b> <span className="tiny">(awarded so far + ticked now)</span>
        <div className="rv-spread-bars">{rows.map(([r, v]) => (
          <span key={r} className="rv-spread-item"><i style={{ width: `${Math.max(6, Math.round(((v.aw + v.tk) / total) * 100))}%` }} />{r} <b>{v.aw + v.tk}</b>{v.tk ? <em> ({v.tk} ticked)</em> : null}</span>
        ))}</div>
        {heavy.length ? <p className="tiny">⚠ {heavy.join(", ")} {heavy.length > 1 ? "have" : "has"} more than a third of the awards. Use "Tick the strongest, spread fairly", or untick a few there.</p> : null}
      </div>
    );
  })();
  const pileBanner = pile !== "all" && pile !== "ticked" && list.length > 0 && !busy ? (
        <div className="rv-banner">
          <b>{pile === "aino" ? `🚩 ${list.length} likely no. Read why on each one; untick anyone you want to keep.` : pile === "aifund" ? `✅ ${list.length} to fund: the grant fixes it. Check the bill, then approve.` : pile === "aicloser" ? `🔎 ${list.length} need a closer look. Each card says what to check.` : pile === "cyes" ? `The committee said yes to ${list.length}.` : pile === "cno" ? `The committee said no to ${list.length}.` : pile === "strong" ? `${list.length} ready: nothing missing and no flags.` : pile === "missing" ? `${list.length} not eligible or incomplete.` : `${list.length} need a person to look.`}</b>
          <span style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {pile === "strong" || pile === "cyes" ? <button className="btn p sm" onClick={() => whole("award")}>Approve all {list.length}…</button> : null}
            {pile === "missing" ? <button className="btn p sm" onClick={() => whole("more")}>Ask all {list.length} for what&rsquo;s missing…</button> : null}
            <button className="btn o sm" onClick={() => whole("no")}>Not this time for all {list.length}…</button>
          </span>
        </div>
      ) : null;

  return (
    <div className="rv-mass">
      <button className="btn o sm" onClick={() => back(changed)}>← {p.name}</button>
      <h1>{swipePool ? (swipePool === "yes" ? "♥ Possible" : swipePool === "maybe" ? "? Unsure" : "✕ No") : noFirst ? "🚩 Likely no, look first" : reviewedOnly ? "Reviewed, ready to decide" : "Review many at once"}</h1>
      <p className="sub">{focus ? `${list.length} in this pile. Each one still gets their own email.` : <>{waiting.length} waiting, sorted into piles by the automatic check. Decide a whole pile with one press, or tick students yourself. Each one still gets their own email.</>}
        {p.max_award_cents != null ? ` Most per student: ${money(p.max_award_cents)}.` : ""}{fundLeft != null ? ` Left in the fund: ${money(fundLeft)}.` : ""}</p>
      {focus ? null : <Hud />}
      {run ? <div className={`rv-banner ${run.failed.length ? "late" : ""}`}><b>{busy ? `Working: ${run.done} of ${run.total}…` : `Finished ${run.total}.`}</b>{run.failed.length ? <span>{run.failed.join(" · ")}</span> : <span>{busy ? "Keep this page open." : "Everyone was emailed."}</span>}</div> : null}

      {focus ? (<>
        {pileBanner}
        {gridRow}
        {spreadRow}
        <p className="rv-focusbar">
          <button className="btn o sm" onClick={() => setMany(list.map((a) => a.id), true)} disabled={!list.length}>Tick all {list.length}</button>
          <button className="btn o sm" onClick={() => setTick({})} disabled={!ticked.length}>Clear ticks</button>
          <span className="rv-top-n"><input className="ffield" inputMode="numeric" placeholder="20" value={topN} onChange={(e) => setTopN(e.target.value.replace(/\D/g, "").slice(0, 3))} aria-label="How many" /><button className="btn p sm" onClick={pickFair} disabled={!topN}>Tick the strongest, spread fairly</button></span>
          <button className="btn o sm" onClick={() => setFocus(false)}>Show all tools</button>
        </p>
      </>) : (<>
      <div className="rv-share">
        {!share ? <><span><b>Too many to read alone?</b> Share the unchecked ones out evenly across the committee. Each reviewer gets a short Quick check list, and their yes or no shows here.</span>
          <button className="btn o sm" disabled={sharing} onClick={() => split(false)}>Share out to the committee</button></> : (
          <><span><b>Shared out:</b> {share.length ? share.map((x) => `${x.name.split(" ")[0]} ${x.count}`).join(" · ") : "nothing left to share"}. Nobody has been told yet. The email says: &ldquo;You have N applications to check for the {p.name}. Each one takes less than a minute: read the short answers, tick what is true, and choose Yes, Not sure or No. You are not making the final decision; your answer helps EFF decide faster. Students are waiting on an answer, so please finish within 24 hours. Thank you for serving.&rdquo;</span>
          <button className="btn p sm" disabled={sharing || !share.length} onClick={() => split(true)}>Email them now</button></>
        )}
      </div>
      <div className="rv-console">
      <div className="rv-mbar">
        {(["all", "strong", "check", "missing"] as Pile[]).map((k) => (
          <button key={k} className={`rv-chip${pile === k ? " on" : ""}`} onClick={() => { setPile(k); setShown(40); }}>
            {k === "all" ? "Everyone" : k === "strong" ? "Ready" : k === "check" ? "Needs a person" : "Not eligible or incomplete"} <b>{counts[k as "all"]}</b>
          </button>
        ))}
        {(["cyes", "cno"] as Pile[]).map((k) => { const n = waiting.filter((a) => lean(a) === k).length; return n ? <button key={k} className={`rv-chip${pile === k ? " on" : ""}`} onClick={() => { setPile(k); setShown(40); }}>{k === "cyes" ? "Committee says yes" : "Committee says no"} <b>{n}</b></button> : null; })}
        {(["aifund", "aicloser", "aino"] as Pile[]).map((k) => { const n = waiting.filter((a) => a.ai_summary?.call === aiCall(k)).length; return n ? <button key={k} className={`rv-chip${k === "aino" ? " rv-nochip" : ""}${pile === k ? " on" : ""}`} onClick={() => { setPile(k); setShown(40); }}>{k === "aifund" ? "✅ Fund" : k === "aicloser" ? "🔎 Closer look" : "🚩 Likely no"} <b>{n}</b></button> : null; })}
        <button className={`rv-chip${pile === "ticked" ? " on" : ""}`} onClick={() => setPile("ticked")}>Ticked <b>{ticked.length}</b></button>
      </div>
      {pileBanner}
      {gridRow}
      {spreadRow}
      {(() => {
        const m = new Map<string, number>(); waiting.forEach((a) => whyOf(a).forEach((w) => m.set(w, (m.get(w) || 0) + 1)));
        if (!m.size) return null;
        return (
          <div className="rv-mbar rv-why">
            <span className="tiny"><b>🚩 Why flagged:</b></span>
            {[...m.entries()].sort((x, y) => y[1] - x[1]).map(([w, n]) => (
              <button key={w} className={`rv-chip rv-nochip${why === w ? " on" : ""}`} onClick={() => { setWhy(why === w ? "" : w); setPile("all"); setShown(40); }}>{w} <b>{n}</b></button>
            ))}
            {why ? <><button className="btn o sm" onClick={() => whole("no")}>Not this time for all {list.length}…</button><button className="btn o sm" onClick={() => setWhy("")}>Clear</button></> : null}
          </div>
        );
      })()}
      <div className="rv-mbar">
        <input className="ffield" style={{ flex: 2, minWidth: 180 }} type="search" placeholder="Search name, school, or anything they wrote" value={q} onChange={(e) => { setQ(e.target.value); setShown(40); }} />
        <span className="rv-top-n"><input className="ffield" inputMode="numeric" placeholder="7" value={topN} onChange={(e) => setTopN(e.target.value.replace(/\D/g, "").slice(0, 3))} aria-label="How many" /><button className="btn o sm" onClick={pickTop} disabled={!topN}>Tick the strongest</button><button className="btn p sm" onClick={pickFair} disabled={!topN} title="The strongest, taken one region at a time">Tick the strongest, spread fairly</button><button className="btn o sm" onClick={pickLow} disabled={!topN}>Tick the lowest</button></span>
        <select className="ffield" style={{ width: "auto" }} value={sort} onChange={(e) => setSort(e.target.value as "need")} aria-label="Order">
          <option value="need">Most need first</option><option value="ai">Suggested to fund first</option><option value="high">Highest score first</option><option value="low">Lowest score first</option><option value="old">Applied first</option><option value="cmte">Committee score first</option>
        </select>
        <button className="btn o sm" onClick={() => setMany(list.map((a) => a.id), true)} disabled={!list.length}>Tick all {list.length} here</button>
      </div>
      <div className="rv-mbar">
        <select className="ffield" style={{ width: "auto" }} value={cat} onChange={(e) => { setCat(e.target.value); setShown(40); }} aria-label="What it's for">
          <option value="">Every need</option>{CATS.map((c) => { const n = waiting.filter((a) => need[a.id]?.cat === c.key).length; return n ? <option key={c.key} value={c.key}>{c.label} ({n})</option> : null; })}
        </select>
        <select className="ffield" style={{ width: "auto" }} value={region} onChange={(e) => { setRegion(e.target.value); setShown(40); }} aria-label="Region">
          <option value="">Every region</option>{[...REGION_NAMES, "Other", "Unknown"].map((r) => { const n = waiting.filter((a) => need[a.id]?.region === r).length; return n ? <option key={r} value={r}>{r} ({n})</option> : null; })}
        </select>
        <select className="ffield" style={{ width: "auto", maxWidth: 260 }} value={school} onChange={(e) => { setSchool(e.target.value); setShown(40); }} aria-label="School">
          <option value="">Every school ({schools.length})</option>{schools.map(([k, n]) => <option key={k} value={k}>{k} ({n})</option>)}
        </select>
        <button className={`rv-chip${bmOnly ? " on" : ""}`} onClick={() => { setBmOnly(!bmOnly); setShown(40); }}>★ Bookmarked <b>{waiting.filter((a) => starred(a)).length}</b></button>
        <button className={`rv-chip${revFilter === "no" ? " on" : ""}`} onClick={() => { setRevFilter(revFilter === "no" ? "" : "no"); setShown(40); }}>Not reviewed yet <b>{waiting.filter((a) => !reviewed(a)).length}</b></button>
        <button className={`rv-chip${revFilter === "yes" ? " on" : ""}`} onClick={() => { setRevFilter(revFilter === "yes" ? "" : "yes"); setShown(40); }}>Reviewed <b>{waiting.filter((a) => reviewed(a)).length}</b></button>
        <button className={`rv-chip${urgentOnly ? " on" : ""}`} onClick={() => { setUrgentOnly(!urgentOnly); setShown(40); }}>Urgent <b>{waiting.filter((a) => need[a.id]?.urgent).length}</b></button>
        <button className={`rv-chip${hidePartial ? " on" : ""}`} onClick={() => { setHidePartial(!hidePartial); setShown(40); }} title="Hide requests where $500 won't clear the bill">Grant can fix it <b>{waiting.filter((a) => !need[a.id]?.partial).length}</b></button>
        {cat || region || school || urgentOnly || hidePartial ? <button className="btn o sm" onClick={() => { setCat(""); setRegion(""); setSchool(""); setUrgentOnly(false); setHidePartial(false); }}>Clear filters</button> : null}
        <button className="btn o sm" onClick={() => setTick({})} disabled={!ticked.length}>Clear</button>
        <button className="btn o sm" onClick={() => setFocus(true)}>Focus on this pile</button>
      </div>
      </div>
      </>)}

      {!list.length ? <p className="tiny">{waiting.length ? "Nobody in this pile." : "Nothing waiting. Thank you."}</p> : (
        <div className="rv-list">
          {list.slice(0, shown).map((a) => {
            const on = !!tick[a.id]; const open = openId === a.id; const k = kind(a);
            const story = longs.map((x) => (a.answers?.[x.key] ? String(a.answers[x.key]) : "")).filter(Boolean);
            return (
              <div key={a.id} className={`rv-mrow${on ? " on" : ""}${need[a.id]?.urgent ? " urgent" : ""}`} style={{ ["--need" as string]: `${Math.max(4, Math.min(100, need[a.id]?.score ?? 0))}%` }}>
                <label className="rv-mtick"><input type="checkbox" checked={on} onChange={(e) => setMany([a.id], e.target.checked)} aria-label={`Tick ${fullName(a)}`} /></label>
                <div className="rv-mbody">
                  <div className="rv-payhead">
                    <span><b>{fullName(a)}</b> <span className="tiny">{a.number}{a.school ? ` · ${a.school}` : ""}</span></span>
                    <span className="rv-tags">
                      <button className={`rv-star${starred(a) ? " on" : ""}`} onClick={() => star(a)} aria-pressed={starred(a)} title={starred(a) ? "Remove bookmark" : "Bookmark this application"}>{starred(a) ? "★ Bookmarked" : "☆ Bookmark"}</button>
                      {reviewed(a) ? <button className="rv-pill ok rv-revd" title="Take the reviewed mark off" onClick={() => mark([a.id], false)}>✓ Reviewed{reviewedBy(a) ? ` · ${reviewedBy(a)}` : ""}</button> : <button className="rv-revbtn" onClick={() => mark([a.id], true)}>Mark reviewed</button>}
                      {need[a.id] ? <span className={`rv-need${need[a.id].urgent ? " urgent" : ""}`}>{need[a.id].urgent ? "URGENT · " : ""}NEED {need[a.id].score}</span> : null}
                      {need[a.id]?.region && need[a.id].region !== "Unknown" ? <span className="rv-pill">{need[a.id].state} · {need[a.id].region}</span> : null}
                      {a.auto_score != null ? <span className="rv-pill ok">score {a.auto_score}</span> : null}
                      {a.score_count ? <span className="rv-pill">committee {a.score_avg}</span> : null}
                      {k !== "strong" ? <span className={`rv-pill ${k === "missing" ? "late" : "soon"}`}>⚑ {a.auto_flags?.length}</span> : null}
                      {a.requested_cents ? <span className="rv-pill">asks {money(a.requested_cents)}</span> : null}
                    </span>
                  </div>
                  <Answered a={a} />
                  {a.ai_summary?.sum ? (
                    <div className={`rv-ai ${a.ai_summary.call || ""}`}>
                      <p className="rv-aisum">{a.ai_summary.sum}</p>
                      {a.ai_summary.checks?.length ? <ul className="rv-aichk">{a.ai_summary.checks.map((c, i) => <li key={i}>{c}</li>)}</ul> : null}
                      <p className="rv-aicall"><b>{a.ai_summary.call === "fund" ? "Suggest: fund" : a.ai_summary.call === "not" ? "Suggest: not this time" : "Suggest: look closer"}</b>{a.ai_summary.fix === "part" ? " · $500 won't fully fix it" : a.ai_summary.fix === "no" ? " · $500 won't fix it" : ""}{a.ai_summary.why ? ` · ${a.ai_summary.why}` : ""}</p>
                    </div>
                  ) : null}
                  {need[a.id]?.reasons.length ? <p className={`rv-why${need[a.id].partial ? " part" : ""}`}>{need[a.id].reasons.join("  ·  ")}</p> : null}
                  {a.checks?.length ? <p className="tiny rv-cmte">Committee: {a.checks.map((c) => `${c.name.split(" ")[0]} ${c.verdict === "yes" ? "✓ yes" : c.verdict === "no" ? "✕ no" : "? not sure"}${c.note ? ` (${c.note})` : ""}`).join(" · ")}</p> : a.assigned_to ? <p className="tiny rv-cmte">With {a.assigned_to.split(" ")[0]} to check</p> : null}
                  {whoOf(a).length ? <p className="tiny rv-who-tags">{whoOf(a).join(" · ")}</p> : null}
                  {a.auto_flags?.length ? a.auto_flags.map((f) => <p key={f} className="tiny rv-flag">⚑ {f}</p>) : null}
                  <div className="rv-facts">{facts.map((x) => { const v = a.answers?.[x.key]; const s = Array.isArray(v) ? v.join(", ") : v == null || v === "" ? "" : String(v); return s ? <span key={x.key} title={x.label}><i>{x.label.length > 34 ? `${x.label.slice(0, 32)}…` : x.label}</i> {s}</span> : null; })}</div>
                  {story.length ? <p className={`rv-story${open ? " open" : ""}`}>{open ? story.join("\n\n") : `${story[0].slice(0, 260)}${story[0].length > 260 || story.length > 1 ? "…" : ""}`}</p> : null}
                  {starred(a) ? <textarea className="ffield rv-note" rows={1} placeholder="Your private note (only you see it)" value={noteOf(a)} onChange={(e) => setNotes((n) => ({ ...n, [a.id]: e.target.value }))} onBlur={(e) => { if (e.target.value !== (a.my_note || "")) saveNote(a, e.target.value); }} /> : null}
                  <div className="rv-rowact">
                    {story.join("").length > 260 || story.length > 1 ? <button className="rv-link" onClick={() => setOpenId(open ? null : a.id)}>{open ? "Show less" : "Read all of it"}</button> : null}
                    <button className="btn o sm rv-full" onClick={() => view(a)}>View full application →</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {list.length > shown ? <p><button className="btn o sm" onClick={() => setShown(shown + 40)}>Show 40 more ({list.length - shown} left)</button></p> : null}

      {ticked.length ? (
        <div className="rv-dock">
          <div className="rv-dock-in">
            <b>{ticked.length} ticked</b>
            {!mode ? (
              <span className="rv-btns">
                <button className="btn o sm" disabled={busy} onClick={() => { mark(ticked.map((a) => a.id), true); setTick({}); }}>Mark reviewed</button>
                <button className="btn p sm" disabled={busy} onClick={() => setMode("award")}>Award…</button>
                <button className="btn o sm" disabled={busy} onClick={() => setMode("no")}>Not this time…</button>
                <button className="btn o sm" disabled={busy} onClick={() => setMode("more")}>Ask for more…</button>
              </span>
            ) : (
              <div className="rv-dock-form">
                {mode === "award" ? <>
                  <input className="ffield" inputMode="decimal" placeholder="Dollars each (e.g. 100)" value={amount} onChange={(e) => setAmount(e.target.value)} />
                  <textarea className="ffield" rows={2} placeholder="Note they read with the award (optional)" value={awardNote} onChange={(e) => setAwardNote(e.target.value)} />
                  <p className="tiny">{ticked.length} × {money(cents)} = <b>{money(cents * ticked.length)}</b>{fundLeft != null ? ` · ${money(fundLeft)} left in the fund` : ""}{over ? " · That is more than the fund has. Untick some or lower the amount." : ""}</p>
                </> : mode === "no" ? <textarea className="ffield" rows={4} placeholder="The message every ticked student reads" value={noNote} onChange={(e) => setNoNote(e.target.value)} />
                  : <textarea className="ffield" rows={3} placeholder="What do you need from them? Every ticked student reads this." value={moreNote} onChange={(e) => setMoreNote(e.target.value)} />}
                <span className="rv-btns">
                  <button className="btn p sm" disabled={busy || over} onClick={go}>{mode === "award" ? `Award ${ticked.length}` : mode === "no" ? `Send to ${ticked.length}` : `Ask ${ticked.length}`}</button>
                  <button className="btn o sm" disabled={busy} onClick={() => setMode("")}>Back</button>
                </span>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
