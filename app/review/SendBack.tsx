"use client";
/* Send an application back to the student with a comment, and see her answer when it comes back
   (Shayna, 30 Nov 2026: "an option to send an application back when writing a comment and then it goes back in queue
   ... with their response"). Sending back is the same /api/review decide call as "Need more information": she is
   emailed the comment, answers it on REACH and sends it again; it then returns to the queue unreviewed. */
import { useState } from "react";
import type { App } from "./Review";

const MYEFF = "https://my.estherfundsfoundation.org";
const when = (s?: string | null) => (s ? new Date(s).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/New_York" }) : "");

export function Answered({ a }: { a: App }) {
  if (!a.resubmitted_at && !a.student_reply) return null;
  return (
    <div className="rv-answered">
      <p className="rv-anshead">↩ Sent back and answered{a.resubmitted_at ? ` · resent ${when(a.resubmitted_at)} ET` : ""}</p>
      {a.asked ? <p><b>EFF asked:</b> {a.asked}</p> : null}
      <p><b>Her answer:</b> {a.student_reply || <span className="tiny">She sent it again without writing an answer. Check her updated answers and files.</span>}</p>
    </div>
  );
}

export function SendBack({ a, pass, say, done }: { a: App; pass: string; say: (m: string, bad?: boolean) => void; done: () => void }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  async function go() {
    if (note.trim().length < 10) { say("Write what she needs to fix or send (10+ characters).", true); return; }
    setBusy(true);
    try {
      const r = await fetch(`${MYEFF}/api/review`, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pass, action: "decide", id: a.id, status: "more_info", note: note.trim(), amount: null }) });
      const d = await r.json(); if (!r.ok) throw new Error(d.error);
      say(d.emailed ? "Sent back. She was emailed your comment, and it returns to the queue when she answers." : "Sent back, but the email didn't send. EFF National will follow up.", !d.emailed);
      setOpen(false); setNote(""); done();
    } catch (e) { say(e instanceof Error ? e.message : "That didn't send.", true); }
    setBusy(false);
  }
  if (!open) return <button className="rv-backbtn" onClick={() => setOpen(true)}>↩ Send back with a comment</button>;
  return (
    <div className="rv-sendback">
      <textarea className="ffield" rows={3} autoFocus placeholder="What she needs to fix or send. She reads this word for word." value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="rv-btns">
        <button className="btn p sm" disabled={busy} onClick={go}>{busy ? "Sending…" : "Send back to her"}</button>
        <button className="btn o sm" disabled={busy} onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </div>
  );
}
