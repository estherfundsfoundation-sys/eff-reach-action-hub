"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { SiteTop, SiteFoot } from "../myreach/ui";
import { count } from "../Count";
import { rpc, readCollege, writeCollege, type College } from "../scholarships/lib";

/* First time here? (14 Dec 2026, Shayna: "in reach we need a first time here? ... an interactive walkthrough of the
   sight"). Eight short stops, one idea each, and something to tap at every stop: the two buttons on every page, the
   six answers on the home page, a live search of her own college, the balance tools, the scholarship labels, and
   where a real person is. Nothing is sent: the stop she is on and the college she picks stay in this browser
   ("reach-tour", "reach-my-college"). When a tool changes, change its line here too. */
const MYEFF = "https://my.estherfundsfoundation.org";
/* The REACH Peer training has its own page; its card on the last stop shows once that page is live. */
const PEER_LIVE = false;
const NEEDS = [
  { k: "balance", g: "🧾", t: "I owe my school money", tool: "Balance Review", href: "/balance", what: "Pick your school, tick what’s on your bill and say what happened. You get what you can ask to have taken off, money you may be owed, and the emails already written." },
  { k: "emergency", g: "🚨", t: "Something happened", tool: "Emergency plan", href: "/emergency", what: "Five questions, then a numbered plan: who to call tonight, what your own campus has, and the words to say." },
  { k: "food", g: "🍎", t: "I need food or a place to stay", tool: "Get Help", href: "/get-help", what: "Help at your college and near it, with a script you can read word for word when you call." },
  { k: "money", g: "🎓", t: "I need money for school", tool: "Match me", href: "/scholarships/match", what: "A few questions, then scholarships you can really get, starting with five to apply for first." },
  { k: "mind", g: "💜", t: "I’m overwhelmed", tool: "One minute to breathe", href: "/experience#ch-c", what: "A one-minute breathing break, then a real person if you want one. In a crisis, SOS is on every page." },
  { k: "behind", g: "📚", t: "I’m falling behind", tool: "The Survival Kit", href: `${MYEFF}/kit`, what: "Grades, classes, how to talk to a professor, and a plan to finish the semester." },
];
const AREAS = ["Help right now", "Balances & holds", "Scholarships & aid", "My college", "Stay enrolled", "Mind & heart", "Career & income"];
const SOS = [["Call or text 988", "Suicide & Crisis Lifeline, any time"], ["Text HOME to 741741", "Crisis Text Line"], ["Call 911", "If you’re in danger"], ["Ask a person at EFF", "Private. A real person answers."]];
const BAL = [
  { t: "Balance Review", s: "Start here", href: "/balance", back: "Your plan: what to ask to have removed, money from your state and federal aid you may be missing, and three emails written for you. About ten minutes." },
  { t: "What you may be owed", s: "Aid you haven’t used", href: "/owed", back: "Up to 15 questions, then the aid moves students miss most, with the exact words and an email for each." },
  { t: "HOLD UP", s: "Read your bill", href: "/holdup", back: "Paste your account summary. It finds your real gap, the date that matters and what to do first." },
  { t: "Balance Screening", s: "A person reads it", href: "/screening", back: "A person at EFF reads your account and sends you a plan and letters. It is mentoring, not money." },
];
const LABELS = [
  { k: "checked", t: "✓ Checked by EFF", cls: "ok", what: "A person at EFF checked the amount, deadline and who can apply on the provider’s own page." },
  { k: "read", t: "Read from their page", cls: "read", what: "REACH read these details off the provider’s page by itself. Usually right, so confirm them there before you apply." },
  { k: "found", t: "Found on their site", cls: "found", what: "A link REACH found. The details haven’t been read yet, so open it and look." },
];
const STOPS = ["Welcome", "Two buttons", "Tell Nia", "Your college", "If you owe money", "Money for school", "A real person", "You’re ready"];
type Hit = { unitid: number; name: string; city: string | null; state: string | null };
type Campus = { name: string; guide: boolean; paths: unknown[]; gems: unknown[] };

export default function Tour() {
  const [i, setI] = useState(0);
  const [ready, setReady] = useState(false);
  const [tapped, setTapped] = useState<"" | "sos" | "menu">("");
  const [seen, setSeen] = useState<Record<string, boolean>>({});
  const [need, setNeed] = useState("");
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [college, setCollege] = useState<College | null>(null);
  const [campus, setCampus] = useState<Campus | null>(null);
  const [flip, setFlip] = useState("");
  const [label, setLabel] = useState("");
  const top = useRef<HTMLDivElement>(null);
  const sx = useRef(0);
  const N = STOPS.length;

  useEffect(() => {
    try { const v = JSON.parse(localStorage.getItem("reach-tour") || "null"); if (v && Number.isInteger(v.i) && v.i > 0 && v.i < N) setI(v.i); } catch { /* private window */ }
    setCollege(readCollege()); setReady(true);
  }, [N]);
  const go = useCallback((n: number) => {
    const to = Math.max(0, Math.min(N - 1, n));
    setI(to);
    try { localStorage.setItem("reach-tour", JSON.stringify({ i: to, done: to === N - 1 })); } catch { /* private window */ }
    if (to === 1) count("first-time", "start");
    if (to === N - 1) count("first-time", "finish");
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [N]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.target as HTMLElement)?.tagName === "INPUT") return; if (e.key === "ArrowRight") go(i + 1); if (e.key === "ArrowLeft") go(i - 1); };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, [i, go]);
  useEffect(() => {
    const v = q.trim();
    if (v.length < 3) { setHits([]); return; }
    const t = setTimeout(() => rpc<Hit[]>("eff_campus_search", { p_q: v }).then((h) => setHits((h || []).slice(0, 6))).catch(() => setHits([])), 220);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => {
    if (!college) { setCampus(null); return; }
    let on = true;
    rpc<Campus | null>("eff_college_gems", { p_unitid: college.unitid }).then((c) => { if (on) setCampus(c); }).catch(() => { if (on) setCampus(null); });
    return () => { on = false; };
  }, [college]);

  const picked = NEEDS.find((n) => n.k === need);
  const ext = (h: string) => /^https?:/.test(h);
  const Go = ({ href, children, cls = "ft-btn" }: { href: string; children: React.ReactNode; cls?: string }) => ext(href) ? <a className={cls} href={href}>{children}</a> : <Link className={cls} href={href}>{children}</Link>;

  return (
    <main className="sc ft">
      <SiteTop />
      <section className="ft-stage" ref={top} onTouchStart={(e) => { sx.current = e.touches[0].clientX; }} onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - sx.current; if (Math.abs(dx) > 70 && (e.target as HTMLElement)?.tagName !== "INPUT") go(i + (dx < 0 ? 1 : -1)); }}>
        <div className="ft-wrap">
          <div className="ft-top"><p className="ft-kick">First time here?</p><p className="ft-count" aria-live="polite">{i + 1} of {N} · {STOPS[i]}</p></div>
          <div className="ft-bar" role="progressbar" aria-valuemin={1} aria-valuemax={N} aria-valuenow={i + 1} aria-label="Where you are in the tour"><i style={{ width: `${((i + 1) / N) * 100}%` }} /></div>

          <div className="ft-card" key={ready ? i : "load"}>
            {i === 0 ? (<>
              <div className="ft-hello"><img src="/xp-nia.webp" alt="" width={720} height={1080} /><p className="ft-bub">Hey, I&rsquo;m Nia. Give me two minutes and you&rsquo;ll know where everything is.</p></div>
              <h1 className="ft-h">Welcome to REACH.</h1>
              <p className="ft-p">REACH is free help for staying in college: what to do next, what to say, and who to ask at your own school.</p>
              <ul className="ft-chips"><li>Free</li><li>No sign-in for the tools</li><li>Most of what you type stays on your phone</li></ul>
              <p className="ft-fine">When something is sent to EFF, like a Balance Screening, REACH tells you first.</p>
            </>) : null}

            {i === 1 ? (<>
              <h2 className="ft-h">Two buttons are on every page.</h2>
              <p className="ft-p">Tap each one to see what it does.</p>
              <div className="ft-mock" aria-label="A picture of the REACH header">
                <span className="ft-pill">REACH</span>
                <button type="button" className={`ft-mbtn${tapped === "menu" ? " on" : ""}`} onClick={() => { setTapped("menu"); setSeen((s) => ({ ...s, menu: true })); }}>☰ Menu</button>
                <button type="button" className={`ft-mbtn sos${tapped === "sos" ? " on" : ""}`} onClick={() => { setTapped("sos"); setSeen((s) => ({ ...s, sos: true })); }}>SOS</button>
              </div>
              {tapped === "sos" ? (<div className="ft-reveal"><h3>SOS is for right now.</h3><ul className="ft-rows">{SOS.map(([t, s]) => <li key={t}><b>{t}</b><span>{s}</span></li>)}</ul><p className="ft-fine">On a real page, one tap calls or texts. You never have to explain yourself first.</p></div>) : null}
              {tapped === "menu" ? (<div className="ft-reveal"><h3>Menu holds everything, in seven places.</h3><ul className="ft-chips dark">{AREAS.map((a) => <li key={a}>{a}</li>)}</ul><p className="ft-fine">If you ever feel lost, open Menu. Every tool is there.</p></div>) : null}
              {!tapped ? <p className="ft-hint">👆 Try SOS first.</p> : seen.sos && seen.menu ? <p className="ft-done">That&rsquo;s both. You can&rsquo;t get lost now.</p> : <p className="ft-hint">Now tap the other one.</p>}
            </>) : null}

            {i === 2 ? (<>
              <h2 className="ft-h">Start by telling Nia what&rsquo;s going on.</h2>
              <p className="ft-p">The home page asks one question. Tap the one closest to your week to see where it takes you.</p>
              <div className="ft-needs">{NEEDS.map((n) => <button type="button" key={n.k} className={need === n.k ? "on" : ""} onClick={() => setNeed(n.k)}><i aria-hidden="true">{n.g}</i><span>{n.t}</span></button>)}</div>
              {picked ? (<div className="ft-reveal"><h3>That opens {picked.tool}.</h3><p>{picked.what}</p><div className="ft-acts"><Go href={picked.href}>Open {picked.tool}</Go></div><p className="ft-fine">Your place in the tour is saved. Come back any time from Menu.</p></div>) : <p className="ft-hint">👆 Pick any one. Nothing is saved or sent.</p>}
            </>) : null}

            {i === 3 ? (<>
              <h2 className="ft-h">Find your own college.</h2>
              <p className="ft-p">REACH has all 6,072 U.S. colleges. For many of them EFF has read the college&rsquo;s own pages and written down the moves: emergency money, holds, food, and who to ask.</p>
              {college ? (
                <div className="ft-reveal">
                  <h3>{college.name}</h3>
                  {campus ? <p>{campus.guide ? `REACH has a guide for your college${campus.paths.length ? `, with ${campus.paths.length} ways to handle a balance or an emergency` : ""}.` : "REACH hasn’t written a guide for your college yet. Every tool still works, and your state’s rules are in Balance Review."}{campus.gems.length ? ` It also knows ${campus.gems.length} fund${campus.gems.length === 1 ? "" : "s"} there made for a balance, an emergency or finishing.` : ""}</p> : <p>Looking it up…</p>}
                  <div className="ft-acts"><Go href={`/my-college/${college.unitid}`}>Open my college&rsquo;s page</Go><button type="button" className="ft-btn ghost" onClick={() => { writeCollege(null); setCollege(null); setQ(""); }}>Change</button></div>
                  <p className="ft-fine">REACH remembers your college on this phone, so Match me and the scholarship list show your school&rsquo;s own scholarships.</p>
                </div>
              ) : (<>
                <label className="ft-field">Your college<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Start typing your school" autoComplete="off" /></label>
                {hits.length ? <ul className="ft-hits">{hits.map((h) => <li key={h.unitid}><button type="button" onClick={() => { const c = { unitid: h.unitid, name: h.name, state: h.state }; writeCollege(c); setCollege(c); setHits([]); }}><b>{h.name}</b><span>{[h.city, h.state].filter(Boolean).join(", ")}</span></button></li>)}</ul> : <p className="ft-hint">👆 Type three letters. You can skip this and do it later.</p>}
              </>)}
            </>) : null}

            {i === 4 ? (<>
              <h2 className="ft-h">If you owe your school money.</h2>
              <p className="ft-p">Four tools, in the order to use them. Tap one to see what you get.</p>
              <div className="ft-flips">{BAL.map((b, n) => (
                <button type="button" key={b.t} className={flip === b.t ? "on" : ""} onClick={() => setFlip(flip === b.t ? "" : b.t)} aria-expanded={flip === b.t}>
                  <em>{n + 1}</em><span><b>{b.t}</b><small>{b.s}</small></span>
                  {flip === b.t ? <span className="ft-back">{b.back}</span> : null}
                </button>))}</div>
              {flip ? <div className="ft-acts"><Go href={BAL.find((b) => b.t === flip)!.href}>Open {flip}</Go></div> : <p className="ft-hint">👆 Tap a card.</p>}
              <p className="ft-fine">REACH shows you what to ask for. Your school makes the decisions.</p>
            </>) : null}

            {i === 5 ? (<>
              <h2 className="ft-h">Money for school.</h2>
              <p className="ft-p"><b>Match me</b> asks a few questions and shows scholarships you can really get. <b>Apply With Me</b> builds each application with you, and you press submit. Every scholarship wears one of three labels. Tap one.</p>
              <div className="ft-labels">{LABELS.map((l) => <button type="button" key={l.k} className={`${l.cls}${label === l.k ? " on" : ""}`} onClick={() => setLabel(l.k)}>{l.t}</button>)}</div>
              {label ? <div className="ft-reveal"><p>{LABELS.find((l) => l.k === label)!.what}</p></div> : <p className="ft-hint">👆 So you always know how sure REACH is.</p>}
              <div className="ft-acts"><Go href="/scholarships/match">Open Match me</Go><Go href="/apply-with-me" cls="ft-btn ghost">Apply With Me</Go></div>
            </>) : null}

            {i === 6 ? (<>
              <h2 className="ft-h">A real person, and your privacy.</h2>
              <ul className="ft-rows light">
                <li><b>Ask a person at EFF</b><span>The Lighthouse is private. A real person reads it and answers.</span></li>
                <li><b>Balance Screening</b><span>A person reads your account and sends a plan. Mentoring, not money.</span></li>
                <li><b>My REACH account</b><span>Only needed when you apply, save your work or ask a person to review. You sign in with an emailed code, never a password.</span></li>
              </ul>
              <p className="ft-warn">REACH never asks for your Social Security number, your FSA ID or any password. If a page does, it isn&rsquo;t REACH.</p>
              <div className="ft-acts"><Go href={`${MYEFF}/lighthouse`}>Ask a person</Go><Go href="/account" cls="ft-btn ghost">My REACH</Go></div>
            </>) : null}

            {i === 7 ? (<>
              <h2 className="ft-h">You&rsquo;re ready.</h2>
              <p className="ft-p">Where do you want to start?</p>
              <div className="ft-needs links">{NEEDS.map((n) => ext(n.href) ? <a key={n.k} href={n.href}><i aria-hidden="true">{n.g}</i><span>{n.t}</span></a> : <Link key={n.k} href={n.href}><i aria-hidden="true">{n.g}</i><span>{n.t}</span></Link>)}</div>
              <div className="ft-tip"><b>Keep REACH one tap away.</b><span>On an iPhone, tap Share, then Add to Home Screen. On Android, tap the three dots, then Add to Home screen.</span></div>
              {PEER_LIVE ? <div className="ft-tip peer"><b>Know someone who&rsquo;s struggling?</b><span>Learn how to help a friend stay in school, and earn your REACH Peer certificate.</span><Link className="ft-btn" href="/peer">Take the REACH Peer training</Link></div> : null}
            </>) : null}
          </div>

          <div className="ft-nav">
            <button type="button" className="ft-btn ghost onstage" onClick={() => go(i - 1)} disabled={i === 0}>← Back</button>
            {i < N - 1 ? <button type="button" className="ft-btn next" onClick={() => go(i + 1)}>{i === 0 ? "Start the tour" : "Next"} →</button> : <Link className="ft-btn next" href="/">Go to REACH home</Link>}
          </div>
          {i < N - 1 ? <p className="ft-skip"><Link href="/">Skip the tour</Link></p> : <p className="ft-skip"><button type="button" onClick={() => go(0)}>Take the tour again</button></p>}
        </div>
      </section>
      <SiteFoot />
    </main>
  );
}
