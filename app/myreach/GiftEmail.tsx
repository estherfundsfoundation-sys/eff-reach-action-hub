"use client";

import { useState } from "react";
import { call, personalEmailProblem, readPass, type App } from "./pass";

/* An application sent before we asked for it: the personal email a gift card goes to. Answered here, never by email. */
export const needsGiftEmail = (a: App) => a.program === "emergency-grant" && ["submitted", "reviewing"].includes(a.status) && !String(a.answers?.giftcard_email ?? "").trim();

export default function GiftEmail({ a, onDone }: { a: App; onDone: (x: App) => void }) {
  const [v, setV] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  if (!needsGiftEmail(a)) return null;
  async function save() {
    const bad = personalEmailProblem(v); if (bad) { setErr(bad); return; }
    const p = readPass(); if (!p) return;
    setBusy(true); setErr("");
    try { onDone(await call<App>("eff_reach_giftcard_email", { p_token: p.token, p_id: a.id, p_email: v.trim() })); }
    catch (e) { setErr(e instanceof Error ? e.message : "That didn't save. Try again."); }
    setBusy(false);
  }
  return (
    <form className="sc-note gm" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <label className="sc-field" style={{ color: "var(--i)" }}>
        <span style={{ fontWeight: 700 }}>Which personal email should your gift card go to?</span>
        <span className="sc-small" style={{ fontWeight: 400 }}>Only if you&rsquo;re selected. Use Gmail or Yahoo, not your school email. It comes from Tremendous.</span>
        <input type="email" inputMode="email" autoComplete="email" placeholder="name@gmail.com" value={v} onChange={(e) => setV(e.target.value)} />
      </label>
      {err ? <p className="sc-small" role="alert" style={{ color: "#b3123a", fontWeight: 600, margin: "6px 0 0" }}>{err}</p> : null}
      <button className="sc-btn sm" style={{ marginTop: 10 }} disabled={busy}>{busy ? "Saving…" : "Save my email"}</button>
    </form>
  );
}
