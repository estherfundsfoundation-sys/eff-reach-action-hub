"use client";

import { count } from "../Count";
import CollegeGems from "../CollegeGems";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { SiteFoot, SiteTop } from "../myreach/ui";
import { QUESTIONS, type Ans, type Q } from "../owed/rules";
import { BILL, R, emailFor, federalMoves, num, stateMoney, stateRule, stripMoves, stripTotal, usd, type Item, type Life, type Me, type Office } from "./engine";

/* Balance Review (reach.estherfundsfoundation.org/balance), 14 Dec 2026. One flow for any student at any of the
   6,072 U.S. colleges: pick the school, enter the balance and what's on the bill, say what happened, and get a plan:
   what to ask to have removed (up to $X), money she may be owed (federal and her state), her state's transcript law,
   her school's and state's links, and three emails (financial aid, Dean of Students, bursar). Rules only, no AI.
   Nothing is sent: answers stay on this phone (localStorage "reach-balance", with Erase). The college lookup reads
   MyEFF's public college list (eff_campus_search, eff_campus_public). */

const SUPABASE = "https://voljlrqyruluuqrfqwww.supabase.co";
const KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZvbGpscnF5cnVsdXVxcmZxd3d3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUyNTY2NTEsImV4cCI6MjEwMDgzMjY1MX0.O9Ini6y-jLZIyVClID9mslNwi4Ga33EieKGEhX0QSao";
async function rpc<T>(fn: string, body: Record<string, unknown>): Promise<T> {
  const r = await fetch(`${SUPABASE}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d?.message || "Something went wrong.");
  return d as T;
}

type Hit = { unitid: number; name: string; city?: string | null; state?: string | null; hbcu?: boolean };
type Grp = { type: string; items: { contact?: { email?: string | null; phone?: string | null }; service?: { url?: string | null; name?: string | null } }[] };
type Campus = { unitid: number; name: string; state: string; hbcu?: boolean; website_url?: string | null; financial_aid_url?: string | null; groups?: Grp[] };

type Saved = { step: number; school: Hit | null; bal: string; items: Record<string, string>; a: Ans; life: Life; me: Me };
const STORE = "reach-balance";
const EMPTY: Saved = { step: 0, school: null, bal: "", items: {}, a: {}, life: {}, me: { name: "", sid: "" } };
const load = (): Saved => { try { const s = localStorage.getItem(STORE); return s ? { ...EMPTY, ...JSON.parse(s) } : EMPTY; } catch { return EMPTY; } };

const STATES = Object.entries(R.states).map(([k, v]) => [k, v.name] as const).sort((x, y) => x[1].localeCompare(y[1]));
const FED_KEYS: (keyof Ans)[] = ["level", "enrolled", "fafsa", "dep", "verify", "sap", "pending", "loans", "plus", "changed", "parents", "term"];

function Copy({ text, label = "Copy" }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return <button type="button" className="sc-btn ghost sm" onClick={async () => { try { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 2000); } catch { /* fine */ } }}>{ok ? "Copied ✓" : label}</button>;
}
const Conf = ({ c }: { c?: string }) => c === "confirmed" ? <span className="bv-conf ok">Checked on the official page</span> : c ? <span className="bv-conf">Reported. Confirm with the office</span> : null;

function Opts({ q, val, onPick }: { q: Q; val: unknown; onPick: (v: string) => void }) {
  return (
    <div className="bv-q">
      <p className="bv-qt">{q.q}</p>
      {q.help ? <p className="hu-sub">{q.help}</p> : null}
      <div className="bv-chips" role={q.multi ? "group" : "radiogroup"} aria-label={q.q}>
        {q.options!.map(([v, l]) => { const on = q.multi ? Array.isArray(val) && (val as string[]).includes(v) : val === v; return <button key={v} type="button" className={`ow-opt${on ? " on" : ""}`} aria-pressed={on} onClick={() => onPick(v)}>{l}</button>; })}
      </div>
    </div>
  );
}

export default function Balance() {
  const [s, setS] = useState<Saved>(EMPTY);
  const [ready, setReady] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [campus, setCampus] = useState<Campus | null>(null);
  useEffect(() => { setS(load()); setReady(true); }, []);
  useEffect(() => { if (ready && s.step === 3 && s.school) count("balance"); }, [ready, s.step, s.school]);
  useEffect(() => { if (ready) try { localStorage.setItem(STORE, JSON.stringify(s)); } catch { /* fine */ } }, [s, ready]);
  useEffect(() => {
    const v = q.trim(); if (v.length < 2 || (s.school && v === s.school.name)) { setHits([]); return; }
    const t = setTimeout(() => rpc<Hit[]>("eff_campus_search", { p_q: v }).then((h) => setHits((h || []).slice(0, 8))).catch(() => setHits([])), 220);
    return () => clearTimeout(t);
  }, [q, s.school]);
  useEffect(() => {
    if (!s.school) { setCampus(null); return; }
    let on = true; rpc<Campus>("eff_campus_public", { p_unitid: s.school.unitid }).then((c) => { if (on) setCampus(c); }).catch(() => { if (on) setCampus(null); });
    return () => { on = false; };
  }, [s.school]);

  const st = stateRule(s.school?.state);
  const items: Item[] = useMemo(() => Object.entries(s.items).map(([key, v]) => ({ key, amount: num(v) })), [s.items]);
  const a: Ans = useMemo(() => ({ ...s.a, balance: s.bal, late: s.items.late !== undefined ? "yes" : "no" }), [s.a, s.bal, s.items]);
  const strips = useMemo(() => stripMoves(items, s.life, st, s.school?.state), [items, s.life, st, s.school]);
  const fed = useMemo(() => federalMoves(a), [a]);
  const money = useMemo(() => stateMoney(st, s.life), [st, s.life]);
  const total = stripTotal(strips);
  const bal = num(s.bal);

  const set = (p: Partial<Saved>) => setS((x) => ({ ...x, ...p }));
  const setA = (k: keyof Ans, v: string) => {
    const q0 = QUESTIONS.find((x) => x.key === k)!;
    if (q0.multi) { const cur = (s.a[k] as string[]) || []; const nv = v === "none" ? ["none"] : cur.includes(v) ? cur.filter((x) => x !== v) : [...cur.filter((x) => x !== "none"), v]; set({ a: { ...s.a, [k]: nv } }); }
    else set({ a: { ...s.a, [k]: v } });
  };
  const setL = <K extends keyof Life>(k: K, v: Life[K]) => set({ life: { ...s.life, [k]: v } });
  const toggleItem = (k: string) => { const it = { ...s.items }; if (k in it) delete it[k]; else it[k] = ""; set({ items: it }); };
  const go = (n: number) => { set({ step: n }); setTimeout(() => document.getElementById("bv-top")?.scrollIntoView({ behavior: "smooth" }), 40); };
  const erase = () => { try { localStorage.removeItem(STORE); } catch { /* fine */ } setS(EMPTY); setQ(""); };

  const email = (type: string) => campus?.groups?.find((g) => g.type === type)?.items?.find((i) => i.contact?.email)?.contact?.email || null;
  const offices: Office[] = [
    { key: "aid", to: "Financial Aid Director", email: email("financial_aid_office") },
    { key: "dean", to: "Dean of Students", email: email("basic_needs_center") || email("emergency_grant") },
    { key: "bursar", to: "Student Accounts (Bursar)", email: email("payment_plans") },
  ];
  const fedQs = QUESTIONS.filter((x) => FED_KEYS.includes(x.key) && (!x.show || x.show(s.a)));
  const schoolName = campus?.name || s.school?.name || "";

  const plan = [
    ...strips.map((x) => `Ask ${x.office}: ${x.title}${x.upTo ? ` (up to ${usd(x.upTo)})` : ""}`),
    ...fed.map((m) => `${m.office === "You" ? "You" : `Ask ${m.office}`}: ${m.title}${m.upTo ? ` (up to ${usd(m.upTo)})` : ""}`),
    ...money.map((m) => `Ask financial aid about: ${m.title}${m.amount ? ` (${m.amount})` : ""}`),
  ];

  return (
    <div className="sc hu ow bv">
      <SiteTop />
      <main id="bv-top">
        <section className="hu-open" aria-labelledby="bv-title">
          <div className="sc-wrap">
            <p className="hu-kick">Balance Review</p>
            <h1 id="bv-title" className="ow-title">Your balance, <span>reviewed.</span></h1>
            <p className="hu-lede">Owe your college money? Pick your school, tell us what&rsquo;s on your bill and what happened. You&rsquo;ll see what you can ask to have taken off, money you may be owed, and the emails to send. Every state. Every college.</p>
            <p className="hu-promise">Free. No sign-in. About ten minutes. Nothing leaves this phone.</p>
          </div>
        </section>

        <section className="sc-wrap">
          <ol className="bv-steps" aria-label="Steps">
            {["Your school", "Your bill", "What happened", "Your plan"].map((l, n) => <li key={l} className={n === s.step ? "on" : n < s.step ? "done" : ""}><button type="button" disabled={n > s.step && !(n === 3 && s.school)} onClick={() => go(n)}>{n + 1}. {l}</button></li>)}
          </ol>

          {s.step === 0 ? (
            <div className="hu-card">
              <h2>Where do you go to school?</h2>
              <p className="hu-sub">All 6,072 U.S. colleges are here.</p>
              <input className="hu-in bv-wide" value={q || s.school?.name || ""} onChange={(e) => { setQ(e.target.value); if (s.school) set({ school: null }); }} placeholder="Start typing your college" autoComplete="off" aria-label="Your college" />
              {hits.length ? <ul className="hu-pick" role="listbox">{hits.map((h) => <li key={h.unitid}><button type="button" onClick={() => { set({ school: h }); setQ(h.name); setHits([]); }}>{h.name}<span> · {h.city ? `${h.city}, ` : ""}{h.state}{h.hbcu ? " · HBCU" : ""}</span></button></li>)}</ul> : null}
              {s.school ? <p className="bv-picked">✓ {s.school.name}, {stateRule(s.school.state)?.name || s.school.state}</p> : null}
              <div className="sc-acts"><button type="button" className="sc-btn" disabled={!s.school} onClick={() => go(1)}>Next</button></div>
            </div>
          ) : null}

          {s.step === 1 ? (
            <div className="hu-card">
              <h2>What do you owe?</h2>
              <div className="hu-row2 ow-money"><span className="hu-dollar">$</span><input className="hu-in hu-amt" inputMode="decimal" value={s.bal} onChange={(e) => set({ bal: e.target.value })} placeholder="Your balance" aria-label="Your balance" /></div>
              <h3 className="bv-h3">What&rsquo;s on your bill?</h3>
              <p className="hu-sub">Tick everything you see. Add the amount if you know it. It helps us show what you can ask to have removed.</p>
              <ul className="bv-bill">{BILL.map((b) => { const on = b.key in s.items; return (
                <li key={b.key} className={on ? "on" : ""}>
                  <label><input type="checkbox" checked={on} onChange={() => toggleItem(b.key)} /> {b.label}</label>
                  {b.help ? <small>{b.help}</small> : null}
                  {on ? <span className="bv-amt">$<input className="hu-in" inputMode="decimal" value={s.items[b.key]} onChange={(e) => set({ items: { ...s.items, [b.key]: e.target.value } })} placeholder="Amount (optional)" aria-label={`${b.label} amount`} /></span> : null}
                </li>); })}</ul>
              <div className="sc-acts ow-nav"><button type="button" className="hu-link" onClick={() => go(0)}>← Back</button><button type="button" className="sc-btn" onClick={() => go(2)}>Next</button></div>
            </div>
          ) : null}

          {s.step === 2 ? (
            <div className="hu-card">
              <h2>What happened?</h2>
              <p className="hu-sub">Answer what you can. Skip what you don&rsquo;t know.</p>
              {fedQs.map((x) => <Opts key={x.key} q={x} val={s.a[x.key]} onPick={(v) => setA(x.key, v)} />)}
              {"health" in s.items ? <Opts q={{ key: "fafsa", q: "Do you have other health insurance?", options: [["yes", "Yes, through a parent, job or my own plan"], ["medicaid", "Yes, Medicaid"], ["no", "No"], ["unsure", "I'm not sure"]] }} val={s.life.coverage} onPick={(v) => setL("coverage", v as Life["coverage"])} /> : null}
              {"nonres" in s.items ? <>
                <Opts q={{ key: "fafsa", q: `How long have you lived in ${st?.name || "this state"}?`, options: [["12plus", "12 months or more"], ["less", "Less than 12 months"], ["outofstate", "I live in another state"]] }} val={s.life.instate} onPick={(v) => setL("instate", v as Life["instate"])} />
                {s.life.instate === "outofstate" ? <div className="bv-q"><p className="bv-qt">Which state is home?</p><select className="hu-in" value={s.life.home || ""} onChange={(e) => setL("home", e.target.value)}><option value="">Pick your state</option>{STATES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></div> : null}
              </> : null}
              <Opts q={{ key: "fafsa", q: "Did you stop going to classes because of a medical or family emergency?", options: [["yes", "Yes"], ["no", "No"]] }} val={s.life.dropped} onPick={(v) => setL("dropped", v as Life["dropped"])} />
              <Opts q={{ key: "changed", multi: true, q: "Is any of this true for you?", help: "Some states waive tuition for these students.", options: [["foster", "I was in foster care"], ["homeless", "I was homeless or on my own as a teen"], ["guard", "I'm in the National Guard"], ["veteran_dep", "My parent is a disabled or fallen veteran"], ["first_responder", "My parent was a first responder killed on duty"], ["native", "I'm Native American"]] }} val={s.life.groups} onPick={(v) => { const cur = s.life.groups || []; setL("groups", cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]); }} />
              <Opts q={{ key: "fafsa", q: "Which fits you? (optional)", help: "This only changes which state aid we show you. Skip it if you'd rather not say.", options: [["citizen", "U.S. citizen"], ["eligible", "Green card, refugee or asylee"], ["daca", "DACA"], ["tps", "TPS"], ["undoc", "Undocumented"], ["skip", "Skip"]] }} val={s.life.status} onPick={(v) => setL("status", v as Life["status"])} />
              <div className="sc-acts ow-nav"><button type="button" className="hu-link" onClick={() => go(1)}>← Back</button><button type="button" className="sc-btn" onClick={() => go(3)}>Show my plan</button></div>
            </div>
          ) : null}

          {s.step === 3 && s.school ? (
            <div className="hu-result">
              <div className="hu-nums">
                <div className="hu-num big"><span>You can ask to have removed</span><b>{total ? `up to ${usd(Math.min(total, bal || total))}` : "Let's look"}</b><small className="ow-small">{total ? "of your bill, if your school agrees" : "Tick what's on your bill to see this"}</small></div>
                <div className="hu-num"><span>Moves to make</span><b>{strips.length + fed.length + money.length}</b></div>
              </div>
              <p className="ow-note">REACH shows you what to ask for. {schoolName} makes the decisions. Amounts are the most you can ask for, not a promise. Rules checked {R.checked}.</p>

              {strips.length ? <div className="hu-plan"><h2 className="hu-h">Ask to take these off your bill</h2><ol>{strips.map((x) => (
                <li key={x.key} className="hu-step ow-move">
                  <p className="ow-office">Ask: {x.office}</p><h3>{x.title}</h3>
                  {x.upTo ? <p className="ow-upto">Up to <b>{usd(x.upTo)}</b></p> : null}
                  <p>{x.why}</p>{x.proof ? <p><b>Bring:</b> {x.proof}</p> : null}
                  <p className="ow-lab">Say this</p><blockquote>{x.ask}</blockquote><Conf c={x.conf} />
                  <div className="sc-acts"><Copy text={x.ask} label="Copy what to say" />{x.link ? <a className="sc-btn ghost sm" href={x.link.href} target="_blank" rel="noopener noreferrer">{x.link.label}</a> : null}</div>
                </li>))}</ol></div> : null}

              {money.length ? <div className="hu-plan"><h2 className="hu-h">Money from {st?.name}</h2><ol>{money.map((m) => (
                <li key={m.key} className="hu-step ow-move">
                  <p className="ow-office">{m.timing === "open" ? "You may still get this year" : m.timing === "ask" ? "Ask now, while money lasts" : m.timing === "closed" ? "Apply for next year" : "Ask financial aid"}</p>
                  <h3>{m.title}</h3>{m.amount ? <p className="ow-upto">{m.amount}</p> : null}
                  {m.why ? <p>{m.why}</p> : null}<p>{m.how}</p><Conf c={m.conf} />
                  {m.url ? <div className="sc-acts"><a className="sc-btn ghost sm" href={m.url} target="_blank" rel="noopener noreferrer">Official page</a></div> : null}
                </li>))}</ol></div> : null}

              {fed.length ? <div className="hu-plan"><h2 className="hu-h">Federal aid you may be missing</h2><ol>{fed.map((m) => (
                <li key={m.key} className="hu-step ow-move">
                  <p className="ow-office">{m.office === "You" ? "You do this" : `Ask: ${m.office}`}</p><h3>{m.title}</h3>
                  {m.upTo ? <p className="ow-upto">Up to <b>{usd(m.upTo)}</b></p> : null}
                  <p>{m.why}</p>{m.say ? <><p className="ow-lab">Say this</p><blockquote>{m.say}</blockquote></> : null}
                  {m.honest ? <p className="hu-warn ow-honest">{m.honest}</p> : null}
                  {m.say ? <div className="sc-acts"><Copy text={m.say} label="Copy what to say" /></div> : null}
                </li>))}</ol></div> : null}

              <CollegeGems unitid={s.school.unitid} name={schoolName} paths ask />

              {st?.transcript?.summary ? <div className="hu-card"><h2>Your transcript and {st.name} law</h2><p>{st.transcript.summary}</p>{st.transcript.statute ? <p className="ow-fine">Law: {st.transcript.statute}</p> : null}<Conf c={st.transcript.conf} />
                <p className="ow-fine">Federal rule (34 CFR 668.14): for any term paid with federal aid, a school must release your transcript once that term&rsquo;s charges are paid or on a payment plan.</p></div> : null}

              {(s.life.status === "undoc" || s.life.status === "daca" || s.life.status === "tps") && st?.undocumented?.note ? <div className="hu-card"><h2>For students without citizenship in {st.name}</h2><p>{st.undocumented.note}</p><Conf c={st.undocumented.conf} /><p className="ow-fine">These rules are changing fast in court. Confirm with your school&rsquo;s residency office before you count on them.</p></div> : null}

              <div className="hu-card"><h2>Your links</h2><ul className="bv-links">
                {campus?.financial_aid_url ? <li><a href={campus.financial_aid_url} target="_blank" rel="noopener noreferrer">{schoolName} financial aid</a></li> : null}
                {campus?.website_url ? <li><a href={campus.website_url} target="_blank" rel="noopener noreferrer">{schoolName} website</a></li> : null}
                {st?.agency?.url ? <li><a href={st.agency.url} target="_blank" rel="noopener noreferrer">{st.agency.name}</a></li> : null}
                <li><Link href={`/my-college/${s.school.unitid}`}>Everything EFF found at {schoolName}</Link></li>
                <li><Link href="/emergency-aid">{schoolName} emergency aid</Link></li>
              </ul></div>

              <div className="hu-card"><h2>Your emails</h2><p className="hu-sub">Three emails, one to each office. Send them from your school email. Fill in anything in [brackets].</p>
                <div className="ow-me"><label>Your name<input className="hu-in" value={s.me.name} onChange={(e) => set({ me: { ...s.me, name: e.target.value } })} /></label><label>Student ID<input className="hu-in" value={s.me.sid} onChange={(e) => set({ me: { ...s.me, sid: e.target.value } })} /></label></div>
                {offices.map((o) => { const e = emailFor(o, schoolName, s.me, bal, strips, fed, money); return (
                  <details key={o.key} className="ow-letter"><summary><b>To: {o.to}</b>{o.email ? <span> · {o.email}</span> : <span> · find the address on your school&rsquo;s site</span>}</summary>
                    <p className="ow-to">Subject: {e.subject}</p><pre className="ow-body">{e.body}</pre>
                    <div className="sc-acts"><Copy text={`Subject: ${e.subject}\n\n${e.body}`} label="Copy the email" /><a className="sc-btn sm" href={`mailto:${o.email || ""}?subject=${encodeURIComponent(e.subject)}&body=${encodeURIComponent(e.body)}`}>Open in my email</a></div>
                  </details>); })}
              </div>

              <div className="hu-card"><h2>Your plan, in order</h2><ol className="ow-steps">{plan.map((p) => <li key={p}>{p}</li>)}</ol>
                <div className="sc-acts"><Copy text={plan.map((p, i) => `${i + 1}. ${p}`).join("\n")} label="Copy my plan" /><button type="button" className="sc-btn ghost sm" onClick={() => window.print()}>Print or save</button></div></div>

              <div className="hu-card ow-next"><h2>Want a person to look at it?</h2><p className="hu-sub">Open a Balance Screening. A person at EFF reads your account and sends you a plan. It&rsquo;s mentoring, not money.</p>
                <div className="sc-acts"><Link className="sc-btn" href="/screening">Open a Balance Screening</Link><Link className="sc-btn ghost" href="/holdup">Read my bill with HOLD UP</Link></div>
                <p className="ow-fine">In crisis? Call or text <a href="tel:988">988</a>. In danger, call <a href="tel:911">911</a>.</p></div>

              <div className="sc-acts hu-end"><button type="button" className="hu-link" onClick={() => go(2)}>Change my answers</button><button type="button" className="hu-link" onClick={erase}>Erase everything from this phone</button></div>
              <p className="ow-fine">General information from EFF&rsquo;s research of state and federal rules, checked {R.checked}. Not legal or financial advice. Your school and state decide.</p>
            </div>
          ) : null}
        </section>
      </main>
      <SiteFoot />
    </div>
  );
}
