"use client";
/* Pick mode (Shayna, 2 Dec 2026: "since today we are selecting ppl i need a better way of selecting"; she chose
   "One at a time, Yes or Skip"). One student fills the screen with what she needs, the amount and the proof.
   Yes puts her in the picks at an amount; Skip moves on. A money meter counts the fund down and Yes is locked once
   the fund can't cover the next student. Nothing is sent, and nobody is told anything, until "Send awards" at the end,
   which uses the same /api/review "decide" call as every other screen (fund, most-per-student and never-your-own rules,
   and each student's own email). Picks are kept in this browser so a closed tab doesn't lose them. */
import { useEffect, useMemo, useRef, useState } from "react";
import type { App, Board } from "./Review";
import { needOf, catOf } from "./need";

const MYEFF = "https://my.estherfundsfoundation.org";
const HARD = /required document|not enrolled|not an undergraduate|duplicate/i;
const money = (c: number) => `$${(c / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
const name = (a: App) => [a.answers?.first_name, a.answers?.last_name].filter(Boolean).join(" ") || a.name || a.number;
const fmt = (v: unknown) => (Array.isArray(v) ? v.join(", ") : v == null || v === "" ? "" : String(v));
const KEY = (k: string) => `reach-review-picks:${k}`;
type Group = "all" | "small" | "bills";
const SMALL = /groceries|gas|phone|medical|books|childcare/;

export default function Pick({ pass, board, back, say, startPool }: { pass: string; board: Board; back: (changed: boolean) => void; say: (m: string, bad?: boolean) => void; startPool?: boolean }) {
  const p = board.program;
  const [picks, setPicks] = useState<Record<string, number>>({});   /* application id -> cents */
  const [skipped, setSkipped] = useState<Record<string, boolean>>({});
  const [hist, setHist] = useState<string[]>([]);
  const [gone, setGone] = useState<Record<string, boolean>>({});
  const [group, setGroup] = useState<Group>("all");
  const [sort, setSort] = useState<"need" | "small">("need");
  const [flagged, setFlagged] = useState(false);
  const [amtBy, setAmtBy] = useState<Record<string, string>>({});
  const [review, setReview] = useState(false);
  const [note, setNote] = useState("");
  const [run, setRun] = useState<{ done: number; total: number; failed: string[] } | null>(null);
  const [sent, setSent] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [poolAmt, setPoolAmt] = useState("75");
  const [open, setOpen] = useState<string | null>(null);
  const [poolOnly, setPoolOnly] = useState(false);   /* swipe only the starred pool, each at the pool amount */

  useEffect(() => { try { const v = localStorage.getItem(KEY(p.key)); if (v) setPicks(JSON.parse(v)); } catch { /* private window */ } setLoaded(true); }, [p.key]);
  useEffect(() => { if (loaded) { try { localStorage.setItem(KEY(p.key), JSON.stringify(picks)); } catch { /* private window */ } } }, [picks, loaded, p.key]);

  const waiting = useMemo(() => board.applications.filter((a) => ["submitted", "reviewing"].includes(a.status) && !gone[a.id]), [board.applications, gone]);
  const byId = useMemo(() => Object.fromEntries(waiting.map((a) => [a.id, a])) as Record<string, App>, [waiting]);
  const need = useMemo(() => Object.fromEntries(waiting.map((a) => [a.id, needOf(a)])), [waiting]);
  const askOf = (a: App) => { if (a.requested_cents) return a.requested_cents; const v = Number(String(a.answers?.amount ?? "").replace(/[^0-9.]/g, "")); return Number.isFinite(v) && v > 0 ? Math.round(v * 100) : 0; };
  /* What she'd get: her ask, never more than the amount printed beside what she chose, never more than the program's most. */
  const capOf = (a: App) => { const m = String(a.answers?.category ?? "").match(/up to \$(\d+)/i); const c = m ? Number(m[1]) * 100 : Infinity; return Math.min(c, p.max_award_cents ?? Infinity); };
  const giveOf = (a: App) => { const ask = askOf(a); const cap = capOf(a); const v = ask ? Math.min(ask, cap) : cap; return Number.isFinite(v) ? v : 0; };

  const pickedIds = Object.keys(picks).filter((id) => byId[id]);
  const total = pickedIds.reduce((s, id) => s + picks[id], 0);
  const fund = p.fund_left_cents != null ? p.fund_left_cents - sent : null;
  const left = fund != null ? fund - total : null;

  const queue = useMemo(() => waiting
    .filter((a) => !(a.id in picks) && !skipped[a.id])
    .filter((a) => (poolOnly ? !!a.shortlist : flagged ? !a.auto_flags?.some((f) => HARD.test(f)) : !a.auto_flags?.length))
    .filter((a) => { if (poolOnly) return true; const c = catOf(a)?.key || ""; return group === "all" || (group === "small" ? SMALL.test(c) : !SMALL.test(c)); })
    .sort((x, y) => (sort === "small" ? giveOf(x) - giveOf(y) : 0) || (need[y.id]?.score ?? 0) - (need[x.id]?.score ?? 0) || (x.submitted_at || "").localeCompare(y.submitted_at || "")),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [waiting, picks, skipped, flagged, group, sort, need, poolOnly]);
  const a = queue[0];
  const poolGive = (x: App) => Math.min(Math.round((Number(poolAmt) || 0) * 100), capOf(x));
  const amt = a ? amtBy[a.id] ?? String((poolOnly ? poolGive(a) : giveOf(a)) / 100) : "";
  const setAmt = (v: string) => { if (a) setAmtBy((m) => ({ ...m, [a.id]: v })); };
  const cents = Math.round((Number(amt) || 0) * 100);
  const tooMuch = a ? cents > capOf(a) : false;
  const noRoom = left != null && cents > left;

  /* The pool (2 Dec 2026, Shayna: "put them in a pool give me a button to approve then they will be emailed"): the students
     National starred for this round. One tap puts them all in the picks at one amount and opens the list. */
  const pool = waiting.filter((x) => x.shortlist);
  const poolCents = Math.round((Number(poolAmt) || 0) * 100);
  function openPool() {
    if (poolCents <= 0) return;
    setPicks((m) => { const n = { ...m }; for (const x of pool) n[x.id] = Math.min(poolCents, capOf(x) || poolCents); return n; });
    if (!note.trim()) setNote(`We received far more requests than our fund could cover, and we wanted to help as many students as we could. Your grant is ${money(poolCents)}. It is a gift, not a loan.`);
    setReview(true);
  }

  function swipePool() {
    if (poolCents <= 0) return;
    if (!note.trim()) setNote(`We received far more requests than our fund could cover, and we wanted to help as many students as we could. Your grant is ${money(poolCents)}. It is a gift, not a loan.`);
    setPoolOnly(true);
  }
  const poolOpened = useRef(false);
  useEffect(() => {
    if (!startPool || poolOpened.current || !loaded || !pool.length) return;
    poolOpened.current = true; swipePool();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startPool, loaded, pool.length]);

  function yes() { if (!a || cents <= 0 || tooMuch || noRoom) return; setPicks((m) => ({ ...m, [a.id]: cents })); setHist((h) => [...h, a.id]); }
  function skip() { if (!a) return; setSkipped((m) => ({ ...m, [a.id]: true })); setHist((h) => [...h, a.id]); }
  function undo() {
    const id = hist[hist.length - 1]; if (!id) return;
    setHist((h) => h.slice(0, -1));
    setPicks((m) => { const n = { ...m }; delete n[id]; return n; });
    setSkipped((m) => { const n = { ...m }; delete n[id]; return n; });
  }
  async function file(key: string, of?: App) {
    const a = of || queue[0];
    if (!a) return;
    try {
      const r = await fetch(`${MYEFF}/api/review`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pass, action: "file", id: a.id, key }) });
      const d = await r.json(); if (!r.ok) throw new Error(d.error);
      window.open(d.url, "_blank", "noopener");
    } catch (e) { say(e instanceof Error ? e.message : "That file couldn't open.", true); }
  }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = (e.target as HTMLElement)?.tagName; if (t === "INPUT" || t === "TEXTAREA" || t === "SELECT" || review) return;
      if (e.key === "ArrowRight") yes(); else if (e.key === "ArrowLeft") skip(); else if (e.key.toLowerCase() === "z") undo();
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });

  async function send() {
    const who = pickedIds.map((id) => byId[id]);
    if (!who.length) return;
    if (!window.confirm(`Award ${money(total)} to ${who.length} student${who.length === 1 ? "" : "s"}? Each one is emailed now.`)) return;
    const failed: string[] = []; let ok = 0;
    setRun({ done: 0, total: who.length, failed });
    for (let i = 0; i < who.length; i++) {
      const s = who[i]; const c = picks[s.id];
      try {
        const r = await fetch(`${MYEFF}/api/review`, { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pass, action: "decide", id: s.id, status: "awarded", note: note.trim() || null, amount: c / 100 }) });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "didn't save");
        ok += c;
        setGone((g) => ({ ...g, [s.id]: true }));
        setPicks((m) => { const n = { ...m }; delete n[s.id]; return n; });
        if (!d.emailed) failed.push(`${name(s)}: saved, but the email didn't send`);
      } catch (e) { failed.push(`${name(s)}: ${e instanceof Error ? e.message : "didn't save"}`); }
      setRun({ done: i + 1, total: who.length, failed: [...failed] });
    }
    setSent((x) => x + ok); setReview(false);
    say(failed.length ? `Done, with ${failed.length} to look at.` : `Done. ${who.length} student${who.length === 1 ? " was" : "s were"} awarded and emailed.`, failed.length > 0);
  }
  const busy = !!run && run.done < run.total;

  const meter = (
    <div className="pk-meter">
      <div><span>Picked</span><b>{pickedIds.length}</b></div>
      <div><span>Their total</span><b>{money(total)}</b></div>
      <div className={left != null && left < 10000 ? "low" : ""}><span>Left to give</span><b>{left != null ? money(Math.max(0, left)) : "no limit set"}</b></div>
      {fund != null && fund > 0 ? <i style={{ width: `${Math.min(100, Math.round((total / fund) * 100))}%` }} /> : null}
    </div>
  );

  if (review) return (
    <div className="sw pk">
      <div className="sw-top"><button className="btn o sm" onClick={() => setReview(false)} disabled={busy}>← Keep picking</button><span className="sw-left">Your picks</span><span /></div>
      {meter}
      {run ? <p className="tiny">{busy ? `Sending ${run.done} of ${run.total}…` : null}{run.failed.map((f) => <span key={f} style={{ display: "block", color: "#b3123a" }}>{f}</span>)}</p> : null}
      {!pickedIds.length ? <p className="sub">No one is picked yet.</p> : (
        <ul className="pk-list">
          {pickedIds.map((id) => { const s = byId[id]; return (
            <li key={id}>
              <div><b>{name(s)}</b><span>{[fmt(s.answers?.category).split(" (")[0], s.school || fmt(s.answers?.school)].filter(Boolean).join(" · ")}</span></div>
              <em>{money(picks[id])}</em>
              <button className="btn o sm" onClick={() => setOpen(open === id ? null : id)} aria-expanded={open === id}>{open === id ? "Close" : "View"}</button>
              <button className="btn o sm" disabled={busy} onClick={() => setPicks((m) => { const n = { ...m }; delete n[id]; return n; })} aria-label={`Take ${name(s)} off`}>Remove</button>
              {open === id ? (
                <div className="pk-open">
                  <div className="sw-facts">{([["Asks", askOf(s) ? money(askOf(s)) : ""], ["For", fmt(s.answers?.category).split(" (")[0]], ["Owes in all", s.answers?.bill_total ? `$${fmt(s.answers?.bill_total)}` : ""], ["Lives", fmt(s.answers?.living)], ["Tried", fmt(s.answers?.tried)]] as [string, string][]).filter(([, v]) => v).map(([k, v]) => <span key={k}><i>{k}</i>{v}</span>)}</div>
                  {need[id]?.reasons.length ? <p className="pk-why">{need[id].reasons.map((r) => <span key={r}>{r}</span>)}</p> : null}
                  <div className="sw-story">{["what_happened", "school_impact", "anything_else"].map((k) => fmt(s.answers?.[k])).filter(Boolean).map((t, i) => <p key={i}>{t}</p>)}</div>
                  {s.documents.length ? <p className="sw-files">{s.documents.map((f) => <button key={f.key} className="btn o sm" onClick={() => file(f.key, s)}>📄 {p.documents.find((x) => x.key === f.key)?.label || f.name}</button>)}</p> : null}
                </div>
              ) : null}
            </li>
          ); })}
        </ul>
      )}
      <label className="pk-note"><span>A note every picked student reads (optional)</span><textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Leave blank to send the usual award email." /></label>
      <button className="btn p sw-go" disabled={busy || !pickedIds.length || (left != null && left < 0)} onClick={send}>{busy ? "Sending…" : `Approve and email ${pickedIds.length} student${pickedIds.length === 1 ? "" : "s"} (${money(total)})`}</button>
      <p className="tiny sw-help">Each student gets their own award email{p.kind === "emergency" ? " with the button to accept and say who to pay" : ""}. Nothing has been sent yet.</p>
    </div>
  );

  const ans = a?.answers || {};
  const n = a ? need[a.id] : null;
  const story = a ? ["what_happened", "school_impact", "anything_else"].map((k) => fmt(ans[k])).filter(Boolean) : [];
  const how = fmt(ans.send_how) || (fmt(ans.zelle_name) ? "Zelle" : fmt(ans.pay_how));
  const facts: [string, string][] = a ? ([["Asks", askOf(a) ? money(askOf(a)) : ""], ["For", fmt(ans.category).split(" (")[0]], ["Owes in all", ans.bill_total ? `$${fmt(ans.bill_total)}` : ""], ["Due", fmt(ans.due_date)], ["Pay to", fmt(ans.vendor_name)], ["How", how], ["Lives", fmt(ans.living)], ["Tried", fmt(ans.tried)]] as [string, string][]).filter(([, v]) => v) : [];

  return (
    <div className="sw pk">
      <div className="sw-top">
        <button className="btn o sm" onClick={() => back(sent > 0)}>← {p.name}</button>
        <span className="sw-left">{queue.length} to look at</span>
        <button className="btn o sm" onClick={undo} disabled={!hist.length}>↶ Undo</button>
      </div>
      {meter}
      {pool.length ? (
        <div className="pk-pool">
          <div><b>Your pool: {pool.length} student{pool.length === 1 ? "" : "s"}</b><span>{poolOnly ? "You are swiping only the pool. Yes adds them at this amount. No leaves them out, with no email." : "Starred for this round. Swipe them one at a time, or approve them all as a list."}</span></div>
          <label><span>Each gets</span><b>$</b><input inputMode="decimal" value={poolAmt} onChange={(e) => setPoolAmt(e.target.value.replace(/[^0-9.]/g, ""))} aria-label="Amount each student in the pool gets" /></label>
          <span className="pk-poolbtns">
            {poolOnly ? <button className="btn o" onClick={() => setPoolOnly(false)}>Leave the pool</button> : <button className="btn p" onClick={swipePool} disabled={poolCents <= 0}>Swipe my pool →</button>}
            <button className="btn o" onClick={openPool} disabled={poolCents <= 0}>Approve all as a list</button>
          </span>
        </div>
      ) : null}
      <div className="pk-filters" style={poolOnly ? { display: "none" } : undefined}>
        <select value={group} onChange={(e) => setGroup(e.target.value as Group)} aria-label="Which requests">
          <option value="all">Every kind of request</option><option value="small">Groceries, gas and small bills</option><option value="bills">Holds, rent and utilities</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value as "need" | "small")} aria-label="Order">
          <option value="need">Highest need first</option><option value="small">Smallest amount first</option>
        </select>
        <label><input type="checkbox" checked={flagged} onChange={(e) => setFlagged(e.target.checked)} /> Include flagged</label>
      </div>
      {!a ? (
        <div className="sw-card" style={{ cursor: "default" }}>
          <h2>{pickedIds.length ? "That's everyone in this group." : "Nobody left in this group."}</h2>
          <p className="sw-sub">Change the group above, or review your picks.</p>
        </div>
      ) : (
        <div className="sw-stage">
          <article className="sw-card" style={{ cursor: "default", userSelect: "text" }}>
            <h2>{name(a)}</h2>
            <p className="sw-sub">{[a.school || fmt(ans.school), fmt(ans.state), fmt(ans.classification)].filter(Boolean).join(" · ")}</p>
            <div className="sw-facts">{facts.map(([k, v]) => <span key={k}><i>{k}</i>{v}</span>)}</div>
            {n?.reasons.length ? <p className="pk-why">{n.reasons.map((r) => <span key={r}>{r}</span>)}</p> : null}
            {a.ai_summary ? <p className={`sw-ai ${a.ai_summary.call || ""}`}>{a.ai_summary.sum}{a.ai_summary.why ? <b> · {a.ai_summary.why}</b> : null}</p> : null}
            {a.auto_flags?.length ? <p className="sw-flags">{a.auto_flags.map((f) => <span key={f}>⚑ {f}</span>)}</p> : null}
            <div className="sw-story">{story.map((s, i) => <p key={i}>{s}</p>)}</div>
            {a.documents.length ? <p className="sw-files">{a.documents.map((f) => <button key={f.key} className="btn o sm" onClick={() => file(f.key)}>📄 {p.documents.find((x) => x.key === f.key)?.label || f.name}</button>)}</p> : null}
          </article>
        </div>
      )}
      {a ? (
        <>
          <div className="pk-amt">
            <label><span>Award</span><b>$</b><input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^0-9.]/g, ""))} aria-label="Award amount in dollars" /></label>
            <small className={tooMuch || noRoom ? "bad" : ""}>{tooMuch ? `The most for this kind of request is ${money(capOf(a))}.` : noRoom ? `Only ${money(Math.max(0, left || 0))} is left to give.` : askOf(a) ? `She asked for ${money(askOf(a))}.` : "No amount on her request."}</small>
          </div>
          <div className="sw-btns">
            <button className="sw-b no" onClick={skip} aria-label="Skip">→<small>{poolOnly ? "No" : "Skip"}</small></button>
            <button className="sw-b yes" onClick={yes} disabled={cents <= 0 || tooMuch || noRoom} aria-label="Yes, fund">✓<small>Yes</small></button>
          </div>
        </>
      ) : null}
      <button className="btn p sw-go" disabled={!pickedIds.length} onClick={() => setReview(true)}>{pickedIds.length ? `Review my ${pickedIds.length} pick${pickedIds.length === 1 ? "" : "s"} and send →` : "Pick someone to start"}</button>
      <p className="tiny sw-help">Yes adds her to your picks. Skip leaves her waiting, with no email. Nobody is told anything until you press Send. On a keyboard: → Yes, ← Skip, Z undo.</p>
    </div>
  );
}
