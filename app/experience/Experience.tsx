"use client";

/* REACH, the experience (14 Dec 2026, Shayna: "I LOVE THIS DIGITAL EXPERIENCE WE COULD BUILD", after Active Minds'
   A.S.K.). A guided scroll story in REACH's own five letters, with REACH's own characters: Jordan is about to leave
   school, and Nia walks the student through Reach out, Engage, Access, Care, Hold on. Each chapter ends in one small
   thing to DO, and the doing hands her to a real REACH tool. Built phone first. SOS is always one tap away, and Calm
   mode (on by itself for reduced motion) shows the same story as a plain page with no movement.
   Nothing is sent anywhere: her college, what's on her plate and her 48-hour step stay in localStorage "reach-xp". */

import { count } from "../Count";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { rpc } from "../scholarships/lib";
import { AREAS, CHAPTERS, JORDAN, NIA, PLATES, PRACTICE, SOS, type Chapter, type Tool } from "./content";

type Hit = { unitid: number; name: string; city: string | null; state: string | null };
type Saved = { college?: { unitid: number; name: string } | null; plates?: string[]; step?: string | null };
const KEY = "reach-xp";

/* A pinned scene: the section is `screens` tall, its stage sticks, and --p runs 0→1 as she scrolls through it. */
function Scene({ screens, steps, className, children, id }: { screens: number; steps: number; className?: string; children: React.ReactNode; id?: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    let raf = 0;
    const tick = () => {
      raf = 0;
      const r = el.getBoundingClientRect(); const span = r.height - window.innerHeight;
      const p = span <= 0 ? 1 : Math.min(1, Math.max(0, -r.top / span));
      el.style.setProperty("--p", p.toFixed(4));
      el.dataset.step = String(Math.min(steps, Math.floor(p * (steps + 0.999))));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(tick); };
    tick(); window.addEventListener("scroll", on, { passive: true }); window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); if (raf) cancelAnimationFrame(raf); };
  }, [steps]);
  return <section ref={ref} id={id} className={`xp-scene ${className || ""}`} style={{ ["--screens" as string]: screens }} data-step="0"><div className="xp-stage">{children}</div></section>;
}

function ToolCard({ t }: { t: Tool }) {
  const ext = t.href.startsWith("http");
  const body = <><b>{t.t}</b><span>{t.s}</span><em aria-hidden>→</em></>;
  return ext ? <a className="xp-tool" href={t.href} target="_blank" rel="noopener noreferrer">{body}</a> : <Link className="xp-tool" href={t.href}>{body}</Link>;
}

/* Chapter one: pick what Jordan sends. A strong pick moves on; any other pick gets a kind note and another try. */
function Practice() {
  const [turn, setTurn] = useState(0); const [pick, setPick] = useState<number | null>(null);
  const done = turn >= PRACTICE.length;
  if (done) return (
    <div className="xp-ex">
      <p className="xp-exk">Practice</p>
      <div className="xp-chat"><p className="xp-msg nia"><b>Nia</b>That&rsquo;s it. Two sentences, and Jordan still has his classes. You can do exactly this.</p></div>
      <div className="xp-tools"><ToolCard t={{ href: "/practice", t: "Practice the Conversation", s: "Rehearse the real talk with financial aid, a professor or a boss." }} /><ToolCard t={{ href: "/balance", t: "Get my own emails written", s: "Balance Review writes three for your school." }} /></div>
      <button type="button" className="xp-link" onClick={() => { setTurn(0); setPick(null); }}>Practice again</button>
    </div>
  );
  const cur = PRACTICE[turn]; const chosen = pick === null ? null : cur.choices[pick];
  return (
    <div className="xp-ex">
      <p className="xp-exk">Practice · {turn + 1} of {PRACTICE.length}</p>
      <div className="xp-chat" aria-live="polite">
        <p className="xp-msg nia"><b>Nia</b>{cur.nia}</p>
        {chosen ? <><p className="xp-msg me">{chosen.text}</p><p className={`xp-msg nia ${chosen.ok ? "good" : "soft"}`}><b>Nia</b>{chosen.note}</p></> : null}
      </div>
      {!chosen ? <div className="xp-choices" role="group" aria-label="Pick a reply">{cur.choices.map((c, i) => <button type="button" key={i} onClick={() => setPick(i)}>{c.text}</button>)}</div>
        : chosen.ok ? <button type="button" className="xp-btn" onClick={() => { setTurn(turn + 1); setPick(null); }}>{turn + 1 < PRACTICE.length ? "Next" : "Finish"}</button>
        : <button type="button" className="xp-btn ghost" onClick={() => setPick(null)}>Try another line</button>}
    </div>
  );
}

/* Chapter two: find her college; it stays on her phone and opens its REACH guide. */
function College({ saved, save }: { saved: Saved; save: (s: Saved) => void }) {
  const [q, setQ] = useState(""); const [hits, setHits] = useState<Hit[]>([]); const [busy, setBusy] = useState(false);
  useEffect(() => {
    const t = q.trim(); if (t.length < 2) { setHits([]); return; }
    setBusy(true);
    const h = setTimeout(async () => { try { setHits(((await rpc("eff_campus_search", { p_q: t })) as Hit[] || []).slice(0, 5)); } catch { setHits([]); } setBusy(false); }, 250);
    return () => clearTimeout(h);
  }, [q]);
  if (saved.college) return (
    <div className="xp-ex">
      <p className="xp-exk">Your college</p>
      <p className="xp-big">{saved.college.name}</p>
      <div className="xp-tools"><ToolCard t={{ href: `/my-college/${saved.college.unitid}`, t: "Open my college's guide", s: "Emergency money, holds, food, housing and who to ask." }} /></div>
      <button type="button" className="xp-link" onClick={() => save({ ...saved, college: null })}>Change my college</button>
    </div>
  );
  return (
    <div className="xp-ex">
      <p className="xp-exk">Try it</p>
      <label className="xp-field">Type your college<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Start typing your school" autoComplete="off" /></label>
      {hits.length ? <ul className="xp-hits">{hits.map((h) => <li key={h.unitid}><button type="button" onClick={() => { save({ ...saved, college: { unitid: h.unitid, name: h.name } }); setQ(""); }}><b>{h.name}</b><span>{[h.city, h.state].filter(Boolean).join(", ")}</span></button></li>)}</ul>
        : q.trim().length >= 2 && !busy ? <p className="xp-small">No college by that name yet. Try fewer letters.</p> : null}
      <p className="xp-small">Every U.S. college is here. It stays on this phone.</p>
    </div>
  );
}

/* Chapter three: what's on her plate → the right tools. */
function Plate({ saved, save }: { saved: Saved; save: (s: Saved) => void }) {
  const on = saved.plates || [];
  const flip = (k: string) => save({ ...saved, plates: on.includes(k) ? on.filter((x) => x !== k) : [...on, k] });
  const tools = PLATES.filter((p) => on.includes(p.key)).flatMap((p) => p.tools);
  return (
    <div className="xp-ex">
      <p className="xp-exk">Try it</p>
      <p className="xp-q">What&rsquo;s on your plate? Tap all that fit.</p>
      <div className="xp-chips" role="group" aria-label="What's on your plate">{PLATES.map((p) => <button type="button" key={p.key} aria-pressed={on.includes(p.key)} onClick={() => flip(p.key)}>{p.label}</button>)}</div>
      {tools.length ? <div className="xp-tools" aria-live="polite">{tools.map((t) => <ToolCard key={t.href} t={t} />)}</div> : null}
    </div>
  );
}

/* Chapter four: one minute of breathing. In Calm mode the ring stays still and only the words change. */
function Breathe() {
  const [n, setN] = useState(-1); // seconds since start; -1 = not started
  useEffect(() => { if (n < 0 || n >= 48) return; const t = setTimeout(() => setN(n + 1), 1000); return () => clearTimeout(t); }, [n]);
  const phase = n < 0 ? "ready" : n >= 48 ? "done" : ["in", "hold", "out"][Math.floor((n % 12) / 4)];
  const left = n < 0 || n >= 48 ? 0 : 4 - (n % 4);
  const word = phase === "in" ? "Breathe in" : phase === "hold" ? "Hold" : phase === "out" ? "Breathe out" : phase === "done" ? "That's one minute for you." : "One minute. Just you.";
  return (
    <div className="xp-ex xp-breathe">
      <p className="xp-exk">Try it</p>
      <div className={`xp-ring ${phase}`} aria-hidden><span>{left || ""}</span></div>
      <p className="xp-big" aria-live="polite">{word}</p>
      {phase === "ready" || phase === "done" ? <button type="button" className="xp-btn" onClick={() => setN(0)}>{phase === "done" ? "Once more" : "Start"}</button> : <button type="button" className="xp-link" onClick={() => setN(-1)}>Stop</button>}
      <div className="xp-tools"><ToolCard t={{ href: "https://selah.estherfundsfoundation.org", t: "Selah", s: "A quiet space with calming sound. Nothing is recorded." }} /><ToolCard t={{ href: "https://my.estherfundsfoundation.org/lighthouse", t: "Talk to a person", s: "Ask EFF privately. A real person answers." }} /></div>
    </div>
  );
}

function ics(step: string) {
  const d = new Date(Date.now() + 86400000); d.setHours(10, 0, 0, 0);
  const f = (x: Date) => x.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const e = new Date(d.getTime() + 30 * 60000);
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//REACH//Hold on//EN", "BEGIN:VEVENT", `UID:${Date.now()}@reach.estherfundsfoundation.org`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(d)}`, `DTEND:${f(e)}`, `SUMMARY:My REACH step: ${step.replace(/[,;]/g, " ")}`, "DESCRIPTION:One step. You said you would. reach.estherfundsfoundation.org", "BEGIN:VALARM", "TRIGGER:-PT15M", "ACTION:DISPLAY", "DESCRIPTION:Your REACH step", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type: "text/calendar" })); a.download = "my-reach-step.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* Chapter five: one step in the next 48 hours, built from what she ticked. */
function Hold({ saved, save }: { saved: Saved; save: (s: Saved) => void }) {
  const mine = PLATES.filter((p) => (saved.plates || []).includes(p.key)).map((p) => p.step);
  const steps = [...mine, "Tell one person what's going on.", "Open my college's guide and read one section."].slice(0, 5);
  return (
    <div className="xp-ex">
      <p className="xp-exk">Your step</p>
      <p className="xp-q">In the next 48 hours, I will…</p>
      <div className="xp-steps" role="radiogroup" aria-label="Pick one step">{steps.map((s) => <button type="button" key={s} role="radio" aria-checked={saved.step === s} onClick={() => save({ ...saved, step: s })}>{s}</button>)}</div>
      {saved.step ? <><button type="button" className="xp-btn" onClick={() => ics(saved.step!)}>Remind me tomorrow at 10</button><p className="xp-small">Saved on this phone. Nobody else sees it.</p></> : null}
    </div>
  );
}

const EX: Record<string, (p: { saved: Saved; save: (s: Saved) => void }) => React.ReactNode> = {
  r: () => <Practice />, e: (p) => <College {...p} />, a: (p) => <Plate {...p} />, c: () => <Breathe />, h: (p) => <Hold {...p} />,
};

function ChapterBlock({ c, i, saved, save }: { c: Chapter; i: number; saved: Saved; save: (s: Saved) => void }) {
  return (
    <>
      <Scene screens={2.2} steps={2} className={`xp-title k-${c.key}`} id={`ch-${c.key}`}>
        <span className="xp-pill">{c.n}</span>
        <span className="xp-letter" aria-hidden>{c.letter}</span>
        <h2 className="xp-word">{c.word}</h2>
        <p className="xp-line">{c.line}</p>
      </Scene>
      <section className={`xp-body k-${c.key}`} aria-label={c.word}>
        <div className="xp-wrap">
          <p className="xp-lede">{c.body}</p>
          {EX[c.key]({ saved, save })}
          {i < CHAPTERS.length - 1 ? <p className="xp-on" aria-hidden>Keep scrolling ↓</p> : null}
        </div>
      </section>
    </>
  );
}

export default function Experience() {
  const [calm, setCalm] = useState(false); const [sos, setSos] = useState(false); const [menu, setMenu] = useState(false);
  const [saved, setSaved] = useState<Saved>({}); const [at, setAt] = useState(-1);
  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem(KEY) || "{}"); if (s && typeof s === "object") setSaved(s); } catch { /* none */ }
    try { const c = localStorage.getItem("reach-calm"); setCalm(c ? c === "1" : window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch { /* none */ }
  }, []);
  const save = useCallback((s: Saved) => { setSaved(s); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* none */ } }, []);
  const flipCalm = () => { const v = !calm; setCalm(v); try { localStorage.setItem("reach-calm", v ? "1" : "0"); } catch { /* none */ } };
  useEffect(() => {
    const on = () => { let cur = -1; CHAPTERS.forEach((c, i) => { const el = document.getElementById(`ch-${c.key}`); if (el && el.getBoundingClientRect().top < window.innerHeight * 0.5) cur = i; }); setAt(cur); if (cur >= 0) count("experience", "start"); if (cur === CHAPTERS.length - 1) count("experience"); };
    on(); window.addEventListener("scroll", on, { passive: true }); return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    if (!sos && !menu) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setSos(false); setMenu(false); } };
    document.addEventListener("keydown", esc); return () => document.removeEventListener("keydown", esc);
  }, [sos, menu]);

  return (
    <div className={`xp${calm ? " calm" : ""}`}>
      <header className="xp-top">
        <Link href="/" className="xp-brand" aria-label="REACH home">REACH</Link>
        <span className="xp-topr">
          <button type="button" className="xp-ic" aria-expanded={menu} aria-label="Menu" onClick={() => setMenu(!menu)}><i /><i /></button>
          <button type="button" className={`xp-ic calm${calm ? " on" : ""}`} aria-pressed={calm} onClick={flipCalm} title="Calm mode: no motion">Calm</button>
          <button type="button" className="xp-sos" onClick={() => setSos(true)}>SOS</button>
        </span>
      </header>

      {menu ? <nav className="xp-menu" aria-label="REACH">{AREAS.map((a) => a.href.startsWith("http") ? <a key={a.t} href={a.href}><b>{a.t}</b><span>{a.s}</span></a> : <Link key={a.t} href={a.href}><b>{a.t}</b><span>{a.s}</span></Link>)}<Link href="/resources"><b>Every tool</b><span>Search all of REACH</span></Link></nav> : null}

      {sos ? (
        <div className="xp-sheet" role="dialog" aria-modal="true" aria-label="Help right now" onClick={() => setSos(false)}>
          <div onClick={(e) => e.stopPropagation()}>
            <h2>You&rsquo;re not alone right now.</h2>
            {SOS.map((s) => <a key={s.t} href={s.href}><b>{s.t}</b><span>{s.s}</span></a>)}
            <button type="button" className="xp-link" onClick={() => setSos(false)}>Close</button>
          </div>
        </div>
      ) : null}

      <main>
        <Scene screens={2.6} steps={2} className="xp-open">
          <div className="xp-glow" aria-hidden />
          <p className="xp-pre">The best way to stay in college is to</p>
          <h1 className="xp-reach" aria-label="REACH">{"REACH".split("").map((l, i) => <span key={i} style={{ ["--i" as string]: i }}>{l}</span>)}<i aria-hidden>.</i></h1>
          <p className="xp-scroll" aria-hidden>Scroll to start</p>
        </Scene>

        <Scene screens={4} steps={3} className="xp-who jordan">
          <img className="xp-char" src="/xp-jordan.webp" alt="Jordan, a college student holding his phone and a stack of papers, looking worried" width={720} height={1080} />
          <div className="xp-bubbles">{JORDAN.map((t, i) => <p key={i} className="xp-bub" data-i={i + 1}>{t}</p>)}</div>
          <p className="xp-cap">This is Jordan. Maybe you know this night.</p>
        </Scene>

        <Scene screens={4} steps={3} className="xp-who nia">
          <img className="xp-char" src="/xp-nia.webp" alt="Nia, a college student with a yellow backpack, smiling" width={720} height={1080} />
          <div className="xp-bubbles">{NIA.map((t, i) => <p key={i} className="xp-bub" data-i={i + 1}>{t}</p>)}</div>
        </Scene>

        {CHAPTERS.map((c, i) => <ChapterBlock key={c.key} c={c} i={i} saved={saved} save={save} />)}

        <section className="xp-end">
          <div className="xp-wrap">
            <p className="xp-pill light">You reached.</p>
            <h2>Jordan stayed.<br />So can you.</h2>
            {saved.college || saved.step ? (
              <div className="xp-plan">
                <p className="xp-exk">My REACH plan</p>
                {saved.college ? <p><span>My college</span><b>{saved.college.name}</b></p> : null}
                {saved.step ? <p><span>My next 48 hours</span><b>{saved.step}</b></p> : null}
                <button type="button" className="xp-link light" onClick={() => save({})}>Erase from this phone</button>
              </div>
            ) : null}
            <div className="xp-areas">{AREAS.map((a) => a.href.startsWith("http") ? <a key={a.t} href={a.href}><b>{a.t}</b><span>{a.s}</span></a> : <Link key={a.t} href={a.href}><b>{a.t}</b><span>{a.s}</span></Link>)}</div>
            <blockquote>&ldquo;Who knows but that you have come to your position for such a time as this?&rdquo;<cite>Esther 4:14</cite></blockquote>
            <p className="xp-fine">REACH is free, from Esther Funds Foundation. We teach and navigate. Your school makes the decisions.</p>
          </div>
        </section>
      </main>

      <div className="xp-prog" aria-hidden>{CHAPTERS.map((c, i) => <span key={c.key} className={i <= at ? "on" : ""}>{c.letter}</span>)}</div>
    </div>
  );
}
