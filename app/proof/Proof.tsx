"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { call, readPass, writePass, startCode, MYEFF, SignedOut, type Pass } from "../myreach/pass";
import { SiteTop, SiteFoot } from "../myreach/ui";
import { SignIn } from "../account/SignIn";
import { count } from "../Count";
import MoneyDates from "../myreach/MoneyDates";

/* Send your proof (24 Dec 2026, Shayna: "we need a link to send these students to upload their proof not via email").
   A student who asked for early access signs in with her My REACH code and uploads the proof EFF asked for on her
   own waiting request: photos or PDFs, straight to the private bucket through a one-time link from MyEFF
   (/api/reach/early-proof → eff_reach_access_proof_slot), attached with eff_reach_access_proof_attach (which checks
   the file arrived), then Send (eff_reach_access_proof_send) tells National. Only National opens the files.
   Sending proof is not an approval: the page says so before and after. */

type File_ = { id: string; name: string; size: number | null; type: string | null; at: string };
type Req = {
  id: string; ref: string; program: string; program_name: string; status: "waiting" | "invited"; need: string; amount: number;
  due_on: string; first_name: string | null; created_at: string; proof_sent_at: string | null; proof_note: string | null;
  invite_code: string | null; files: File_[];
};
type Me = { email: string; requests: Req[] };

const TYPES = ["application/pdf", "image/jpeg", "image/png", "image/heic", "image/heif", "image/webp"];
const short = (n: string) => n.replace(/\s*\(up to [^)]*\)\s*$/, "");
const money = (n: number) => `$${Number(n).toLocaleString("en-US", { minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
const day = (s: string) => new Date(s + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
const when = (s: string) => new Date(s).toLocaleString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + " ET";
const size = (n: number | null) => (!n ? "" : n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/* What EFF needs to see, by what she asked for. Her Spring 2027 schedule is for everyone EFF asked it of. */
function whatToSend(need: string): string[] {
  const n = need.toLowerCase();
  if (n.startsWith("groceries")) return ["A screenshot of your grocery cart or list with prices, from the store you use. Food only."];
  if (n.includes("book") || n.includes("course materials")) return ["Your book list or the store's invoice, with prices.", "If your school has a book voucher or a way to charge books to your account, a screenshot of what it does or doesn't cover."];
  if (n.startsWith("gas")) return ["A gas receipt, or a map of your drive to campus."];
  if (n.includes("bus") || n.includes("train") || n.includes("ride pass")) return ["The pass you need and its price, from the transit website or app."];
  if (n.includes("school supplies")) return ["The class or program supply list, and the prices."];
  if (n.includes("repair") || n.includes("laptop") || n.includes("device")) return ["The repair shop's written quote."];
  return ["Proof of what you need and what it costs."];
}

export default function Proof() {
  const [pass, setPass] = useState<Pass | null | undefined>(undefined);
  const [me, setMe] = useState<Me | null>(null);
  const [err, setErr] = useState("");

  const load = useCallback(async (p: Pass) => {
    try { setMe(await call<Me>("eff_reach_access_proofs_me", { p_token: p.token })); setErr(""); }
    catch (e) {
      if (e instanceof SignedOut) { setPass(null); setMe(null); return; }
      setErr(e instanceof Error ? e.message : "That didn't load. Try again.");
    }
  }, []);

  useEffect(() => {
    const p = readPass(); setPass(p); if (p) void load(p);
    const on = () => { const q = readPass(); setPass(q); if (q) void load(q); else setMe(null); };
    window.addEventListener("reach-pass", on);
    return () => window.removeEventListener("reach-pass", on);
  }, [load]);

  const waiting = me?.requests.filter((r) => r.status === "waiting") || [];
  const invited = me?.requests.filter((r) => r.status === "invited") || [];

  return (
    <main className="sc pf">
      <SiteTop />
      <div className="sc-wrap">
        {pass === undefined ? <p className="sc-small" style={{ padding: "30px 0" }}>Loading…</p> : !pass ? (
          <>
            <SignIn startCode={startCode} onIn={() => { const p = readPass(); setPass(p); if (p) void load(p); }}
              title={<>Send your <em>proof.</em></>}
              intro="Sign in with the same email you used to ask for early access, and upload what EFF asked for right here. Your files go only to EFF National." />
          </>
        ) : (
          <article className="sc-detail pf-page">
            <p className="sc-small" style={{ margin: 0 }}>EFF Emergency Grant · early access</p>
            <h1>Send your proof.</h1>
            <p className="pf-lead">Upload what EFF asked for, right here. No need to email it. A real person at EFF reads it.</p>
            <p className="sc-note pf-honest"><b>Sending proof doesn&rsquo;t mean you&rsquo;re approved.</b> It lets EFF finish reading your request. Any payment depends on the Spring 2027 funds EFF has available.</p>
            <MoneyDates where="proof" />

            {err ? <p className="ea-err" role="alert">{err}</p> : null}
            {!me ? <p className="sc-small">Loading your requests…</p> : null}

            {me && !waiting.length && !invited.length ? (
              <div className="sc-empty">
                <h2>We don&rsquo;t see a request waiting on this email.</h2>
                <p>You&rsquo;re signed in as <b>{me.email}</b>. If you asked with a different email, sign out and sign in with that one.</p>
                <div className="ea-acts">
                  <button type="button" className="sc-btn ghost sm" onClick={() => { writePass(null); setPass(null); setMe(null); }}>Sign out</button>
                  <Link className="ea-link" href="/apply/emergency-grant#early">Ask for early access</Link>
                </div>
              </div>
            ) : null}

            {waiting.map((r) => <Request key={r.id} r={r} pass={pass} onChange={(m) => setMe(m)} onOut={() => { setPass(null); setMe(null); }} />)}

            {invited.map((r) => (
              <section key={r.id} className="sc-box ea ea-yes">
                <p className="ea-kick">{r.ref} · invited</p>
                <h2>You&rsquo;re invited to apply{r.first_name ? `, ${r.first_name}` : ""}.</h2>
                <p>EFF read your request for {short(r.need).toLowerCase()} and sent you a private link. It works only when you&rsquo;re signed in with this email.</p>
                {r.invite_code ? <div className="ea-acts"><Link className="sc-btn coral" href={`/apply/${r.program}?invite=${encodeURIComponent(r.invite_code)}`}>Open my application</Link></div> : null}
                <p className="sc-small" style={{ margin: 0 }}>Being invited means you&rsquo;re conditionally eligible. EFF still reads your application, and any payment depends on the funds EFF has.</p>
              </section>
            ))}

            {me ? (
              <p className="sc-small pf-who">Signed in as {me.email}. <button type="button" className="ea-link" onClick={() => { writePass(null); setPass(null); setMe(null); }}>Sign out</button></p>
            ) : null}
            <p className="sc-small">In crisis right now? Call or text <a href="tel:988">988</a>. In danger, call <a href="tel:911">911</a>.</p>
          </article>
        )}
      </div>
      <SiteFoot />
    </main>
  );
}

function Request({ r, pass, onChange, onOut }: { r: Req; pass: Pass; onChange: (m: Me) => void; onOut: () => void }) {
  const [busy, setBusy] = useState<"" | "upload" | "remove" | "send">("");
  const [progress, setProgress] = useState("");
  const [err, setErr] = useState("");
  const [note, setNote] = useState(r.proof_note || "");
  const [sent, setSent] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const files = r.files || [];
  const fail = (e: unknown, fallback: string) => {
    if (e instanceof SignedOut) { onOut(); return; }
    setErr(e instanceof Error ? e.message : fallback);
  };

  async function add(list: FileList | null) {
    if (!list || !list.length) return;
    setErr(""); setSent(false); setBusy("upload");
    const picked = Array.from(list).slice(0, Math.max(0, 10 - files.length));
    if (list.length > picked.length) setErr("One request can hold 10 files. Only the first ones were added.");
    let last: Me | null = null;
    for (let i = 0; i < picked.length; i++) {
      const f = picked[i];
      const type = f.type || (/\.(heic)$/i.test(f.name) ? "image/heic" : /\.(heif)$/i.test(f.name) ? "image/heif" : "");
      setProgress(picked.length > 1 ? `Uploading ${i + 1} of ${picked.length}…` : "Uploading…");
      try {
        if (!TYPES.includes(type)) throw new Error(`${f.name}: upload a PDF or a photo (JPG, PNG or HEIC).`);
        if (f.size > 10 * 1024 * 1024) throw new Error(`${f.name} is over 10 MB. Try a screenshot or a smaller PDF.`);
        const r1 = await fetch(`${MYEFF}/api/reach/early-proof`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: pass.token, request: r.id, name: f.name, type, size: f.size }),
        });
        const d = await r1.json().catch(() => ({}));
        if (!r1.ok) { if (/signed out/i.test(d.error || "")) { writePass(null); throw new SignedOut(d.error); } throw new Error(d.error || "The upload couldn't start."); }
        const put = await fetch(d.url, { method: "PUT", headers: { "Content-Type": type, "x-upsert": "true" }, body: f });
        if (!put.ok) throw new Error(`${f.name} didn't finish uploading. Check your connection and try again.`);
        last = await call<Me>("eff_reach_access_proof_attach", { p_token: pass.token, p_request: r.id, p_path: d.path, p_name: f.name });
      } catch (e) { fail(e, "The upload didn't work. Try again."); if (e instanceof SignedOut) return; break; }
    }
    if (last) onChange(last);
    setProgress(""); setBusy("");
    if (input.current) input.current.value = "";
  }

  async function remove(id: string) {
    setErr(""); setSent(false); setBusy("remove");
    try { onChange(await call<Me>("eff_reach_access_proof_remove", { p_token: pass.token, p_proof: id })); }
    catch (e) { fail(e, "That didn't come off. Try again."); }
    setBusy("");
  }

  async function send() {
    setErr(""); setBusy("send");
    try {
      onChange(await call<Me>("eff_reach_access_proof_send", { p_token: pass.token, p_request: r.id, p_note: note.trim() || null }));
      setSent(true); count("proof");
    } catch (e) { fail(e, "That didn't send. Try again."); }
    setBusy("");
  }

  const changedSince = r.proof_sent_at && files.some((f) => f.at > (r.proof_sent_at as string));
  return (
    <section className={`sc-box ea pf-req${r.proof_sent_at && !changedSince ? " ea-yes" : ""}`}>
      <p className="ea-kick">{r.ref} · {r.proof_sent_at ? `proof sent ${when(r.proof_sent_at)}` : "waiting for your proof"}</p>
      <h2>{money(r.amount)} for {short(r.need).toLowerCase()}</h2>
      <p className="sc-small" style={{ marginTop: 0 }}>Due {day(r.due_on)} · asked {when(r.created_at)}</p>

      <div className="pf-what">
        <p className="pf-what-h">What to upload</p>
        <ul>
          {whatToSend(r.need).map((t) => <li key={t}>{t}</li>)}
          <li>Your Spring 2027 class schedule, if EFF asked for it.</li>
        </ul>
        <p className="sc-small" style={{ margin: "6px 0 0" }}>Photos, screenshots or PDFs, up to 10 MB each. Never send your Social Security number, a password or your FSA ID.</p>
      </div>

      {files.length ? (
        <ul className="pf-files">
          {files.map((f) => (
            <li key={f.id}>
              <span className="pf-ic" aria-hidden="true">{(f.type || "").includes("pdf") ? "PDF" : "IMG"}</span>
              <span className="pf-name">{f.name}<small>{size(f.size)}{r.proof_sent_at && f.at <= r.proof_sent_at ? " · sent" : ""}</small></span>
              <button type="button" className="ea-link" disabled={!!busy} onClick={() => remove(f.id)} aria-label={`Remove ${f.name}`}>Remove</button>
            </li>
          ))}
        </ul>
      ) : null}

      <label className="pf-drop">
        <input ref={input} type="file" multiple accept="image/*,application/pdf,.heic,.heif" disabled={!!busy || files.length >= 10}
          onChange={(e) => void add(e.target.files)} />
        <span className="sc-btn coral">{busy === "upload" ? progress || "Uploading…" : files.length ? "Add more files" : "Choose photos or PDFs"}</span>
        <span className="sc-small">{files.length >= 10 ? "That's the most one request can hold." : "You can pick several at once."}</span>
      </label>

      <label className="sc-field pf-note">
        <span>Anything EFF should know? <span className="ea-opt">(optional)</span></span>
        <textarea rows={3} maxLength={1000} value={note} onChange={(e) => { setNote(e.target.value); setSent(false); }} placeholder="For example: the second photo is my schedule for Spring 2027." />
      </label>

      {err ? <p className="ea-err" role="alert">{err}</p> : null}
      {sent ? (
        <p className="pf-sent" role="status"><b>Sent. A real person at EFF reads it.</b> If EFF needs anything else, we&rsquo;ll email you. Sending proof doesn&rsquo;t mean you&rsquo;re approved; any payment depends on the Spring 2027 funds EFF has available.</p>
      ) : null}
      <div className="ea-acts">
        <button type="button" className="sc-btn" disabled={!!busy || !files.length} onClick={send}>
          {busy === "send" ? "Sending…" : r.proof_sent_at ? "Send it again" : "Send my proof"}
        </button>
        {!files.length ? <span className="sc-small">Add at least one file first.</span> : changedSince ? <span className="sc-small">You added files since you sent it. Press send so EFF knows.</span> : null}
      </div>
    </section>
  );
}
