"use client";

/* Finals Fuel (29 Nov 2026, Shayna: a Starbucks giveaway for fall finals, "once i verify they are a college student and
   their final exam schedule ... i press approve and send it", goal 1,000 college students from all over the country).
   1. Sign in with My REACH (an email and a 6-digit code; not EFF membership).
   2. Confirm a college email: MyEFF's /api/finals/code emails a code to the .edu address; eff_finals_code_verify checks it.
   3. Upload a finals or class schedule (MyEFF /api/finals/upload gives a one-time private upload link) and apply
      (eff_finals_submit). Rules screen it at once and a clean one gets its card by email automatically (eff_finals_screen / eff_finals_send in MyEFF); anything flagged waits for National.
   The schedule is removed the moment EFF decides. Nothing here is a purchase, and EFF never asks students to pay. */
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { call, readPass, startCode, writePass, MYEFF, SignedOut } from "../myreach/pass";
import { SiteTop, SiteFoot } from "../myreach/ui";
import Opening from "./Opening";
import Impact from "./Impact";
import { readSchedule } from "./readSchedule";

type Pub = { open: boolean; goal: number; sent: number; value_cents: number | null; name: string; waiting: number; cards?: number; cards_left?: number; waitlist?: number };
type App = { number: string; status: string; first_name: string; last_name: string; school: string; school_email: string; state: string | null;
  classification: string | null; finals_start: string | null; note: string | null; decision_note: string | null; sent_at: string | null; created_at: string; has_proof: boolean; wall?: boolean; flagged?: boolean; place?: number | null };
type WallRow = { name: string; school: string; state: string | null; at: string };
type Me = { email: string; public: Pub; verified: string | null; pending?: string | null; app: App | null };

const STATES = ["AL","AK","AZ","AR","CA","CO","CT","DE","DC","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY","PR","VI","GU"];
const YEARS = ["Freshman", "Sophomore", "Junior", "Senior", "Graduate student", "Community college", "Other"];
const knock = () => { try { fetch(`${MYEFF}/api/email/flush`, { method: "POST", mode: "no-cors", keepalive: true }).catch(() => {}); } catch { /* offline */ } };

async function post<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const r = await fetch(`${MYEFF}${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((d as { error?: string }).error || "That didn't work. Try again.");
  return d as T;
}

export default function Finals() {
  const [pub, setPub] = useState<Pub | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [step, setStep] = useState<"start" | "code" | "school" | "schoolcode" | "form" | "done">("start");
  const [email, setEmail] = useState("");
  const [session, setSession] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [se, setSe] = useState("");
  const [f, setF] = useState<Record<string, string>>({});
  const [file, setFile] = useState<File | null>(null);
  const [truth, setTruth] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);
  const [err, setErr] = useState("");
  const [video, setVideo] = useState(true);
  const [wall, setWall] = useState<WallRow[]>([]);
  const [onWall, setOnWall] = useState(true);
  useEffect(() => {
    const els = document.querySelectorAll(".ff-reveal");
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.35 });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);

  const load = useCallback(async () => {
    try { setPub(await call<Pub>("eff_finals_public", {})); } catch { /* shows loading copy */ }
    call<WallRow[]>("eff_finals_wall", {}).then(setWall).catch(() => {});
    const p = readPass(); if (!p) { setMe(null); return; }
    try {
      const m = await call<Me>("eff_finals_me", { p_token: p.token });
      setMe(m); setPub(m.public);
      if (m.app && m.app.status !== "more_info") setStep("done");
      else if (m.app || m.verified) {
        setStep("form");
        if (m.app) setOnWall(m.app.wall !== false);
        if (m.app) setF({ first_name: m.app.first_name, last_name: m.app.last_name, school: m.app.school, state: m.app.state || "", classification: m.app.classification || "", finals_start: m.app.finals_start || "", note: m.app.note || "" });
      } else if (m.pending) { setSe(m.pending); setStep("schoolcode"); } else setStep("school");
    } catch (e) { if (e instanceof SignedOut) setMe(null); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const token = () => readPass()?.token || "";
  const run = async (fn: () => Promise<void>) => { setErr(""); setBusy(true); try { await fn(); } catch (x) { setErr(x instanceof Error ? x.message : "That didn't work."); } setBusy(false); };

  const sendCode = (e: React.FormEvent) => { e.preventDefault(); run(async () => { const r = await startCode(email.trim()); setSession(r.session); setStep("code"); }); };
  const verify = (e: React.FormEvent) => { e.preventDefault(); run(async () => {
    const r = await call<{ token: string; email: string }>("eff_reach_code_verify", { p_session: session, p_code: code.trim() });
    writePass({ token: r.token, email: r.email }); setCode(""); await load();
  }); };
  const schoolCode = (e: React.FormEvent) => { e.preventDefault(); run(async () => { await post("/api/finals/code", { token: token(), school_email: se.trim() }); setStep("schoolcode"); }); };
  const schoolVerify = (e: React.FormEvent) => { e.preventDefault(); run(async () => {
    await call("eff_finals_code_verify", { p_token: token(), p_school_email: se.trim(), p_code: code.trim() }); setCode(""); await load(); setStep("form");
  }); };
  const submit = (e: React.FormEvent) => { e.preventDefault(); run(async () => {
    if (!truth) throw new Error("Please confirm you're enrolled this Fall 2026 and this is your real schedule.");
    if (!file && !me?.app?.has_proof) throw new Error("Upload your Fall 2026 finals or class schedule.");
    let proof_path = "";
    let proof_text: string | null = null;
    if (file) {
      setReading(true);
      try { proof_text = await readSchedule(file); } finally { setReading(false); }
      const u = await post<{ path: string; url: string }>("/api/finals/upload", { token: token(), name: file.name, type: file.type, size: file.size });
      const put = await fetch(u.url, { method: "PUT", headers: { "Content-Type": file.type, "x-upsert": "true" }, body: file });
      if (!put.ok) throw new Error("Your schedule didn't finish uploading. Check your connection and try again.");
      proof_path = u.path;
    }
    await call("eff_finals_submit", { p_token: token(), p: { ...f, proof_path, proof_name: file?.name || "", wall: onWall, ...(proof_text !== null ? { proof_text, proof_read: true } : {}) } });
    knock(); await load(); setStep("done"); window.scrollTo({ top: 0, behavior: "smooth" });
  }); };
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  const goal = pub?.goal || 1000;
  const sent = pub?.sent || 0;
  const pct = Math.min(100, (sent / goal) * 100);
  const value = pub?.value_cents ? `$${pub.value_cents / 100} ` : "";
  const closed = pub && !pub.open && !me?.app;
  /* Fall 2026 is over (11 Dec 2026, Shayna: close it and thank everyone we gave a card to). */
  const wrap = !!pub && !pub.open && sent > 0;
  /* The cards ran out: applying keeps going as a waitlist (eff_finals_sweep sends new cards in order). */
  const out = !!pub && pub.open && typeof pub.cards_left === "number" && pub.cards_left <= 0;
  const app = me?.app;

  return (
    <div className="sc ff">
      <Opening />
      <SiteTop />
      <section className="ff-stage" aria-labelledby="ff-title">
        {video ? <video className="ff-video" src="/finals/hero.mp4" autoPlay muted loop playsInline aria-hidden="true" onError={() => setVideo(false)} /> : null}
        <div className="ff-glow" aria-hidden="true" />
        <div className="ff-beans" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ ["--i" as string]: i, left: `${(i * 7.1 + 2) % 98}%`, top: `${(i * 37) % 88 + 5}%` } as React.CSSProperties} />)}</div>
        <svg className="ff-leaf l1" viewBox="0 0 120 200" aria-hidden="true"><path d="M60 196C20 150 6 96 22 52 34 20 52 6 60 2c8 4 26 18 38 50 16 44 2 98-38 144Z" /><path d="M60 196V12M60 60l-26-20M60 90l-32-18M60 120l-30-14M60 60l26-20M60 90l32-18M60 120l30-14" /></svg>
        <svg className="ff-leaf l2" viewBox="0 0 120 200" aria-hidden="true"><path d="M60 196C20 150 6 96 22 52 34 20 52 6 60 2c8 4 26 18 38 50 16 44 2 98-38 144Z" /><path d="M60 196V12M60 60l-26-20M60 90l-32-18M60 120l-30-14M60 60l26-20M60 90l32-18M60 120l30-14" /></svg>
        <div className="ff-cupwrap" aria-hidden="true">
          <div className="ff-sticker"><svg viewBox="0 0 200 200"><defs><path id="ffc" d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0" /></defs><text><textPath href="#ffc">ENJOY FINALS ✦ ENJOY FINALS ✦ ENJOY FINALS ✦ </textPath></text></svg><b>☕</b></div>
          <div className="ff-cup">
            <span className="ff-steam s1" /><span className="ff-steam s2" /><span className="ff-steam s3" />
            <div className="ff-lid" />
            <div className="ff-body">
              <span className="ff-name">you ✓</span>
              <div className="ff-sleeve"><b>FINALS</b><small>FUEL</small></div>
              <span className="ff-mark">extra shot of faith</span>
            </div>
          </div>
        </div>
        <div className="sc-wrap ff-copy">
          <span className="ff-pres">Esther Funds Foundation presents</span>
          <span className="ff-kick">{wrap ? "the 2nd Annual · that's a wrap" : "the 2nd Annual"}</span>
          <span className="ff-brand">Finals Fuel <small>Starbucks mass giveaway</small></span>
          {wrap ? (<>
            <h1 id="ff-title" className="ff-h">Thank you. <em>{sent.toLocaleString()} students fueled.</em></h1>
            <p className="ff-sub">This fall, Esther Funds Foundation sent <b>{sent.toLocaleString()} {value}Starbucks eGift cards</b> to college students across the country for finals week. To every student who got one: we&rsquo;re proud of you. Sip. Study. Finish strong.</p>
          </>) : (<>
            <h1 id="ff-title" className="ff-h">Your next coffee <em>is on us.</em></h1>
            <p className="ff-sub">{goal.toLocaleString()}+ college students around the country. Finals week is heavy. Show us you&rsquo;re a college student with finals coming, and Esther Funds Foundation will email you a {value}<b>Starbucks eGift card</b>. Sip. Study. Finish strong.</p>
          </>)}
          <div className="ff-meter" role="img" aria-label={wrap ? `${sent} students fueled` : `${sent} of ${goal} students fueled`}>
            <div className="ff-meter-top"><b>{sent.toLocaleString()}</b><span>{wrap ? "students fueled" : `of ${goal.toLocaleString()} students fueled`}</span><em>{wrap ? "Fall 2026 is closed" : out ? "all given out · waitlist open" : `${(pub?.cards_left ?? Math.max(0, goal - sent)).toLocaleString()} cards left`}</em></div>
            <div className="ff-bar"><i style={{ width: `${wrap ? 100 : pct}%` }} /></div>
          </div>
          {out ? <p className="ff-sub ff-out">Every card we had is in a student&rsquo;s hands. <b>Join the waitlist</b>: if more cards come in, they go out in the order students applied.</p> : null}
          {!app && !closed ? <a className="sc-btn coral ff-jump" href="#ff-form">{out ? "Join the waitlist ☕" : "Get my coffee ☕"}</a> : null}
        </div>
        <figure className="ff-verse">
          <blockquote>&ldquo;They shall run, and not be weary; and they shall walk, and not faint.&rdquo;</blockquote>
          <figcaption>Isaiah 40:31</figcaption>
        </figure>
      </section>

      <section className="ff-story" aria-label="You've come too far">
        <p className="ff-reveal">Every late night.</p>
        <p className="ff-reveal">Every page you almost didn&rsquo;t read.</p>
        <p className="ff-reveal">Every time you thought about quitting, <b>and didn&rsquo;t.</b></p>
        <h2 className="ff-reveal ff-big2">You&rsquo;ve come too far <em>to stop now.</em></h2>
        <figure className="ff-reveal ff-gal">
          <blockquote>&ldquo;And let us not be weary in well doing: for in due season we shall reap, if we faint not.&rdquo;</blockquote>
          <figcaption>Galatians 6:9</figcaption>
        </figure>
      </section>

      <main className="sc-wrap ff-main">
        {closed ? (
          <section className="ff-card"><h2>{wrap ? "Finals Fuel is closed for Fall 2026." : "Finals Fuel isn't open right now."}</h2>
            <p>{wrap ? <>Every card has gone out, and we&rsquo;re not taking new applications. Thank you to every student who applied and to everyone who shared it. Follow <a href="https://www.instagram.com/estherfundsfoundation/" target="_blank" rel="noopener noreferrer">@estherfundsfoundation</a> to hear when Finals Fuel comes back. Finals still matter, and REACH has free help all year.</> : "Check back soon, and in the meantime REACH has free help for finals and beyond."}</p>
            <div className="sc-acts"><Link className="sc-btn coral" href="/">Open REACH</Link></div></section>
        ) : (
          <section id="ff-form" className="ff-card">
            <ol className="ff-steps" aria-label="Steps">
              <li className={me ? "done" : "on"}>Sign in</li>
              <li className={step === "form" || step === "done" ? "done" : me ? "on" : ""}>College email</li>
              <li className={step === "done" ? "done" : step === "form" ? "on" : ""}>Your schedule</li>
              <li className={app?.status === "sent" ? "done" : step === "done" ? "on" : ""}>Coffee</li>
            </ol>

            {!me ? (step === "code" ? (
              <form onSubmit={verify}>
                <h2>Check your email</h2>
                <p>We sent a 6-digit code to <b>{email}</b>. Check spam if it&rsquo;s not there.</p>
                <label className="sc-field"><span>Code</span><input inputMode="numeric" autoComplete="one-time-code" maxLength={7} required autoFocus value={code} onChange={(e) => setCode(e.target.value)} className="ff-code" /></label>
                {err ? <p className="ff-err">{err}</p> : null}
                <div className="sc-acts"><button className="sc-btn coral" disabled={busy}>{busy ? "Checking…" : "Continue"}</button>
                  <button type="button" className="sc-btn ghost sm" onClick={() => { setSession(null); setStep("start"); }}>Use a different email</button></div>
              </form>
            ) : (
              <form onSubmit={sendCode}>
                <h2>Start with your email</h2>
                <p>This is where your Starbucks card will be sent, so use the email you check most. We&rsquo;ll send a code to make your free REACH account.</p>
                <label className="sc-field"><span>Your email</span><input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
                {err ? <p className="ff-err">{err}</p> : null}
                <div className="sc-acts"><button className="sc-btn coral" disabled={busy}>{busy ? "Sending…" : "Email me a code"}</button></div>
                <p className="sc-small">A REACH account is free and isn&rsquo;t EFF membership. EFF will never ask you to pay for a gift card.</p>
              </form>
            )) : step === "school" || step === "schoolcode" ? (
              step === "schoolcode" ? (
                <form onSubmit={schoolVerify}>
                  <h2>Check your college inbox</h2>
                  <p>We sent a 6-digit code to <b>{se}</b>. It works for 20 minutes. College email can be slow, so give it a minute and check spam or &ldquo;quarantine&rdquo;.</p>
                  <label className="sc-field"><span>Code</span><input inputMode="numeric" autoComplete="one-time-code" maxLength={7} required autoFocus value={code} onChange={(e) => setCode(e.target.value)} className="ff-code" /></label>
                  {err ? <p className="ff-err">{err}</p> : null}
                  <div className="sc-acts"><button className="sc-btn coral" disabled={busy}>{busy ? "Checking…" : "Confirm"}</button>
                    <button type="button" className="sc-btn ghost sm" onClick={() => setStep("school")}>Change college email</button></div>
                  <p className="ff-skip">Code not coming? Some college email systems hold outside messages. <button type="button" className="ff-link" onClick={() => { setErr(""); setStep("form"); }}>Skip it and upload your schedule</button>. Your schedule is how we&rsquo;ll know you&rsquo;re a student.</p>
                </form>
              ) : (
                <form onSubmit={schoolCode}>
                  <h2>Confirm you&rsquo;re in college</h2>
                  <p>Type your college email, the one ending in <b>.edu</b>. We&rsquo;ll send it a code. This is how we know every card goes to a real student.</p>
                  <label className="sc-field"><span>College email</span><input type="email" required value={se} onChange={(e) => setSe(e.target.value)} placeholder="you@yourcollege.edu" /></label>
                  {err ? <p className="ff-err">{err}</p> : null}
                  <div className="sc-acts"><button className="sc-btn coral" disabled={busy}>{busy ? "Sending…" : "Send the code"}</button></div>
                  <p className="sc-small">Signed in as {me.email}. <button type="button" className="ff-link" onClick={() => { writePass(null); setMe(null); setStep("start"); }}>Not you?</button></p>
                </form>
              )
            ) : step === "form" ? (
              <form onSubmit={submit}>
                <h2>{app?.status === "more_info" ? "Update your application" : "Show us finals are coming"}</h2>
                {app?.status === "more_info" && app.decision_note ? <p className="ff-note"><b>EFF asked:</b> {app.decision_note}</p> : null}
                <p className="ff-ok">{me.verified ? <>✓ {me.verified} confirmed</> : <>College email: {app?.school_email || se || me.pending}</>}</p>
                <div className="ff-row">
                  <label className="sc-field"><span>First name</span><input required autoComplete="given-name" value={f.first_name || ""} onChange={set("first_name")} /></label>
                  <label className="sc-field"><span>Last name</span><input required autoComplete="family-name" value={f.last_name || ""} onChange={set("last_name")} /></label>
                </div>
                <label className="sc-field"><span>Your college</span><input required value={f.school || ""} onChange={set("school")} placeholder="Full name of your college or university" /></label>
                <div className="ff-row">
                  <label className="sc-field"><span>State</span><select required value={f.state || ""} onChange={set("state")}><option value="">Choose</option>{STATES.map((s) => <option key={s}>{s}</option>)}</select></label>
                  <label className="sc-field"><span>Year</span><select required value={f.classification || ""} onChange={set("classification")}><option value="">Choose</option>{YEARS.map((s) => <option key={s}>{s}</option>)}</select></label>
                  <label className="sc-field"><span>First final</span><input type="date" required value={f.finals_start || ""} onChange={set("finals_start")} /></label>
                </div>
                <div className="ff-drop">
                  <b>Your finals or class schedule</b>
                  <p className="sc-small">Your <b>Fall 2026</b> finals schedule or class schedule from your student portal, as a PDF or a clear screenshot (PNG or JPG). It needs to show <b>your name</b> and <b>Fall 2026</b>, so we know you&rsquo;re enrolled now and not an alum. Black out your student ID number if you like. We read it on your phone to check those two things, and remove the file soon after.</p>
                  {me.app?.has_proof && !file ? <p className="ff-ok">We have the schedule you sent. Upload a new one only if EFF asked.</p> : null}
                  <input type="file" accept="application/pdf,image/jpeg,image/png,image/heic,image/heif,image/webp" onChange={(e) => setFile(e.target.files?.[0] || null)} />
                </div>
                <label className="sc-field"><span>Anything you want us to know? (optional)</span><textarea rows={2} maxLength={600} value={f.note || ""} onChange={set("note")} placeholder="Which final are you most nervous about?" /></label>
                <label className="ff-check"><input type="checkbox" checked={onWall} onChange={(e) => setOnWall(e.target.checked)} /><span>Put me on the Finals Fuel wall: my first name, last initial and college. (Optional, and never your email or anything else.)</span></label>
                <label className="ff-check"><input type="checkbox" checked={truth} onChange={(e) => setTruth(e.target.checked)} /><span>I&rsquo;m enrolled in college this Fall 2026, this is my real schedule, and I&rsquo;m applying once.</span></label>
                {err ? <p className="ff-err">{err}</p> : null}
                <div className="sc-acts"><button className="sc-btn coral" disabled={busy}>{reading ? "Reading your schedule…" : busy ? "Sending…" : app?.status === "more_info" ? "Send my update" : "Send for my coffee"}</button></div>
              </form>
            ) : app ? (
              <div className="ff-done">
                {app.status === "sent" ? (<>
                  <div className="ff-big">☕</div>
                  <h2>Your Finals Fuel is in your inbox.</h2>
                  <p>We emailed your Starbucks eGift card to <b>{me.email}</b>. Can&rsquo;t find it? Search your email for &ldquo;Finals Fuel&rdquo; and check spam.</p>
                </>) : app.status === "declined" ? (<>
                  <h2>We couldn&rsquo;t send a card this time.</h2>
                  <p>This is not a reflection of you.{app.decision_note ? ` ${app.decision_note}` : ""} REACH has free help for finals and beyond.</p>
                </>) : (<>
                  <div className="ff-big">✓</div>
                  <h2>{app.place ? <>You&rsquo;re #{app.place} on the waitlist, {app.first_name}.</> : <>You&rsquo;re in line, {app.first_name}.</>}</h2>
                  {app.place ? <p>Application <b>{app.number}</b>. All of our cards have gone out for now. If more come in, we send them in the order students applied, and yours comes straight to <b>{me.email}</b>. A spot on the waitlist isn&rsquo;t a promise of a card.</p>
                    : <p>Application <b>{app.number}</b>. We&rsquo;re taking a quick look at your schedule. Once it&rsquo;s confirmed, your Starbucks card comes to <b>{me.email}</b>.</p>}
                </>)}
                <p className="sc-small">You&rsquo;ve got this. &ldquo;I can do all things through Christ which strengtheneth me.&rdquo; Philippians 4:13</p>
              </div>
            ) : null}
          </section>
        )}

        <Impact />

        {wall.length ? (
          <section className="ff-wall" aria-labelledby="ff-wall-h">
            <h2 id="ff-wall-h">{wrap ? "The Finals Fuel class of Fall 2026 ☕" : "Fueled by EFF ☕"}</h2>
            <p className="sc-small">{wrap ? <>Thank you to all {sent.toLocaleString()} students we fueled this fall. Here are the {wall.length.toLocaleString()} who chose to be on the wall. Go get &rsquo;em.</> : <>College students across the country who got their Finals Fuel. Go get &rsquo;em.</>}</p>
            <div className="ff-wallgrid">
              {wall.map((w, i) => (
                <div key={i} className="ff-ticket" style={{ ["--r" as string]: `${((i * 37) % 7) - 3}deg` } as React.CSSProperties}>
                  <b>{w.name}</b><span>{w.school}{w.state ? `, ${w.state}` : ""}</span><i>☕ fueled</i>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <section className="ff-tips" aria-labelledby="ff-tips-h">
          <h2 id="ff-tips-h">Finals in 60 seconds</h2>
          <div className="ff-tipgrid">
            <article className="ff-reveal"><span>🌙</span><b>Sleep beats cramming.</b><p>Your brain saves what you studied while you sleep. Six hours tonight is worth more than an all-nighter.</p></article>
            <article className="ff-reveal"><span>⏱️</span><b>25 on, 5 off.</b><p>Study hard for 25 minutes, then stand up for 5. Four rounds, then take a real break.</p></article>
            <article className="ff-reveal"><span>🥪</span><b>Eat something real.</b><p>Coffee is fuel, not food. Pair it with something that will carry you through the exam.</p></article>
            <article className="ff-reveal"><span>✉️</span><b>Talk to your professor early.</b><p>Sick, behind or overwhelmed? Ask before the exam, not after. Most professors want to help.</p></article>
            <article className="ff-reveal"><span>💜</span><b>Breathe. You&rsquo;re not alone.</b><p>If it gets too heavy, call or text <a href="tel:988">988</a> any time. Asking for help is part of finishing.</p></article>
          </div>
        </section>

        <section className="ff-scripture" aria-label="Scripture">
          <p>&ldquo;But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.&rdquo;</p>
          <span>Isaiah 40:31 · KJV</span>
        </section>

        <section className="ff-while">
          <h2>More for finals week</h2>
          <div className="ff-doors">
            <Link href="/resources"><b>Every REACH tool</b><span>Study help, free textbooks, money, food and more.</span></Link>
            <Link href="/get-help"><b>Need help today?</b><span>Food, rent, a hold on your account: help near your campus.</span></Link>
            <Link href="/emergency"><b>REACH Emergency</b><span>A plan for when something could stop your education.</span></Link>
          </div>
          <p className="sc-small">Stressed past your limit? Call or text <a href="tel:988">988</a> any time. In danger, call 911.</p>
          <p className="sc-small">Finals Fuel is a gift from Esther Funds Foundation, a 501(c)(3) nonprofit. Starbucks is not a sponsor and is not affiliated with this giveaway. One card per student while cards last.</p>
        </section>
      </main>
      <SiteFoot />
    </div>
  );
}
