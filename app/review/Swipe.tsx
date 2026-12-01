"use client";
/* Swipe (Shayna, 1 Dec 2026: "like tinder ... right for bookmark and possible and middle for unsure button and left for
   no, even if we swipe it doesnt email them ... once it lands in front of my face and ive clicked through it its been
   reviewed and it can be like now reviewing by eff staff and sends them an email").
   One student at a time. Right = Possible (also bookmarked), up = Unsure, left = No. Every swipe marks her reviewed by EFF
   staff (eff_review_swipe → eff_review_mark, which emails her once that it's being reviewed). A swipe never decides
   anything: when the stack is empty she opens a pool and decides it there. */
import { useEffect, useMemo, useRef, useState } from "react";
import { rpc } from "../scholarships/lib";
import type { App, Board } from "./Review";

const MYEFF = "https://my.estherfundsfoundation.org";
type V = "yes" | "maybe" | "no";
const name = (a: App) => [a.answers?.first_name, a.answers?.last_name].filter(Boolean).join(" ") || a.name || a.number;
const fmt = (v: unknown) => (Array.isArray(v) ? v.join(", ") : v == null || v === "" ? "" : String(v));

export function swipeCounts(apps: App[]) {
  const w = apps.filter((a) => ["submitted", "reviewing"].includes(a.status));
  return { left: w.filter((a) => !a.my_swipe).length, yes: w.filter((a) => a.my_swipe === "yes").length, maybe: w.filter((a) => a.my_swipe === "maybe").length, no: w.filter((a) => a.my_swipe === "no").length };
}

export default function Swipe({ pass, board, back, openPool, say }: { pass: string; board: Board; back: () => void; openPool: (v: V) => void; say: (m: string, bad?: boolean) => void }) {
  const p = board.program;
  const [done, setDone] = useState<Record<string, V>>({});
  const [hist, setHist] = useState<string[]>([]);
  const [fly, setFly] = useState<V | null>(null);
  const [dx, setDx] = useState(0); const [dy, setDy] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  const queue = useMemo(() => board.applications.filter((a) => ["submitted", "reviewing"].includes(a.status) && !a.my_swipe)
    .sort((x, y) => (x.submitted_at || "").localeCompare(y.submitted_at || "")), [board.applications]);
  const left = queue.filter((a) => !done[a.id]);
  const a = left[0];
  const base = swipeCounts(board.applications);
  const tally = { yes: base.yes, maybe: base.maybe, no: base.no };
  Object.values(done).forEach((v) => { tally[v] += 1; });

  const flushed = useRef(0);
  async function go(v: V) {
    if (!a || fly) return;
    setFly(v);
    const id = a.id;
    setTimeout(() => { setDone((d) => ({ ...d, [id]: v })); setHist((h) => [...h, id]); setFly(null); setDx(0); setDy(0); }, 220);
    try {
      await rpc("eff_review_swipe", { p_token: pass, p_id: id, p_verdict: v }, 0);
      if (Date.now() - flushed.current > 60000) { flushed.current = Date.now(); fetch(`${MYEFF}/api/email/flush`, { mode: "no-cors" }).catch(() => {}); }
    } catch (e) { say(e instanceof Error ? e.message : "That swipe didn't save.", true); }
  }
  const [marked, setMarked] = useState<Record<string, boolean>>({});
  async function markReviewed() {
    if (!a) return;
    try {
      await rpc("eff_review_mark", { p_token: pass, p_ids: [a.id], p_on: true }, 0);
      setMarked((m) => ({ ...m, [a.id]: true }));
      fetch(`${MYEFF}/api/email/flush`, { mode: "no-cors" }).catch(() => {});
      say(`${name(a)} was emailed that EFF staff is reviewing her request.`);
    } catch (e) { say(e instanceof Error ? e.message : "That didn't save.", true); }
  }
  async function undo() {
    const id = hist[hist.length - 1]; if (!id) return;
    setHist((h) => h.slice(0, -1)); setDone((d) => { const n = { ...d }; delete n[id]; return n; });
    try { await rpc("eff_review_swipe", { p_token: pass, p_id: id, p_verdict: null }, 0); } catch { /* the card is back either way */ }
  }
  async function file(key: string) {
    if (!a) return;
    try {
      const r = await fetch(`${MYEFF}/api/review`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pass, action: "file", id: a.id, key }) });
      const d = await r.json(); if (!r.ok) throw new Error(d.error);
      window.open(d.url, "_blank", "noopener");
    } catch (e) { say(e instanceof Error ? e.message : "That file couldn't open.", true); }
  }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT" || (e.target as HTMLElement)?.tagName === "TEXTAREA") return;
      if (e.key === "ArrowRight") go("yes"); else if (e.key === "ArrowLeft") go("no"); else if (e.key === "ArrowUp" || e.key === "ArrowDown") go("maybe");
      else if (e.key.toLowerCase() === "z") undo();
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });

  const Pools = () => (
    <div className="sw-pools">
      <button className="sw-pool yes" onClick={() => openPool("yes")}><b>♥ Possible</b><span>{tally.yes}</span></button>
      <button className="sw-pool maybe" onClick={() => openPool("maybe")}><b>? Unsure</b><span>{tally.maybe}</span></button>
      <button className="sw-pool no" onClick={() => openPool("no")}><b>✕ No</b><span>{tally.no}</span></button>
    </div>
  );

  if (!a) return (
    <div className="sw">
      <button className="btn o sm" onClick={back}>← {p.name}</button>
      <h1>You went through everyone.</h1>
      <p className="sub">Nobody was told a decision. Open a pool to decide it.</p>
      <Pools />
      {hist.length ? <p><button className="btn o sm" onClick={undo}>↶ Undo the last swipe</button></p> : null}
    </div>
  );

  const ans = a.answers || {};
  const story = ["what_happened", "school_impact", "anything_else"].map((k) => fmt(ans[k])).filter(Boolean);
  const facts: [string, string][] = ([["Asks", ans.amount ? `$${fmt(ans.amount)}` : ""], ["For", fmt(ans.category).split(" (")[0]], ["Due", fmt(ans.due_date)], ["Pay to", fmt(ans.vendor_name)], ["How", fmt(ans.pay_how)], ["Tried", fmt(ans.tried)]] as [string, string][]).filter(([, v]) => v);
  const tilt = fly === "yes" ? "translateX(120%) rotate(14deg)" : fly === "no" ? "translateX(-120%) rotate(-14deg)" : fly === "maybe" ? "translateY(-120%)" : `translate(${dx}px, ${dy}px) rotate(${dx / 20}deg)`;
  const hint = dx > 60 ? "yes" : dx < -60 ? "no" : dy < -60 ? "maybe" : "";

  return (
    <div className="sw">
      <div className="sw-top">
        <button className="btn o sm" onClick={back}>← {p.name}</button>
        <span className="sw-left">{left.length} left</span>
        <button className="btn o sm" onClick={undo} disabled={!hist.length}>↶ Undo</button>
      </div>
      <div className="sw-stage">
        <article className={`sw-card ${hint}`} style={{ transform: tilt, transition: fly || !start.current ? "transform .22s ease" : "none" }}
          onPointerDown={(e) => { if ((e.target as HTMLElement).closest("button")) return; start.current = { x: e.clientX, y: e.clientY }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => { if (!start.current) return; setDx(e.clientX - start.current.x); setDy(Math.min(0, e.clientY - start.current.y)); }}
          onPointerUp={() => { const s = start.current; start.current = null; if (!s) return; if (dx > 110) go("yes"); else if (dx < -110) go("no"); else if (dy < -110) go("maybe"); else { setDx(0); setDy(0); } }}>
          <span className="sw-stamp">{hint === "yes" ? "POSSIBLE" : hint === "no" ? "NO" : hint === "maybe" ? "UNSURE" : ""}</span>
          <h2>{name(a)}</h2>
          {a.reviewed_at || marked[a.id]
            ? <p className="sw-revd">✓ Reviewed by EFF staff · she was emailed</p>
            : <button className="btn o sm sw-revbtn" onClick={markReviewed}>✓ Reviewed by EFF staff (emails her)</button>}
          <p className="sw-sub">{[a.school || fmt(ans.school), fmt(ans.state)].filter(Boolean).join(" · ")}</p>
          <div className="sw-facts">{facts.map(([k, v]) => <span key={k}><i>{k}</i>{v}</span>)}</div>
          {a.ai_summary ? <p className={`sw-ai ${a.ai_summary.call || ""}`}>{a.ai_summary.sum}{a.ai_summary.why ? <b> · {a.ai_summary.why}</b> : null}</p> : null}
          {a.auto_flags?.length ? <p className="sw-flags">{a.auto_flags.map((f) => <span key={f}>⚑ {f}</span>)}</p> : null}
          <div className="sw-story">{story.map((s, i) => <p key={i}>{s}</p>)}</div>
          {a.documents.length ? <p className="sw-files">{a.documents.map((f) => <button key={f.key} className="btn o sm" onClick={() => file(f.key)}>📄 {p.documents.find((x) => x.key === f.key)?.label || f.name}</button>)}</p> : null}
        </article>
      </div>
      <div className="sw-btns">
        <button className="sw-b no" onClick={() => go("no")} aria-label="No">✕<small>No</small></button>
        <button className="sw-b maybe" onClick={() => go("maybe")} aria-label="Unsure">?<small>Unsure</small></button>
        <button className="sw-b yes" onClick={() => go("yes")} aria-label="Possible">♥<small>Possible</small></button>
      </div>
      <p className="tiny sw-help">Drag the card, tap a button, or use ← ↑ → on a keyboard. Each swipe tells her EFF staff is reviewing it. Nobody gets a decision.</p>
      <Pools />
    </div>
  );
}
