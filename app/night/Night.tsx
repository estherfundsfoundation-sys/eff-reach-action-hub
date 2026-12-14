"use client";

/* REACH Night (Shayna, 1-2 Dec 2026): a free virtual REACH workshop on Monday 14 Dec 2026 at 7 PM ET. Registration asks
   the kind of student, the college (every US college, from MyEFF's eff_campus_search), what they want to learn and what
   they're struggling with, plus an opt-in to the EFF Newsletter. Saved by MyEFF's anon eff_reach_night_register into
   eff_reach_night_regs; the join link is emailed the day of the workshop, never shown here. */

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { SiteFoot, SiteTop } from "../myreach/ui";
import { rpc } from "../scholarships/lib";

type Hit = { unitid: number; name: string; city: string | null; state: string | null };
type Info = { title: string; starts_at: string; minutes: number; open: boolean; registered: number };

const TYPES = [
  "First-year college student",
  "Continuing undergraduate",
  "Transfer student",
  "Community college student",
  "Online student",
  "Returning or adult student",
  "Graduate student",
  "High school senior starting college soon",
];
const ABOUT = ["First in my family to go to college", "Working while in school", "Student parent", "Paying my own way", "Student veteran", "Foster care experience", "International or immigrant student", "Living with a disability"];
const LEARN = [
  "Emergency help (bills, rent, the EFF Emergency Grant)",
  "Paying a balance or clearing a hold",
  "Financial aid and the FAFSA",
  "Scholarships and how to apply",
  "Food, housing and other basic needs",
  "What my own college offers",
  "Staying enrolled and academic help",
  "Mental health and wellbeing",
  "Careers and internships",
  "Getting involved with EFF in 2027",
];
const STRUGGLES = [
  "A balance or registration hold",
  "Rent or housing",
  "Food",
  "Bills or transportation",
  "Financial aid problems",
  "Grades or academic standing",
  "Stress, anxiety or mental health",
  "Balancing work and school",
  "Family responsibilities",
  "Feeling alone on campus",
  "Nothing right now",
];

const START = "2026-12-15T00:00:00Z";
function ics() {
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Esther Funds Foundation//REACH Night//EN", "BEGIN:VEVENT",
    "UID:reach-night-2026-12@estherfundsfoundation.org", "DTSTAMP:20261202T000000Z", "DTSTART:20261215T000000Z", "DTEND:20261215T013000Z",
    "SUMMARY:REACH Night: Everything Within Reach (EFF)", "DESCRIPTION:Free virtual workshop from Esther Funds Foundation. Join from a computer and bring your phone. The link to join comes by email the day of the workshop.",
    "URL:https://reach.estherfundsfoundation.org/night", "BEGIN:VALARM", "TRIGGER:-PT1H", "ACTION:DISPLAY", "DESCRIPTION:REACH Night starts in one hour", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([body], { type: "text/calendar" }));
  a.download = "reach-night.ics";
  a.click();
}

function toggle(list: string[], v: string) { return list.includes(v) ? list.filter((x) => x !== v) : [...list, v]; }

export default function Night() {
  const sp = useSearchParams();
  const [info, setInfo] = useState<Info | null>(null);
  const [first, setFirst] = useState(""); const [last, setLast] = useState(""); const [email, setEmail] = useState("");
  const [type, setType] = useState(""); const [about, setAbout] = useState<string[]>([]);
  const [q, setQ] = useState(""); const [hits, setHits] = useState<Hit[]>([]); const [college, setCollege] = useState<Hit | null>(null); const [typed, setTyped] = useState(false);
  const [learn, setLearn] = useState<string[]>([]); const [struggles, setStruggles] = useState<string[]>([]); const [other, setOther] = useState("");
  const [news, setNews] = useState(true); const [ready, setReady] = useState(false); const [hp, setHp] = useState("");
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(""); const [done, setDone] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { rpc<Info>("eff_reach_night_public", {}, 60).then(setInfo).catch(() => null); }, []);
  useEffect(() => { if (sp.get("ics")) ics(); }, [sp]);
  /* An ambassador's personal link (?a=<code>): kept for this browser so it still counts if the student comes back later. */
  const [ref, setRef] = useState("");
  const [aq, setAq] = useState("");
  const [ambs, setAmbs] = useState<{ code: string; name: string; school: string | null }[]>([]);
  useEffect(() => { rpc<{ code: string; name: string; school: string | null }[]>("eff_reach_night_ambassadors", {}, 300).then((r) => setAmbs(r || [])).catch(() => null); }, []);
  useEffect(() => {
    const a = (sp.get("a") || "").trim().slice(0, 40);
    try { if (a) localStorage.setItem("reach-night-ref", a); setRef(a || localStorage.getItem("reach-night-ref") || ""); } catch { setRef(a); }
  }, [sp]);
  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (college || typed || q.trim().length < 2) { setHits([]); return; }
    timer.current = setTimeout(() => { rpc<Hit[]>("eff_campus_search", { p_q: q.trim(), p_state: null }, 300).then((h) => setHits(h.slice(0, 7))).catch(() => setHits([])); }, 250);
  }, [q, college, typed]);

  async function send(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (!college && !(typed && q.trim().length >= 3)) { setErr("Choose your college from the list (or tap \"My college isn't listed\")."); return; }
    setBusy(true);
    try {
      const r = await rpc<{ ok: boolean; first_name?: string }>("eff_reach_night_register", { p: {
        first_name: first, last_name: last, email, student_type: type, about_me: about,
        unitid: college?.unitid ?? null, college: college?.name ?? q.trim(), college_state: college?.state ?? null,
        learn, struggles, other, newsletter: news, ready_ok: ready, website: hp, ref: ref || null,
      } }, 0);
      setDone(r.first_name || first);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (x) { setErr(x instanceof Error ? x.message : "That didn't go through. Try again."); }
    setBusy(false);
  }

  const closed = info && !info.open;
  const inviter = ambs.find((x) => x.code.toUpperCase() === ref.toUpperCase())?.name || null;
  const [days, setDays] = useState<number | null>(null);
  useEffect(() => {
    const start = new Date(info?.starts_at || "2026-12-15T00:00:00Z").getTime();
    const ymd = (t: number) => new Date(t).toLocaleDateString("en-CA", { timeZone: "America/New_York" });
    const d = Math.round((Date.parse(ymd(start)) - Date.parse(ymd(Date.now()))) / 86400000);
    setDays(d);
  }, [info]);

  return (
    <div className="sc rn">
      <SiteTop />
      <main>
        <section className="rn-hero"><div className="sc-wrap rn-heroin">
          {inviter ? <p className="rn-inviter">💜 <b>{inviter}</b> invited you</p> : null}
          <span className="rn-kick">Free virtual workshop · by Esther Funds Foundation</span>
          <h1 className="rn-title"><span>REACH</span><span>NIGHT</span></h1>
          <p className="rn-tag">Everything Within Reach</p>
          <div className="rn-date">
            <div><b>Mon, Dec 14</b><span>7 PM Eastern · 6 PM Central</span></div>
            {days !== null && days >= 0 ? <div className="rn-count"><b>{days === 0 ? "Tonight" : days}</b><span>{days === 0 ? "see you at 7" : days === 1 ? "day to go" : "days to go"}</span></div> : null}
          </div>
          <p className="rn-lead">Before you head back for spring, spend one evening with EFF. We&rsquo;ll walk through every free resource REACH has for college students, look up what <b>your own college</b> offers, and share ways to get involved in 2027.</p>
          <a className="rn-jump" href="#register">Save my seat ↓</a>
          <p style={{ marginTop: 14 }}><Link href="/night/toolkit" style={{ color: "#fff", fontWeight: 700 }}>Open your REACH Night toolkit →</Link></p>
        </div></section>

        <section className="sc-wrap rn-get">
          <div><i>🧭</i><b>Every free resource</b><span>Money, food, housing, holds, mental health: where to go and what to say.</span></div>
          <div><i>🏫</i><b>Your own college</b><span>We&rsquo;ll have your school&rsquo;s help ready on REACH before the night.</span></div>
          <div><i>🎁</i><b>One live scholarship, plus gift cards</b><span>One student who attends live walks away with a scholarship, and we&rsquo;re giving away gift cards too. Join from a computer, play along on your phone.</span></div>
        </section>

        <section className="sc-wrap rn-body" id="register">
          {done ? (
            <div className="rn-done" role="status">
              <h2>You&rsquo;re in, {done}! 🎉</h2>
              <p>We&rsquo;ll email you the link to join on the day of the workshop, Monday, December 14. Keep an eye on your inbox (and your spam folder).</p>
              <p><b>Remember:</b> join from a computer and have your phone with you. You&rsquo;ll answer questions and enter the live scholarship and gift card drawings on your phone.</p>
              <div className="rn-actions">
                <button className="sc-btn" onClick={ics}>Add to my calendar</button>
                <Link className="sc-btn ghost" href="/my-college">Look up my college now</Link>
              </div>
            </div>
          ) : closed ? (
            <div className="rn-done"><h2>Registration is closed.</h2><p>Thank you for your interest. Everything we covered is on REACH anytime: start at <Link href="/start">Start here</Link>.</p></div>
          ) : (
            <form className="rn-form" onSubmit={send}>
              <h2>Save your seat</h2>
              <p className="sc-small">Takes about two minutes. Your answers help us make sure your college&rsquo;s resources are on REACH before the workshop.</p>
              <input className="rn-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={hp} onChange={(e) => setHp(e.target.value)} name="website" />

              <fieldset><legend>About you</legend>
                <div className="rn-row">
                  <label className="sc-field">First name<input required value={first} onChange={(e) => setFirst(e.target.value)} autoComplete="given-name" /></label>
                  <label className="sc-field">Last name<input value={last} onChange={(e) => setLast(e.target.value)} autoComplete="family-name" /></label>
                </div>
                <label className="sc-field">Email (we&rsquo;ll send the join link here)<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" /></label>
              </fieldset>

              <fieldset><legend>What kind of student are you?</legend>
                <div className="rn-choices">{TYPES.map((t) => <label key={t} className={type === t ? "on" : ""}><input type="radio" name="type" checked={type === t} onChange={() => setType(t)} />{t}</label>)}</div>
                <p className="rn-sub">What&rsquo;s true about you? <span>(optional, choose any)</span></p>
                <div className="rn-choices">{ABOUT.map((t) => <label key={t} className={about.includes(t) ? "on" : ""}><input type="checkbox" checked={about.includes(t)} onChange={() => setAbout(toggle(about, t))} />{t}</label>)}</div>
              </fieldset>

              <fieldset><legend>What college do you attend?</legend>
                {college ? (
                  <p className="rn-picked">✓ <b>{college.name}</b>{college.state ? `, ${college.state}` : ""} <button type="button" onClick={() => { setCollege(null); setQ(""); }}>Change</button></p>
                ) : (<>
                  <label className="sc-field">Type your college&rsquo;s name<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Like Florida A&M or Tuskegee" autoComplete="off" /></label>
                  {hits.length ? <ul className="rn-hits">{hits.map((h) => <li key={h.unitid}><button type="button" onClick={() => { setCollege(h); setHits([]); }}><b>{h.name}</b><span>{[h.city, h.state].filter(Boolean).join(", ")}</span></button></li>)}</ul> : null}
                  <label className="rn-check"><input type="checkbox" checked={typed} onChange={(e) => setTyped(e.target.checked)} /> My college isn&rsquo;t listed (use what I typed)</label>
                </>)}
              </fieldset>

              <fieldset><legend>What do you want to learn?</legend>
                <div className="rn-choices">{LEARN.map((t) => <label key={t} className={learn.includes(t) ? "on" : ""}><input type="checkbox" checked={learn.includes(t)} onChange={() => setLearn(toggle(learn, t))} />{t}</label>)}</div>
              </fieldset>

              <fieldset><legend>What are you struggling with right now? <span>(optional, private)</span></legend>
                <div className="rn-choices">{STRUGGLES.map((t) => <label key={t} className={struggles.includes(t) ? "on" : ""}><input type="checkbox" checked={struggles.includes(t)} onChange={() => setStruggles(toggle(struggles, t))} />{t}</label>)}</div>
                <label className="sc-field">Anything else you want us to know or cover? <span className="sc-small">(optional)</span><textarea rows={3} maxLength={1000} value={other} onChange={(e) => setOther(e.target.value)} /></label>
                <p className="sc-small">Only EFF staff see this, and it&rsquo;s never shared on screen. If you need help right now, visit <Link href="/emergency">REACH Emergency</Link>. If you&rsquo;re in danger or thinking about hurting yourself, call or text 988, or call 911.</p>
              </fieldset>

              <fieldset><legend>Did an EFF ambassador invite you? <span>(optional)</span></legend>
                {(() => {
                  const picked = ambs.find((x) => x.code.toUpperCase() === ref.toUpperCase());
                  const pick = (code: string) => { setRef(code); setAq(""); try { localStorage.setItem("reach-night-ref", code); } catch { /* none */ } };
                  if (picked) return <p className="rn-picked">✓ <b>{picked.name}</b>{picked.school ? ` · ${picked.school}` : ""} <button type="button" onClick={() => pick("")}>Change</button></p>;
                  const t = aq.trim().toLowerCase();
                  const hitsA = t.length < 2 ? [] : ambs.filter((x) => (x.name + " " + (x.school || "")).toLowerCase().includes(t)).slice(0, 8);
                  return (<>
                    <label className="sc-field">Type the ambassador&rsquo;s name<input value={aq} onChange={(e) => setAq(e.target.value)} placeholder="First name or school" autoComplete="off" /></label>
                    {hitsA.length ? <ul className="rn-hits">{hitsA.map((x) => <li key={x.code}><button type="button" onClick={() => pick(x.code)}><b>{x.name}</b><span>{x.school || "EFF ambassador"}</span></button></li>)}</ul> : t.length >= 2 ? <p className="sc-small">No ambassador by that name yet. That&rsquo;s okay, you can still register.</p> : null}
                  </>);
                })()}
              </fieldset>

              <fieldset className="rn-last">
                <label className="rn-check"><input type="checkbox" checked={ready} onChange={(e) => setReady(e.target.checked)} /> <span><b>I&rsquo;ll join from a computer and have my phone with me.</b> The workshop is on the computer; you&rsquo;ll play along and enter the live scholarship and gift card drawings on your phone.</span></label>
                <label className="rn-check"><input type="checkbox" checked={news} onChange={(e) => setNews(e.target.checked)} /> <span>Yes, send me the <b>EFF Newsletter</b> with new resources, grants and events. (Optional. Unsubscribe anytime.)</span></label>
              </fieldset>

              {err ? <p className="rn-err" role="alert">{err}</p> : null}
              <button className="sc-btn coral rn-go" disabled={busy || !ready}>{busy ? "Saving…" : "Register for REACH Night"}</button>
              <p className="sc-small">Free. One scholarship and gift cards are given live, on the spot, to students who attend; details are shared during the workshop. Esther Funds Foundation is a 501(c)(3) nonprofit.</p>
            </form>
          )}
        </section>
      </main>
      <SiteFoot />
    </div>
  );
}
