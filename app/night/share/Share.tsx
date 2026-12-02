"use client";

/* REACH Night ambassador links (Shayna, 2 Dec 2026): an ambassador types name, email and school and gets their own
   registration link (MyEFF eff_reach_night_ref_join: one code per email, the same code if they ask again). The link and
   counts are kept in this browser so they can come back and check (eff_reach_night_ref_stats needs the code and email). */

import { useEffect, useState } from "react";
import { SiteFoot, SiteTop } from "../../myreach/ui";
import { rpc } from "../../scholarships/lib";
import { drawNight, saveNight, type Kind } from "./promo";

type Ref = { ok: boolean; code: string; name: string; link: string; registered: number; attended: number };
const KEY = "reach-night-share";

export default function Share() {
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [school, setSchool] = useState(""); const [hp, setHp] = useState("");
  const [me, setMe] = useState<Ref | null>(null);
  const [prev, setPrev] = useState<{ story?: string; post?: string }>({}); const [busy, setBusy] = useState(false); const [err, setErr] = useState(""); const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || "null") as { code: string; email: string } | null;
      if (s) rpc<Ref | null>("eff_reach_night_ref_stats", { p_code: s.code, p_email: s.email }, 0).then((r) => { if (r) setMe(r); }).catch(() => null);
    } catch { /* private window */ }
  }, []);

  useEffect(() => {
    if (!me) return;
    const first = me.name.trim().split(/\s+/)[0] || "A friend";
    (["story", "post"] as Kind[]).forEach((k) => drawNight(k, first, me.link).then((c) => setPrev((p) => ({ ...p, [k]: c.toDataURL("image/jpeg", 0.82) }))).catch(() => null));
  }, [me]);

  async function go(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const r = await rpc<Ref>("eff_reach_night_ref_join", { p: { name, email, school, website: hp } }, 0);
      if (r.code) { setMe(r); try { localStorage.setItem(KEY, JSON.stringify({ code: r.code, email: email.trim().toLowerCase() })); } catch { /* none */ } }
    } catch (x) { setErr(x instanceof Error ? x.message : "That didn't work. Try again."); }
    setBusy(false);
  }

  const text = me ? `Join me at REACH Night, a free virtual workshop from Esther Funds Foundation on Monday, December 14 at 7 PM ET: every free resource for college students, your own college's help, and one live scholarship and gift cards given on the spot. Register here: ${me.link}` : "";

  return (
    <div className="sc rn">
      <SiteTop />
      <main>
        <section className="rn-hero"><div className="sc-wrap">
          <span className="sc-kick"><span className="dot" />For REACH ambassadors</span>
          <h1>Your REACH Night <em>link</em></h1>
          <p>Share your own link for REACH Night (Monday, December 14 · 7 PM Eastern). Every student who registers through it is counted for you. You earn <b>1 community service hour for sharing</b>, plus <b>1 more hour for every 5 students who attend</b> through your link. You don&rsquo;t host anything: just help get the word out.</p>
        </div></section>
        <section className="sc-wrap rn-body">
          {me ? (
            <div className="rn-done">
              <h2>Here&rsquo;s your link, {me.name.split(" ")[0]} 💜</h2>
              <p className="rn-link"><b>{me.link}</b></p>
              <div className="rn-actions">
                <button className="sc-btn" onClick={() => { navigator.clipboard?.writeText(me.link).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }).catch(() => {}); }}>{copied ? "Copied!" : "Copy my link"}</button>
                {typeof navigator !== "undefined" && "share" in navigator ? <button className="sc-btn ghost" onClick={() => navigator.share({ text }).catch(() => {})}>Share</button> : null}
              </div>
              <div className="rn-stats"><div><b>{me.registered}</b><span>registered through you</span></div><div><b>{me.attended}</b><span>attended</span></div><div><b>{1 + Math.floor(me.attended / 5)}</b><span>service hours so far</span></div></div>
              <p className="sc-small">1 hour for sharing + 1 for every 5 students who attend. {5 - (me.attended % 5)} more attending student{5 - (me.attended % 5) === 1 ? "" : "s"} for your next hour. Attendance is counted after REACH Night.</p>
              <h3 className="rn-gh">Your graphics</h3>
              <p className="sc-small">Made just for you, with your name and a QR code to your link. Post them on your story, your feed and your GroupMes.</p>
              <div className="rn-gfx">
                {(["story", "post"] as Kind[]).map((k) => (
                  <figure key={k} className={`rn-g rn-g-${k}`}>
                    {prev[k] ? <img src={prev[k]} alt={`Your REACH Night ${k}`} /> : <div className="rn-gwait">Drawing…</div>}
                    <button type="button" className="sc-btn" onClick={() => saveNight(k, me.name.trim().split(/\s+/)[0] || "A friend", me.link)}>{k === "story" ? "Save my story" : "Save my post"}</button>
                  </figure>
                ))}
              </div>
              <p className="sc-small">Ready-made message to post or text:</p>
              <p className="rn-msg">{text}</p>
              <p className="sc-small">Come back to this page anytime on this device to see your numbers.</p>
            </div>
          ) : (
            <form className="rn-form rn-card" onSubmit={go}>
              <h2>Get your link</h2>
              <input className="rn-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={hp} onChange={(e) => setHp(e.target.value)} name="website" />
              <label className="sc-field">Your full name<input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
              <label className="sc-field">Your email<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" /></label>
              <label className="sc-field">Your school<input value={school} onChange={(e) => setSchool(e.target.value)} autoComplete="organization" /></label>
              <p className="sc-small">Already got a link? Type the same email and you&rsquo;ll get the same link back.</p>
              {err ? <p className="rn-err" role="alert">{err}</p> : null}
              <button className="sc-btn coral rn-go" disabled={busy}>{busy ? "Getting your link…" : "Get my link"}</button>
            </form>
          )}
        </section>
      </main>
      <SiteFoot />
    </div>
  );
}
