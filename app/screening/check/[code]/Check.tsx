"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MYEFF } from "../../../myreach/pass";
import { SiteTop, SiteFoot } from "../../../myreach/ui";

/* Balance Screening check-in (Case Plan, 4 Dec 2026): "Did your hold lift?" in one tap, from the email REACH sends
   3 days before her deadline, the day after, and 30 days after her plan. No sign-in: the link's code is the key
   (eff_bal_check_public / eff_bal_check_answer, anon). Anything but "yes" goes back to a person at EFF. */
type Info = { kind: "before" | "after" | "d30"; first: string; school: string | null; case_no: string; deadline_on: string | null; answer: string | null; note: string | null; answered_at: string | null; letters: string[] };
const SUPABASE = "https://voljlrqyruluuqrfqwww.supabase.co";
const KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZvbGpscnF5cnVsdXVxcmZxd3d3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUyNTY2NTEsImV4cCI6MjEwMDgzMjY1MX0.O9Ini6y-jLZIyVClID9mslNwi4Ga33EieKGEhX0QSao";

async function call<T>(fn: string, body: Record<string, unknown>): Promise<T> {
  const r = await fetch(`${SUPABASE}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error((j && (j.message as string)) || "That didn't work. Try again.");
  return j as T;
}

const OPTS = [
  { v: "lifted", t: "Yes! My hold lifted or I'm registered", d: "That's the news we hoped for." },
  { v: "not_yet", t: "Not yet", d: "We'll look at your case again and send your next step." },
  { v: "school_said", t: "My school told me something", d: "Tell us what they said, and we'll help you read it." },
  { v: "stopped", t: "I don't think I can enroll", d: "A person from EFF will reach out. You're not facing this alone." },
];

export default function Check({ code }: { code: string }) {
  const [info, setInfo] = useState<Info | null | undefined>(undefined);
  const [pick, setPick] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { call<Info | null>("eff_bal_check_public", { p_code: code }).then(setInfo).catch(() => setInfo(null)); }, [code]);

  const send = async () => {
    setBusy(true); setErr("");
    try { setInfo(await call<Info>("eff_bal_check_answer", { p_code: code, p_answer: pick, p_note: note })); fetch(`${MYEFF}/api/email/flush`, { method: "POST" }).catch(() => null); }
    catch (e) { setErr(e instanceof Error ? e.message : "That didn't save."); }
    setBusy(false);
  };

  const q = info?.kind === "before" ? "Your deadline is close. Did your hold lift?" : info?.kind === "after" ? "Did you get registered?" : "How did it go?";
  return (
    <div className="sc">
      <SiteTop />
      <main className="bs-check">
        {info === undefined ? <p className="sc-small">Opening your check-in…</p> : info === null ? (
          <><h1>That link isn&rsquo;t working.</h1><p>Open your screening on REACH instead, and write to us there.</p><Link className="sc-btn" href="/screening">Open my screening</Link></>
        ) : info.answered_at ? (
          <>
            <small className="bs-count">{info.case_no}</small>
            <h1>Thank you{info.first ? `, ${info.first}` : ""}.</h1>
            <p>{info.answer === "lifted" ? "We're so glad. Keep going. If anything changes, write to us in your screening." : info.answer === "stopped" ? "A person from EFF will reach out. If you're struggling, call or text 988 any time." : "A person from EFF will look at your case again and write back in your screening."}</p>
            <Link className="sc-btn" href="/screening">Open my screening</Link>
          </>
        ) : (
          <>
            <small className="bs-count">{info.case_no}{info.school ? ` · ${info.school}` : ""}</small>
            <h1>{info.first ? `${info.first}, ` : ""}{q.charAt(0).toLowerCase() + q.slice(1)}</h1>
            <div className="sc-acts">{OPTS.map((o) => (
              <button key={o.v} className={`bs-opt${pick === o.v ? " on" : ""}`} onClick={() => setPick(o.v)}><b>{o.t}</b><span className="sc-small">{o.d}</span></button>
            ))}</div>
            {pick === "school_said" || pick === "not_yet" || pick === "stopped" ? (
              <label className="sc-field"><span>{pick === "school_said" ? "What did your school say?" : "Anything we should know? (optional)"}</span><textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} /></label>
            ) : null}
            {pick === "not_yet" && info.letters.length ? <p className="sc-small">Have you sent your letters yet? ({info.letters.join(", ")}). Open your screening to send them.</p> : null}
            <button className="sc-btn" disabled={!pick || busy || (pick === "school_said" && note.trim().length < 5)} onClick={send}>{busy ? "Sending…" : "Send"}</button>
            {err ? <p className="sc-small bs-warn">{err}</p> : null}
            <p className="sc-small">EFF teaches and navigates. Your school&rsquo;s financial aid office decides.</p>
          </>
        )}
      </main>
      <SiteFoot />
    </div>
  );
}
