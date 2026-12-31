"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { call, readPass, writePass, startCode, decideBy, upload, SignedOut, STATUS_WORDS, type App, type Me, type Program } from "../myreach/pass";
import { SiteTop, SiteFoot } from "../myreach/ui";
import { SignIn } from "./SignIn";
import GiftEmail, { needsGiftEmail } from "../myreach/GiftEmail";

/* My REACH: sign in (email + code), then your applications, what's open, and your details. */
const LEVELS = ["High school", "Community college", "Undergraduate", "Graduate", "Trade school"];
const PROOF_KEYS = ["used1", "used2", "used3"];
const day = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric" });

/* After EFF pays a grant, the student uploads proof it was used for what they asked (29 Dec 2026, Shayna: proof
   keeps them eligible for future funding). Up to three files: a receipt, the bookstore order, the gift card purchase. */
function UseProof({ a, onDone }: { a: App; onDone: (x: App) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  if (!a.proof) return null;
  const files = a.documents.filter((d) => PROOF_KEYS.includes(d.key));
  const next = PROOF_KEYS.find((k) => !files.some((f) => f.key === k));
  const late = !a.proof.sent_at && a.proof.due_on && a.proof.due_on < new Date().toISOString().slice(0, 10);
  async function pick(file: File | undefined) {
    const p = readPass(); if (!p || !file || !next) return;
    setBusy(true); setErr("");
    try { onDone(await upload(p.token, a.id, next, file)); }
    catch (e) { setErr(e instanceof Error ? e.message : "That didn't upload. Try again."); }
    setBusy(false);
  }
  return (
    <div className="sc-note" style={{ margin: 0, position: "relative", zIndex: 2, background: a.proof.sent_at ? "#e2f6ec" : late ? "#fde8ec" : undefined }}>
      <b>{a.proof.sent_at ? "Proof received. Thank you!" : "Upload proof it was used"}</b>
      <p className="sc-small" style={{ margin: "4px 0 8px" }}>
        {a.proof.sent_at ? "You're still eligible for future EFF funding. You can add another file if you need to."
          : <>A receipt, your bookstore order or the gift card purchase{a.proof.due_on ? <>, by <b>{day(a.proof.due_on)}</b></> : null}. Sending proof keeps you eligible for future EFF funding. Without it, you may not be able to receive funding from EFF again.</>}
      </p>
      {files.map((f) => <p key={f.key} className="sc-small" style={{ margin: "2px 0" }}>✓ {f.name}</p>)}
      {next ? (
        <label className="sc-btn sm" style={{ alignSelf: "flex-start", cursor: busy ? "wait" : "pointer" }}>
          {busy ? "Uploading…" : files.length ? "Add another file" : "Choose a photo or file"}
          <input type="file" accept=".pdf,.jpg,.jpeg,.png,.heic,.heif,.webp,.doc,.docx,image/*,application/pdf" style={{ display: "none" }} disabled={busy} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
      ) : null}
      {err ? <p className="sc-small" style={{ color: "#b3123a", fontWeight: 600, margin: "6px 0 0" }}>{err}</p> : null}
    </div>
  );
}

export default function Account() {
  const [me, setMe] = useState<Me | null>(null);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [ready, setReady] = useState(false);
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");

  async function load() {
    const p = readPass();
    call<Program[]>("eff_reach_programs", {}).then(setPrograms).catch(() => null);
    if (!p) { setMe(null); setReady(true); return; }
    try {
      const m = await call<Me>("eff_reach_me", { p_token: p.token });
      setMe(m);
      if (!m.profile.first_name) { setEdit(true); setForm({}); }
    } catch (e) { if (e instanceof SignedOut) setMe(null); }
    setReady(true);
  }
  useEffect(() => { load(); }, []);

  async function saveProfile(f: Record<string, string>) {
    const p = readPass(); if (!p) return;
    if (!f.first_name?.trim()) { setMsg("Add your first name."); return; }
    try { setMe(await call<Me>("eff_reach_save_profile", { p_token: p.token, p: f })); setEdit(false); setMsg(""); }
    catch (e) { setMsg(e instanceof Error ? e.message : "That didn't save."); }
  }

  const open = programs.filter((p) => p.open);
  const name = me?.profile.preferred_name || me?.profile.first_name;

  return (
    <main className="sc">
      <SiteTop on="/account" />
      <div className="sc-wrap sc-section">
        {!ready ? <p className="sc-small" style={{ padding: 40 }}>Loading…</p> : !me ? (
          <SignIn onIn={load} startCode={startCode} />
        ) : (
          <>
            <section className="sc-hero" style={{ paddingBottom: 12 }}>
              <span className="sc-kick"><span className="dot" aria-hidden="true" />My REACH · {me.email}</span>
              <h1>{name ? <>Hey, <em>{name}.</em></> : <>Welcome to <em>REACH.</em></>}</h1>
              <p>Your applications to EFF, and what&rsquo;s open right now. Everything here is private to you and EFF National.</p>
            </section>

            {edit ? (
              <section className="sc-box">
                <h2>{me.profile.first_name ? "Your details" : "Tell EFF who you are"}</h2>
                <p className="sc-small" style={{ marginTop: 0 }}>Used on your applications. Nothing here is public.</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                  {[["first_name", "First name"], ["last_name", "Last name"], ["preferred_name", "Name you go by (optional)"], ["phone", "Phone (optional)"], ["school", "School"], ["grad_year", "Graduation year"], ["state", "State (2 letters)"]].map(([k, l]) => (
                    <label key={k} className="sc-field"><span>{l}</span><input value={form[k] ?? String((me.profile as Record<string, unknown>)[k] ?? "")} onChange={(e) => setForm({ ...form, [k]: e.target.value })} inputMode={k === "grad_year" ? "numeric" : k === "phone" ? "tel" : undefined} maxLength={k === "state" ? 2 : 160} /></label>
                  ))}
                  <label className="sc-field"><span>Where you are in school</span><select value={form.level ?? me.profile.level ?? ""} onChange={(e) => setForm({ ...form, level: e.target.value })}><option value="">Pick one</option>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></label>
                </div>
                {msg ? <p style={{ color: "#b3123a", fontWeight: 600 }}>{msg}</p> : null}
                <div className="sc-acts" style={{ marginTop: 10 }}>
                  <button className="sc-btn" onClick={() => saveProfile({ ...Object.fromEntries(Object.entries(me.profile).map(([k, v]) => [k, v == null ? "" : String(v)])), ...form })}>Save</button>
                  {me.profile.first_name ? <button className="sc-btn ghost sm" onClick={() => setEdit(false)}>Cancel</button> : null}
                </div>
              </section>
            ) : null}

            <h2 className="sc-h2">Your applications</h2>
            {!me.applications.length ? (
              <div className="sc-empty"><p>No applications yet. {open.length ? "Something is open right now:" : "When EFF opens a scholarship or funding, it shows up below."} </p></div>
            ) : (
              <div className="sc-grid">
                {me.applications.map((a) => {
                  const w = STATUS_WORDS[a.status] || STATUS_WORDS.draft;
                  return (
                    <article className="sc-card" key={a.id}>
                      <span className={`sc-due${w.tone === "hot" ? " hot" : ""}`} style={w.tone === "win" ? { background: "#e2f6ec", color: "#1f6b46" } : undefined}>{w.label}</span>
                      <h3 style={{ margin: 0 }}><Link href={`/apply/${a.program}`}>{a.program_name}</Link></h3>
                      <p className="sc-by">{a.number}{a.cycle ? ` · ${a.cycle}` : ""}</p>
                      <p style={{ margin: 0, fontSize: 15 }}>{w.line}</p>
                      {a.more_info ? <p className="sc-note" style={{ margin: 0 }}><b>EFF asked:</b> {a.more_info}</p> : null}
                      {a.decision_note ? <p className="sc-note" style={{ margin: 0 }}>{a.decision_note}</p> : null}
                      {a.status === "awarded" && a.award_amount ? <div className="sc-amt">${Number(a.award_amount).toLocaleString()}</div> : null}
                      {["submitted", "reviewing"].includes(a.status) && decideBy(a.due_by) ? <p className="sc-small" style={{ margin: 0, fontWeight: 700, color: "var(--p)" }}>{decideBy(a.due_by)}</p> : null}
                      {a.status === "awarded" && a.accept_code ? <Link className="sc-btn sm coral" style={{ position: "relative", zIndex: 2, alignSelf: "flex-start" }} href={`/accept/${a.accept_code}`}>Accept my grant{a.accept_by ? ` by ${new Date(a.accept_by).toLocaleString("en-US", { timeZone: "America/New_York", weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} ET` : ""}</Link> : null}
                      {a.status === "awarded" && a.accepted_at && a.accept_choice === "yes" ? <p className="sc-small" style={{ margin: 0 }}>You accepted. EFF is making the payment.</p> : null}
                      {a.payments?.map((x, i) => <p key={i} className="sc-small" style={{ margin: 0 }}>EFF paid <b>${Number(x.amount).toLocaleString(undefined, { maximumFractionDigits: 2 })}</b> to {x.to}</p>)}
                      <UseProof a={a} onDone={(x) => setMe((m) => m ? { ...m, applications: m.applications.map((y) => y.id === x.id ? { ...y, ...x } : y) } : m)} />
                      {a.checkins?.filter((c) => c.code).map((c) => <Link key={c.day} className="sc-btn sm" style={{ position: "relative", zIndex: 2, alignSelf: "flex-start" }} href={`/checkin/${c.code}`}>Answer your {c.day}-day check-in</Link>)}
                      {["draft", "more_info"].includes(a.status) ? <Link className={`sc-btn sm${a.status === "more_info" ? " coral" : ""}`} style={{ position: "relative", zIndex: 2, alignSelf: "flex-start" }} href={`/apply/${a.program}`}>{a.status === "draft" ? "Finish it" : "Answer EFF"}</Link> : null}
                      {needsGiftEmail(a) ? <div style={{ position: "relative", zIndex: 2 }}><GiftEmail a={a} onDone={(x) => setMe((m) => m ? { ...m, applications: m.applications.map((y) => y.id === x.id ? { ...y, ...x } : y) } : m)} /></div> : null}
                    </article>
                  );
                })}
              </div>
            )}

            <h2 className="sc-h2">Open now</h2>
            {open.length ? (
              <div className="sc-grid">
                {open.map((p) => (
                  <article className="sc-card" key={p.key}>
                    <span className="sc-due hot">{p.rolling ? "Open: apply anytime" : p.closes_at ? `Closes ${new Date(p.closes_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : "Open"}</span>
                    {p.amount ? <div className="sc-amt">{p.amount}</div> : null}
                    <h3><Link href={`/apply/${p.key}`}>{p.name}</Link></h3>
                    <p className="sc-by">{p.summary}</p>
                  </article>
                ))}
              </div>
            ) : <div className="sc-empty"><p>Nothing from EFF is open right now. We&rsquo;ll show it here the day it opens. Meanwhile, <Link href="/scholarships/match">thousands of other scholarships</Link> are.</p></div>}

            <div className="sc-acts" style={{ marginTop: 26 }}>
              {!edit ? <button className="sc-btn ghost sm" onClick={() => { setForm({}); setEdit(true); }}>Edit my details</button> : null}
              <Link className="sc-btn ghost sm" href="/scholarships/saved">My saved scholarships</Link>
              <button className="sc-btn ghost sm" onClick={async () => { const p = readPass(); if (p) await call("eff_reach_sign_out", { p_token: p.token }).catch(() => null); writePass(null); setMe(null); }}>Sign out</button>
            </div>
            {!me.is_member ? <p className="sc-note">Want more than applications? <a href="https://my.estherfundsfoundation.org/join">Join EFF</a> for a chapter, training and a national community of students who finish.</p> : null}
          </>
        )}
      </div>
      <SiteFoot />
    </main>
  );
}
