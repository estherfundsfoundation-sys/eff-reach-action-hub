"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { blockedPick, personalEmailProblem, shown, type App, type Program, type Question } from "../../myreach/pass";
import NoBox from "./NoBox";
import { MustNo, filled, labelFor } from "./Wizard";

/* When EFF asks a student for something, this is the whole screen (31 Dec 2026, Shayna: "they should not be emailing,
   it should be like a portal"): what EFF asked, photos or files (as many as they need, picked at once), a typed answer,
   and Send. The files use their own keys (more1 to more12), so a full list of upload slots never stops anyone. An
   earlier applicant who never saw a question we ask now gets it here too, because Send checks for it. */

const KEYS = Array.from({ length: 12 }, (_, i) => `more${i + 1}`);
const ACCEPT = ".pdf,.jpg,.jpeg,.png,.heic,.heif,.webp,.doc,.docx,application/pdf,image/*";
type Row = { id: number; name: string; state: "up" | "ok" | "bad"; key: string; file?: File; err?: string };

/* The files added since EFF last asked. */
export function addedSince(app: App) {
  const asked = [...(app.events || [])].filter((e) => e.kind === "more_info").map((e) => e.at).sort().pop() || "";
  return (app.documents || []).filter((d) => !asked || d.at > asked);
}

export default function Answer({ prog, app, answers, field, reply, setReply, attach, removeDoc, send, sending, err, onWhole }: {
  prog: Program; app: App; answers: Record<string, unknown>; field: (q: Question) => ReactNode;
  reply: string; setReply: (s: string) => void; attach: (key: string, file: File) => Promise<void>; removeDoc: (key: string) => Promise<void>;
  send: () => void; sending: boolean; err: string; onWhole: () => void;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [warn, setWarn] = useState("");
  const used = useRef<Set<string>>(new Set());
  const n = useRef(0);
  const added = addedSince(app);
  const uploading = rows.some((r) => r.state === "up");

  async function put(row: Row, file: File) {
    const now: Row = { ...row, state: "up", err: undefined };
    setRows((all) => [...all.filter((r) => r.id !== row.id), now].sort((a, b) => a.id - b.id));
    try { await attach(row.key, file); setRows((all) => all.map((r) => (r.id === row.id ? { ...r, state: "ok", file: undefined } : r))); }
    catch (e) { used.current.delete(row.key); setRows((all) => all.map((r) => (r.id === row.id ? { ...r, state: "bad", file, err: e instanceof Error ? e.message : "That one didn't upload." } : r))); }
  }
  function nextKey() {
    const k = KEYS.find((x) => !used.current.has(x) && !(app.documents || []).some((d) => d.key === x));
    if (k) used.current.add(k);
    return k;
  }
  async function pick(list: FileList | null) {
    setWarn("");
    for (const file of Array.from(list || [])) {
      const key = nextKey();
      if (!key) { setWarn("That's the most files one answer can hold. Send these, and tell us in your answer if there's more."); return; }
      n.current += 1;
      await put({ id: n.current, name: file.name, state: "up", key }, file);
    }
  }
  async function again(r: Row) { const key = nextKey(); if (r.file && key) await put({ ...r, key }, r.file); }

  /* Questions Send will check for that this application never answered. Once one shows, it stays while it's being typed. */
  const kept = useRef<Set<string>>(new Set());
  const asks = (prog.questions || []).filter((q) => shown(q, answers) && (q.required || q.must));
  asks.forEach((q) => { if (!filled(q, answers[q.key])) kept.current.add(q.key); });
  const extra = asks.filter((q) => kept.current.has(q.key));
  const stop = extra.find((q) => (q.must && filled(q, answers[q.key]) && String(answers[q.key]) !== q.must) || blockedPick(q, answers[q.key]));

  function go() {
    setWarn("");
    if (uploading) { setWarn("Give your files a moment to finish uploading."); return; }
    if (!added.length && reply.trim().length < 2) { setWarn("Add a photo or file, or type your answer, then press Send."); return; }
    const miss = extra.filter((q) => !filled(q, answers[q.key]));
    if (miss.length) { setWarn(`Please answer ${miss.length === 1 ? "this one" : "these"} too: ${miss.map((q) => labelFor(q, answers.category).replace(/\?$/, "")).join("; ")}.`); return; }
    const mail = extra.find((q) => q.personal && personalEmailProblem(answers[q.key]));
    if (mail) { setWarn(personalEmailProblem(answers[mail.key])); return; }
    if (stop) return;
    send();
  }

  const kept0 = (app.documents || []).filter((d) => !added.some((x) => x.key === d.key));
  return (
    <section className="an" aria-label="Answer EFF">
      <span className="sc-due hot">EFF needs something from you</span>
      <h1>Answer EFF</h1>
      <p className="sc-by">{prog.name} · {app.number}</p>

      <div className="an-ask"><b>EFF asked</b><p>{app.more_info}</p></div>

      <div className="sc-step">
        <h2>Add your photos or files</h2>
        <p className="sc-small" style={{ marginTop: 0 }}>Screenshots are fine. You can pick more than one at a time. Never upload your Social Security card or bank details.</p>
        <label className="sc-btn an-pick">
          {uploading ? "Uploading…" : added.length ? "Add more" : "Choose photos or files"}
          <input type="file" multiple accept={ACCEPT} disabled={uploading || sending} onChange={(e) => { const f = e.target.files; pick(f).finally(() => { e.target.value = ""; }); }} />
        </label>
        {added.length || rows.some((r) => r.state !== "ok") ? (
          <ul className="an-files">
            {added.map((d) => <li key={d.key}><span className="ok" aria-hidden="true">✓</span><span className="nm">{d.name}</span><button type="button" disabled={uploading || sending} onClick={() => { used.current.delete(d.key); removeDoc(d.key); }}>Remove</button></li>)}
            {rows.filter((r) => r.state === "up").map((r) => <li key={r.id}><span className="up" aria-hidden="true" /><span className="nm">{r.name}</span><em>Uploading…</em></li>)}
            {rows.filter((r) => r.state === "bad").map((r) => <li key={r.id} className="bad"><span aria-hidden="true">!</span><span className="nm">{r.name}<small>{r.err}</small></span><button type="button" disabled={uploading} onClick={() => again(r)}>Try again</button></li>)}
          </ul>
        ) : null}
      </div>

      <div className="sc-step">
        <label className="an-reply"><b>Type your answer</b><span className="sc-small">{added.length ? "Optional, if your files say it all." : "If EFF asked a question, answer it here."}</span>
          <textarea rows={4} maxLength={3000} value={reply} onChange={(e) => setReply(e.target.value)} /></label>
      </div>

      {extra.length ? (
        <div className="sc-step">
          <h2>{extra.length === 1 ? "One quick question" : "A few quick questions"}</h2>
          <p className="sc-small" style={{ marginTop: 0 }}>We ask everyone these now, and yours are still blank.</p>
          {extra.map((q) => (
            <div className="em-q" key={q.key}>
              <label className="sc-field" style={{ color: "var(--i)", fontSize: 16 }}>
                <span style={{ fontWeight: 700 }}>{labelFor(q, answers.category)}</span>
                {q.help ? <span className="sc-small" style={{ fontWeight: 400 }}>{q.help}</span> : null}
                {field(q)}
              </label>
              {blockedPick(q, answers[q.key]) ? <NoBox b={blockedPick(q, answers[q.key])!} where="grant" /> : null}
              {q.must && filled(q, answers[q.key]) && String(answers[q.key]) !== q.must ? <MustNo q={q} /> : null}
            </div>
          ))}
        </div>
      ) : null}

      {warn || err ? <p className="sc-note" role="alert" style={{ color: "#b3123a", fontWeight: 600 }}>{warn || err}</p> : null}
      <button type="button" className="sc-btn coral an-send" disabled={sending || uploading || Boolean(stop)} onClick={go}>{sending ? "Sending…" : "Send to EFF"}</button>
      <p className="sc-small an-foot">That&rsquo;s all. You don&rsquo;t need to email us.</p>

      <details className="an-more"><summary>What EFF already has</summary>
        {kept0.length ? <ul className="an-files">{kept0.map((d) => <li key={d.key}><span className="ok" aria-hidden="true">✓</span><span className="nm">{d.name}</span></li>)}</ul> : <p className="sc-small">No files yet.</p>}
        <p className="sc-small">Need to change an answer or swap a file? <button type="button" className="em-edit" onClick={onWhole}>Open my whole application</button></p>
      </details>
      <p className="sc-small"><Link href="/account">Back to My REACH</Link></p>
    </section>
  );
}
