"use client";

import { useEffect, useState } from "react";
import { MYEFF, readPass } from "../myreach/pass";

/* My week (31 Dec 2026): REACH's personal coach. MyEFF's /api/reach/ai/coach reads her Apply With Me list,
   essay bank and research picks and plans 3 to 6 small things for this week, each opening the screen that
   does it. The saved plan loads by itself (free); a new one is made only when she asks or her list changed.
   Ticks stay on her phone (localStorage reach-coach-done). */

type Step = { day: string; task: string; why: string; minutes: number; screen: "profile" | "essays" | "matches" | "kit" | "tracker"; app_id: string | null };
type Plan = { headline: string; cheer: string; week: Step[]; due: Array<{ id: string; title: string; deadline: string; days: number }>; created_at?: string; stale?: boolean; note?: string; none?: boolean; error?: string };

const KEY = "reach-coach-done";
const keyOf = (p: Plan, s: Step) => `${p.created_at || ""}|${s.task}`;

export function Coach({ go }: { go: (v: Step["screen"], id?: string) => void }) {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try { setDone(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { /* fresh */ }
    call(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function call(peek: boolean, refresh = false) {
    const p = readPass();
    if (!p) return;
    if (!peek) { setBusy(true); setErr(""); }
    try {
      const r = await fetch(`${MYEFF}/api/reach/ai/coach`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pass: p.token, peek, refresh }) });
      const j = (await r.json().catch(() => ({}))) as Plan;
      if (!r.ok) throw new Error(j.error || "Your plan didn't finish. Try again in a minute.");
      if (!j.none) setPlan(j);
    } catch (e) { if (!peek) setErr(e instanceof Error ? e.message : "Your plan didn't finish. Try again in a minute."); }
    if (!peek) setBusy(false);
  }

  function tick(k: string) {
    const next = { ...done, [k]: !done[k] };
    setDone(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode */ }
  }

  const left = plan ? plan.week.filter((s) => !done[keyOf(plan, s)]).length : 0;
  return (
    <section className="aw-coach" aria-live="polite">
      <div className="aw-coach-head">
        <span className="aw-ai-tag">REACH</span>
        <h2>My week</h2>
        {!plan ? <p>REACH looks at your list, your deadlines and your essays and plans a few small steps for this week, so you always know what to do next.</p> : <p>{plan.headline}</p>}
        {!plan && !busy ? <button type="button" className="sc-btn coral" onClick={() => call(false)}>Plan my week</button> : null}
      </div>
      {busy ? <div className="aw-ai-wait"><span className="aw-ai-dot" aria-hidden /> Looking at your list and your deadlines…</div> : null}
      {err ? <p className="aw-err">{err}</p> : null}
      {plan && !busy ? (
        <>
          {plan.due?.length ? (
            <div className="aw-coach-due">{plan.due.map((d) => (
              <button key={d.id} type="button" className={d.days <= 3 ? "hot" : ""} onClick={() => go("kit", d.id)}>
                <b>{d.days === 0 ? "Due today" : d.days === 1 ? "Due tomorrow" : `${d.days} days`}</b><span>{d.title}</span>
              </button>
            ))}</div>
          ) : null}
          <ol className="aw-coach-list">
            {plan.week.map((s) => {
              const k = keyOf(plan, s);
              return (
                <li key={k} className={done[k] ? "done" : ""}>
                  <button type="button" className="aw-coach-check" aria-pressed={Boolean(done[k])} aria-label={done[k] ? "Mark not done" : "Mark done"} onClick={() => tick(k)}>{done[k] ? "✓" : ""}</button>
                  <div>
                    <span className="aw-coach-day">{s.day} · about {s.minutes} min</span>
                    <b>{s.task}</b>
                    <p className="sc-small">{s.why}</p>
                  </div>
                  <button type="button" className="sc-btn sm" onClick={() => go(s.screen, s.app_id || undefined)}>Do it</button>
                </li>
              );
            })}
          </ol>
          <p className="aw-coach-cheer">{left === 0 ? "You did everything on this week's plan. That's how scholarships get won." : plan.cheer}</p>
          <p className="sc-small">{plan.stale ? "Your list changed since this plan. " : ""}{plan.note ? `${plan.note} ` : ""}<button type="button" className="aw-link" onClick={() => call(false, true)}>{plan.stale ? "Update my plan" : "Make a new plan"}</button></p>
        </>
      ) : null}
    </section>
  );
}
