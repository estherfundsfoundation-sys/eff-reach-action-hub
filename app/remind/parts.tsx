"use client";

import { useCallback, useEffect, useState } from "react";
import { call, writePass, startCode, type Pass } from "../myreach/pass";

/* Pieces shared by Remind me and My Way: the email-and-code sign-in, and the comfort settings (bigger words, an
   easier reading font, more space, no motion). Comfort settings stay in this browser ("reach-comfort"). */

export function SignInBox({ onIn, fine }: { onIn: (p: Pass) => void; fine?: string }) {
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
    <form onSubmit={send} className="mw-form">
      <label className="mw-field">Your email<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@school.edu" /></label>
      <label className="mw-hp" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} /></label>
      {err ? <p className="mw-err" role="alert">{err}</p> : null}
      <div className="mw-acts"><button className="mw-btn" disabled={busy}>{busy ? "Sending…" : "Email me a code"}</button></div>
      <p className="mw-fine">{fine || "No password. This makes a free My REACH account. It is not an EFF membership."}</p>
    </form>
  ) : (
    <form onSubmit={verify} className="mw-form">
      <p className="mw-p">We sent a 6-digit code to <b>{email}</b>. It works for 15 minutes. Check spam if you don&rsquo;t see it.</p>
      <label className="mw-field">Code<input className="mw-code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required value={code} onChange={(e) => setCode(e.target.value)} /></label>
      {err ? <p className="mw-err" role="alert">{err}</p> : null}
      <div className="mw-acts"><button className="mw-btn" disabled={busy}>{busy ? "Checking…" : "Sign in"}</button><button type="button" className="mw-btn ghost" onClick={() => { setSession(null); setCode(""); }}>Use a different email</button></div>
    </form>
  );
}

export type Comfort = { size: "" | "lg" | "xl"; font: "" | "lexend"; space: boolean; calm: boolean };
const C0: Comfort = { size: "", font: "", space: false, calm: false };
const CSTORE = "reach-comfort";

export function useComfort() {
  const [c, setC] = useState<Comfort>(C0);
  useEffect(() => {
    try { const v = JSON.parse(localStorage.getItem(CSTORE) || "null"); if (v && typeof v === "object") setC({ ...C0, ...v }); } catch { /* keep the defaults */ }
  }, []);
  const set = useCallback((patch: Partial<Comfort>) => setC((old) => { const next = { ...old, ...patch }; try { localStorage.setItem(CSTORE, JSON.stringify(next)); } catch { /* private window */ } return next; }), []);
  const attrs = { "data-size": c.size || undefined, "data-font": c.font || undefined, "data-space": c.space ? "1" : undefined, "data-calm": c.calm ? "1" : undefined };
  return { c, set, attrs };
}

export function ComfortBar({ c, set }: { c: Comfort; set: (p: Partial<Comfort>) => void }) {
  const [open, setOpen] = useState(false);
  const any = c.size || c.font || c.space || c.calm;
  return (
    <div className="mw-comfort">
      <button type="button" className="mw-btn ghost small" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Close" : `Make this page easier on me${any ? " ✓" : ""}`}</button>
      {open ? (
        <div className="mw-comfortbox">
          <div className="mw-crow"><span>Words</span>
            <div className="mw-seg" role="group" aria-label="Size of the words">
              {([["", "Regular"], ["lg", "Bigger"], ["xl", "Biggest"]] as const).map(([k, l]) => <button key={k || "r"} type="button" aria-pressed={c.size === k} className={c.size === k ? "on" : ""} onClick={() => set({ size: k })}>{l}</button>)}
            </div>
          </div>
          <label className="mw-check"><input type="checkbox" checked={c.font === "lexend"} onChange={(e) => set({ font: e.target.checked ? "lexend" : "" })} /><span><b>Easier reading font</b><small>Lexend, a font made for reading fluency.</small></span></label>
          <label className="mw-check"><input type="checkbox" checked={c.space} onChange={(e) => set({ space: e.target.checked })} /><span><b>More space between lines and words</b></span></label>
          <label className="mw-check"><input type="checkbox" checked={c.calm} onChange={(e) => set({ calm: e.target.checked })} /><span><b>No motion</b><small>Nothing slides, pulses or fades.</small></span></label>
          <p className="mw-fine">These stay on this phone or computer. Nothing is sent.</p>
        </div>
      ) : null}
    </div>
  );
}
