"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { rpc } from "../scholarships/lib";
import Payouts from "./Payouts";
import Quick from "./Quick";
import Mass from "./Mass";
import Swipe, { swipeCounts } from "./Swipe";
import Pick from "./Pick";
import { SendBack, Answered } from "./SendBack";
import "./review.css";

/* reach.estherfundsfoundation.org/review (Shayna, 10 Nov 2026: "i want reach.estherfundsfoundation.org to have its own sign in to review").
   The same review committee page as MyEFF's /review, on REACH: sign in with an emailed code, score and decide. Everything lives in
   MyEFF: the eff_review_* functions with the public key, and MyEFF's /api/review and /api/review/code (CORS for REACH). */
const MYEFF = "https://my.estherfundsfoundation.org";
const effRpc = <T,>(fn: string, _token: string, body: Record<string, unknown>) => rpc<T>(fn, body, 0);

/* /review: EFF's review committees (24 Oct 2026, Shayna: "how can my volunteers and committee go and review and
   award?"). Volunteers never need a MyEFF account: National adds their email in Programs, they sign in here with
   an emailed code (/api/review/code → eff_service_code_verify, pass in localStorage eff-review-pass), sign the
   confidentiality pledge once, and see only the programs they were added to. Scorers score with the rubric;
   deciders also ask for more, award or say not this time (through /api/review, which emails the student).
   Money stays with National, who pays every award. Scoped to body.eff-review (with eff-console for its tool styles). */

const KEY = "eff-review-pass";
type Prog = { status?: string; key: string; name: string; kind: string; role: "scorer" | "decider"; turnaround_hours: number | null; has_rubric: boolean; waiting: number; to_score: number };
export type AiSum = { tags?: string[]; sum: string; checks?: string[]; fix?: "yes" | "part" | "no"; call?: "fund" | "closer" | "not"; why?: string; by?: string; at?: string };
type DeskItem = { id: string; number: string; program: string; program_name: string; status: string; name: string; school: string | null; category: string | null; requested_cents: number | null; note: string | null };
const DESK_STATUS: Record<string, string> = { submitted: "Waiting", reviewing: "Being read", more_info: "Sent back", awarded: "Awarded", not_selected: "Not this time", withdrawn: "Withdrawn", draft: "Draft" };
type Me = { email: string; name: string | null; pledged: boolean; programs: Prog[] };
type R = { key: string; label: string; max: number; guide?: string };
type Q = { key: string; label: string; kind: string };
type Doc = { key: string; label: string };
export type App = {
  id: string; number: string; status: string; submitted_at: string | null; due_by: string | null; answers: Record<string, unknown>;
  requested_cents: number | null; award_amount: number | null; more_info: string | null; decision_note: string | null; decided_at: string | null;
  documents: { key: string; name: string }[]; name: string | null; school: string | null; level: string | null; state: string | null;
  mine: { scores: Record<string, number>; total: number; note: string | null } | null; score_avg: number | null; score_count: number;
  others: { name: string; total: number; note: string | null }[] | null;
  auto_score?: number | null; auto_flags?: string[] | null; shortlist?: boolean; my_bm?: boolean; my_note?: string | null; ai_summary?: AiSum | null; asked?: string | null; student_reply?: string | null; student_reply_at?: string | null; resubmitted_at?: string | null; held_at?: string | null; my_swipe?: "yes" | "maybe" | "no" | null; reviewed_at?: string | null; reviewed_by?: string | null;
  assigned_me?: boolean; assigned_to?: string | null; my_check?: { verdict: string; note: string | null } | null;
  checks?: { name: string; verdict: "yes" | "unsure" | "no"; note: string | null }[];
  auto_detail?: { lines?: Array<{ label: string; got: number; max: number }>; student?: { school?: string | null; domain?: string | null; edu?: boolean } } | null;
};
const fullName = (a: App) => [a.answers?.first_name, a.answers?.last_name].filter(Boolean).join(" ") || a.name || a.number;
export type Board = { role: "scorer" | "decider"; program: { key: string; name: string; kind: string; rubric: R[]; questions: Q[]; documents: Doc[]; turnaround_hours: number | null; max_award_cents: number | null; fund_left_cents: number | null }; applications: App[]; held?: number };

const STATUS: Record<string, string> = { submitted: "New", reviewing: "Reviewing", more_info: "Waiting on student", awarded: "Awarded", not_selected: "Not selected" };
const when = (s: string | null) => (s ? new Date(s).toLocaleString("en-US", { timeZone: "America/New_York", weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "");
const money = (c: number | null | undefined) => `$${((c || 0) / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
function clock(due: string | null) {
  if (!due) return null;
  const ms = new Date(due).getTime() - Date.now();
  const h = Math.floor(Math.abs(ms) / 3600000), m = Math.floor((Math.abs(ms) % 3600000) / 60000);
  const t = h ? `${h}h ${m}m` : `${m}m`;
  return ms < 0 ? { cls: "late", text: `${t} past the promise` } : { cls: ms < 6 * 3600000 ? "soon" : "", text: `${t} left` };
}

/* The EFF Reviewer Agreement, version 2026-11 (15 Nov 2026, Shayna: reviewers "will need to sign an eff agreement").
   The same lines are AGREEMENT in MyEFF scripts/promo/student-aid-privacy-guide.mjs (the PDF); keep them equal.
   A new version here needs eff_review_pledge_version() changed too, so everyone signs again. */
const PLEDGE = [
  "Everything a student shares with EFF stays inside EFF's review. I won't copy, screenshot, download to my own device, forward or talk about any application or case outside it.",
  "I'll step aside from any student I know personally, using “I know this student.”",
  "I'll score fairly with the rubric. A student's GPA, school, background or how well they write never counts against them.",
  "I won't contact any applicant, her school, her family or anyone else about her. EFF National speaks for the committee.",
  "A student's school records are hers (FERPA). I never ask a college about a student. Only EFF National does, and only when she has signed EFF's consent and her school's own release naming EFF is on file.",
  "No parent, partner or friend gets anything about a student's case without her written okay. If a student may be in danger, I tell EFF National right away, and 988 or 911 come first.",
  "I read the aid before recommending EFF money: cost of attendance, verification, SAP, and what's already pending. I never advise a student to hide EFF help from her aid office.",
  "EFF help is paid to the school, landlord or company, never as cash to a student, and I never handle money for EFF.",
  "I never ask a student for her Social Security number, FSA ID or any password.",
  "I sign out on shared devices, and I tell EFF National the same day if anything is shared by mistake.",
  "I serve as a volunteer. Breaking this agreement ends my place on the review committee.",
];
const GUIDE = "https://my.estherfundsfoundation.org/team-guides/student-aid-privacy-reviewer-agreement.pdf";

export default function Review({ aiPool }: { aiPool?: "not" | "fund" | "closer" } = {}) {
  const [pass, setPass] = useState("");
  const [me, setMe] = useState<Me | null>(null);
  const [board, setBoard] = useState<Board | null>(null);
  const [open, setOpen] = useState<App | null>(null);
  const [toast, setToast] = useState<{ m: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [pay, setPay] = useState(false);
  const [mass, setMass] = useState(false);
  const [massRev, setMassRev] = useState(false);
  const [massNo, setMassNo] = useState(false);
  const [swipe, setSwipe] = useState(false);
  const [picking, setPicking] = useState(false);
  const [massPool, setMassPool] = useState<"yes" | "maybe" | "no" | null>(null);
  const [quick, setQuick] = useState(false);
  const [aiFirst, setAiFirst] = useState<"not" | "fund" | "closer" | null>(aiPool || null);

  useEffect(() => {
    try { setPass(localStorage.getItem(KEY) || ""); } catch { /* private window */ }
  }, []);
  const say = useCallback((m: string, bad?: boolean) => {
    setToast({ m, bad });
    window.setTimeout(() => setToast((t) => (t && t.m === m ? null : t)), bad ? 7000 : 3500);
  }, []);
  const signOut = useCallback(() => { try { localStorage.removeItem(KEY); } catch { /* ignore */ } setPass(""); setMe(null); setBoard(null); setOpen(null); }, []);

  const loadMe = useCallback(() => {
    if (!pass) return;
    effRpc<Me>("eff_review_me", "", { p_token: pass }).then(setMe).catch((e) => { say(e instanceof Error ? e.message : "Sign in again.", true); signOut(); });
  }, [pass, say, signOut]);
  useEffect(loadMe, [loadMe]);

  const loadBoard = useCallback(async (key: string, keepOpen?: string) => {
    try {
      const raw = await effRpc<Board>("eff_review_board", "", { p_token: pass, p_program: key });
      /* The later pool (past the 300 being reviewed) stays out of sight until EFF pulls it in. */
      const b = { ...raw, applications: raw.applications.filter((a) => !a.held_at && a.status !== "not_selected"), held: raw.applications.filter((a) => a.held_at && ["submitted", "reviewing"].includes(a.status)).length };
      setBoard(b);
      if (keepOpen) setOpen(b.applications.find((a) => a.id === keepOpen) || null);
    } catch (e) { say(e instanceof Error ? e.message : "That didn't load.", true); }
  }, [pass, say]);
  /* /review/fund, /review/closer, /review/no open the Emergency Grant straight into that pool. */
  const jumped = useRef(false);
  useEffect(() => {
    if (!aiPool || jumped.current || !me?.pledged) return;
    jumped.current = true;
    loadBoard("emergency-grant").then(() => setMass(true));
  }, [aiPool, me, loadBoard]);

  /* /review?pool=1 opens the Emergency Grant straight into National's pool (2 Dec 2026, Shayna: "where a link i can review their stuff"). */
  const [startPool, setStartPool] = useState(false);
  const poolJump = useRef(false);
  useEffect(() => {
    if (poolJump.current || !me?.pledged) return;
    if (typeof window === "undefined" || !new URLSearchParams(window.location.search).has("pool")) return;
    poolJump.current = true;
    loadBoard("emergency-grant").then(() => { setStartPool(true); setPicking(true); });
  }, [me, loadBoard]);

  /* My desk: the applicants this reviewer bookmarked, with their own private notes (Shayna, 30 Nov 2026:
     "my own review portal ... a dropdown under my name and see the applicants i bookmarked and notes"). */
  const [deskOpen, setDeskOpen] = useState(false);
  const [desk, setDesk] = useState<DeskItem[] | null>(null);
  const loadDesk = useCallback(() => { if (pass) effRpc<DeskItem[]>("eff_review_my_desk", "", { p_token: pass }).then((d) => setDesk(d.filter((x) => x.status !== "not_selected"))).catch(() => setDesk([])); }, [pass]);
  useEffect(() => { if (me?.pledged) loadDesk(); }, [me, loadDesk]);
  useEffect(() => {
    if (!deskOpen) return;
    loadDesk();
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setDeskOpen(false); };
    window.addEventListener("keydown", esc); return () => window.removeEventListener("keydown", esc);
  }, [deskOpen, loadDesk]);
  const openFromDesk = (d: DeskItem) => { setDeskOpen(false); setMass(false); setQuick(false); setPay(false); loadBoard(d.program, d.id); };
  const shortCat = (c: string | null) => (c ? c.split(" (")[0] : "");

  return (
    <div className="rvp">
      <div className="top rv-top">
        <span className="logo">r.e.a.c.h. <small>review</small></span>
        {me ? (
          <span className="rv-who">
            {me.pledged ? (
              <span className="rv-deskwrap">
                <button className="rv-deskbtn" onClick={() => setDeskOpen(!deskOpen)} aria-expanded={deskOpen}>
                  <span className="rv-avatar">{(me.name || me.email).slice(0, 1).toUpperCase()}</span>
                  <span>{me.name || me.email}</span>
                  <span className="rv-deskcount">★ {desk?.length ?? 0}</span>
                  <span aria-hidden>▾</span>
                </button>
                {deskOpen ? (
                  <div className="rv-desk" role="dialog" aria-label="My bookmarks">
                    <div className="rv-deskhead"><b>My bookmarks</b><span className="tiny">Only you see these and your notes.</span></div>
                    {!desk ? <p className="tiny">Loading…</p> : !desk.length ? <p className="tiny">Nothing bookmarked yet. Press ☆ Bookmark on an application to save it here.</p> : (
                      <div className="rv-desklist">
                        {desk.map((d) => (
                          <button key={d.id} className="rv-deskitem" onClick={() => openFromDesk(d)}>
                            <span className="rv-deskrow"><b>{d.name}</b><span className={`rv-pill${d.status === "awarded" ? " ok" : d.status === "not_selected" ? " late" : d.status === "more_info" ? " soon" : ""}`}>{DESK_STATUS[d.status] || d.status}</span></span>
                            <span className="tiny">{[d.number, d.school, shortCat(d.category), d.requested_cents ? `$${(d.requested_cents / 100).toLocaleString()}` : ""].filter(Boolean).join(" · ")}</span>
                            {d.note ? <span className="rv-desknote">“{d.note}”</span> : <span className="tiny" style={{ opacity: .7 }}>No note yet</span>}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="rv-deskfoot"><button className="btn o sm" onClick={signOut}>Sign out</button></div>
                  </div>
                ) : null}
              </span>
            ) : <>{me.name || me.email} · <button className="btn o sm" onClick={signOut}>Sign out</button></>}
          </span>
        ) : null}
      </div>
      <main className="rvw">
        {!pass ? <SignIn onPass={(t) => { try { localStorage.setItem(KEY, t); } catch { /* ignore */ } setPass(t); }} say={say} />
          : !me ? <p className="tiny">Loading…</p>
          : !me.pledged ? <Pledge pass={pass} me={me} say={say} done={loadMe} />
          : open && board ? <AppView key={open.id} next={(id) => id ? loadBoard(board.program.key, id) : (setOpen(null), loadBoard(board.program.key), loadMe())} pass={pass} board={board} a={open} say={say} busy={busy} setBusy={setBusy} back={() => { setOpen(null); loadBoard(board.program.key); loadMe(); }} reload={(gone) => gone ? (setOpen(null), loadBoard(board.program.key), loadMe()) : loadBoard(board.program.key, open.id)} />
          : board && mass ? <Mass pass={pass} board={board} reviewedOnly={massRev} noFirst={massNo} aiFirst={aiFirst} swipePool={massPool} view={(x) => setOpen(x)} quickStart={QUICK_START[board.program.key] || ""} say={say} back={() => { setMass(false); setMassRev(false); setMassNo(false); setAiFirst(null); setMassPool(null); loadBoard(board.program.key); loadMe(); }} />
          : board && picking ? <Pick pass={pass} board={board} say={say} startPool={startPool} back={() => { setPicking(false); setStartPool(false); loadBoard(board.program.key); loadMe(); }} />
          : board && swipe ? <Swipe pass={pass} board={board} say={say} back={() => { setSwipe(false); loadBoard(board.program.key); loadMe(); }} openPool={(v) => { setSwipe(false); setMassPool(v); setMass(true); loadBoard(board.program.key); }} />
          : board && quick ? <Quick pass={pass} board={board} say={say} back={() => { setQuick(false); loadBoard(board.program.key); loadMe(); }} />
          : board && pay ? <Payouts pass={pass} program={board.program.key} say={say} back={() => { setPay(false); loadBoard(board.program.key); }} />
          : board ? <BoardView board={board} pick={setOpen} money={() => setPay(true)} many={() => setMass(true)} pile={() => { setMassRev(true); setMass(true); }} nos={() => { setMassNo(true); setMass(true); }} quick={() => setQuick(true)} swipe={() => setSwipe(true)} choose={() => setPicking(true)} pool={(v) => { setMassPool(v); setMass(true); }} pull={async (n) => { try { const r = await effRpc<{ pulled: number; left: number }>("eff_review_pull", "", { p_token: pass, p_program: board.program.key, p_n: n }); say(`Pulled in ${r.pulled}. ${r.left} still in the later pool.`); loadBoard(board.program.key); } catch (e) { say(e instanceof Error ? e.message : "That didn't work.", true); } }} back={() => { setBoard(null); loadMe(); }} />
          : (
            <>
              <h1>Welcome{me.name ? `, ${me.name.split(" ")[0]}` : ""}.</h1>
              <p className="sub">Thank you for giving your time to students who are close to not finishing. These are the programs you review.</p>
              {!me.programs.filter((p) => p.status === "open").length ? <p>You aren&rsquo;t on an open program right now. EFF National will add you when there&rsquo;s one to review.</p> : (
                <div className="rv-progs">
                  {me.programs.filter((p) => p.status === "open").map((p) => (
                    <button key={p.key} className="card rv-prog" onClick={() => loadBoard(p.key)}>
                      <span className="tiny">{p.role === "decider" ? "You score and decide" : "You score"}{p.turnaround_hours ? ` · decided within ${p.turnaround_hours} weekday hours` : ""}</span>
                      <b>{p.name}</b>
                      <span>{p.waiting ? `${p.waiting} waiting` : "Nothing waiting"}{p.has_rubric && p.to_score ? ` · ${p.to_score} for you to score` : ""}</span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
      </main>
      {toast ? <div className={`toast${toast.bad ? " bad" : ""}`} role="status">{toast.m}</div> : null}
    </div>
  );
}

function SignIn({ onPass, say }: { onPass: (t: string) => void; say: (m: string, bad?: boolean) => void }) {
  const [email, setEmail] = useState("");
  const [session, setSession] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  async function send() {
    setBusy(true);
    try {
      const r = await fetch(`${MYEFF}/api/review/code`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, site: "reach" }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Try again.");
      setSession(d.session); say("Check your email for a 6-digit code.");
    } catch (e) { say(e instanceof Error ? e.message : "Try again.", true); }
    setBusy(false);
  }
  async function verify() {
    setBusy(true);
    try { const d = await effRpc<{ token: string }>("eff_service_code_verify", "", { p_session: session, p_code: code }); onPass(d.token); }
    catch (e) { say(e instanceof Error ? e.message : "That code didn't work.", true); }
    setBusy(false);
  }
  return (
    <section className="card rv-sign">
      <h1>Sign in to review</h1>
      <p className="sub">Use the email EFF added to the committee. We&rsquo;ll send you a 6-digit code. No password needed.</p>
      {!session ? (
        <form onSubmit={(e) => { e.preventDefault(); send(); }}>
          <input className="ffield" type="email" autoComplete="email" placeholder="Your email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <button className="btn p" disabled={busy || !email}>Email me a code</button>
        </form>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); verify(); }}>
          <input className="ffield" inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} required />
          <button className="btn p" disabled={busy || code.length !== 6}>Sign in</button>
          <button type="button" className="btn o sm" onClick={() => { setSession(""); setCode(""); }}>Use a different email</button>
        </form>
      )}
    </section>
  );
}

function Pledge({ pass, me, say, done }: { pass: string; me: Me; say: (m: string, bad?: boolean) => void; done: () => void }) {
  const [name, setName] = useState(me.name || "");
  const [ok, setOk] = useState(false);
  async function sign() {
    try { await effRpc("eff_review_pledge", "", { p_token: pass, p_name: name }); say("Thank you. You're in."); done(); }
    catch (e) { say(e instanceof Error ? e.message : "That didn't save.", true); }
  }
  return (
    <section className="card rv-sign">
      <h1>The EFF Reviewer Agreement</h1>
      <p className="sub">These are real students, many in the hardest week of their year. What they share with EFF is shared in trust. Read the <a href={GUIDE} target="_blank" rel="noreferrer">Student Aid &amp; Privacy guide</a> (5 pages), then sign below.</p>
      <ol className="rv-pledge">{PLEDGE.map((l) => <li key={l}>{l}</li>)}</ol>
      <label className="rv-check"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} /> I agree to the EFF Reviewer Agreement.</label>
      <input className="ffield" placeholder="Type your full name to sign" value={name} onChange={(e) => setName(e.target.value)} />
      <button className="btn p" disabled={!ok || name.trim().length < 3} onClick={sign}>Sign and continue</button>
    </section>
  );
}

function BoardView({ board, pick, back, money: openMoney, many, pile, nos, quick, pull, swipe, choose, pool }: { choose: () => void; board: Board; pick: (a: App) => void; back: () => void; money: () => void; many: () => void; pile: () => void; nos: () => void; quick: () => void; pull: (n: number) => void; swipe: () => void; pool: (v: "yes" | "maybe" | "no") => void }) {
  const sc = swipeCounts(board.applications);
  const noN = board.applications.filter((a) => ["submitted", "reviewing"].includes(a.status) && a.ai_summary?.call === "not").length;
  const pileN = board.applications.filter((a) => ["submitted", "reviewing"].includes(a.status) && a.reviewed_at).length;
  const open = board.applications.filter((a) => ["submitted", "reviewing"].includes(a.status) && !a.my_check && !a.reviewed_at);
  const mineN = open.filter((a) => a.assigned_me).length;
  const quickN = mineN || open.filter((a) => !a.assigned_to).length;
  const p = board.program;
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("auto");
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const hay = (a: App) => [fullName(a), a.number, a.school, a.state, ...Object.values(a.answers || {}).map((v) => (Array.isArray(v) ? v.join(" ") : String(v ?? "")))].join(" ").toLowerCase();
  const key = (a: App) => sort === "unscored" ? (a.score_count ? 1 : 0) * 1000 - (a.auto_score ?? 0) : sort === "flags" ? (a.auto_flags?.length ? 0 : 1) * 1000 - (a.auto_score ?? 0) : sort === "oldest" ? Date.parse(a.submitted_at || "2999") : -(a.auto_score ?? -1);
  const list = board.applications.filter((a) => words.every((w) => hay(a).includes(w))).sort((x, y) => (y.shortlist ? 1 : 0) - (x.shortlist ? 1 : 0) || key(x) - key(y));
  const waiting = list.filter((a) => ["submitted", "reviewing"].includes(a.status));
  const rest = list.filter((a) => !["submitted", "reviewing"].includes(a.status));
  const story = p.questions.find((x) => x.kind === "long");
  const row = (a: App) => {
    const ck = ["submitted", "reviewing"].includes(a.status) ? clock(a.due_by) : null;
    const st = story && a.answers?.[story.key] ? String(a.answers[story.key]) : "";
    return (
      <button key={a.id} className="rv-row" onClick={() => pick(a)}>
        <span><b>{fullName(a)}</b> <span className="tiny">{a.number}{a.school ? ` · ${a.school}` : ""}</span>
          {st ? <span className="tiny" style={{ display: "block", opacity: 0.8, marginTop: 2 }}>&ldquo;{st.slice(0, 140)}{st.length > 140 ? "…" : ""}&rdquo;</span> : null}</span>
        <span className="rv-tags">
          {a.shortlist ? <span className="rv-pill" style={{ background: "#C9A227", color: "#1A1226" }}>★ Your pick</span> : null}
          {a.auto_score != null ? <span className="rv-pill ok">score {a.auto_score}</span> : null}
          {a.auto_flags?.length ? <span className="rv-pill late">⚑ {a.auto_flags.length}</span> : null}
          {a.requested_cents ? <span className="rv-pill">asks {money(a.requested_cents)}</span> : null}
          {a.mine ? <span className="rv-pill ok">you scored {a.mine.total}</span> : a.score_count ? <span className="rv-pill ok">scored{a.others?.[0]?.name ? ` by ${a.others[0].name.split(" ")[0]}` : ""}</span> : p.rubric.length ? <span className="rv-pill soon">needs a score</span> : null}
          {ck ? <span className={`rv-pill ${ck.cls}`}>{ck.text}</span> : <span className="rv-pill">{STATUS[a.status] || a.status}</span>}
        </span>
      </button>
    );
  };
  return (
    <>
      <button className="btn o sm" onClick={back}>← My programs</button>
      <h1>{p.name}</h1>
      <p className="sub">{board.role === "decider" ? "You score and decide." : "You score. A committee member who decides, or EFF National, makes the decision."}
        {p.max_award_cents != null ? ` Most per student: ${money(p.max_award_cents)}.` : ""}{p.fund_left_cents != null ? ` Left in the fund: ${money(p.fund_left_cents)}.` : ""}</p>
      <div className="sw-hero">
        {board.role === "decider" ? <button className="btn p sw-go pk-go" onClick={choose}>Pick who gets funded, one at a time →</button> : null}
        <button className="btn p sw-go" onClick={swipe} disabled={!sc.left}>{sc.left ? `Swipe through them (${sc.left} left) →` : "You've swiped everyone"}</button>
        <div className="sw-pools">
          <button className="sw-pool yes" onClick={() => pool("yes")}><b>♥ Possible</b><span>{sc.yes}</span></button>
          <button className="sw-pool maybe" onClick={() => pool("maybe")}><b>? Unsure</b><span>{sc.maybe}</span></button>
          <button className="sw-pool no" onClick={() => pool("no")}><b>✕ No</b><span>{sc.no}</span></button>
        </div>
      </div>
      <details className="rv-more"><summary>More ways to review</summary>
      <div className="rv-btns">
        {board.role === "decider" ? <button className="btn p" onClick={many}>Review many at once →</button> : null}
        {board.role === "decider" && pileN ? <button className="btn o rv-pilebtn" onClick={pile}>✓ Reviewed, ready to decide ({pileN}) →</button> : null}
        {board.role === "decider" && noN ? <button className="btn o rv-nobtn" onClick={nos}>🚩 Likely no, look first ({noN}) →</button> : null}
        {quickN ? <button className={board.role === "decider" ? "btn o" : "btn p"} onClick={quick}>Quick check ({quickN}{mineN ? " for you" : ""}) →</button> : null}
        <button className="btn o" onClick={openMoney}>Awards &amp; payouts →</button>
        {board.role === "decider" && board.held ? <PullIn n={board.held} pull={pull} /> : null}
      </div>
      </details>
      <details className="rv-more"><summary>See every application</summary>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "10px 0" }}>
        <input className="ffield" style={{ flex: 3, minWidth: 220 }} type="search" placeholder="Search name, school, or anything they wrote" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="ffield" style={{ flex: 1, minWidth: 160 }} value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
          <option value="auto">Highest score first</option><option value="unscored">Needs a score first</option><option value="flags">Flagged first</option><option value="oldest">First sent first</option>
        </select>
      </div>
      <h2>Waiting ({waiting.length})</h2>
      {waiting.length ? <div className="rv-list">{waiting.map(row)}</div> : <p className="tiny">{q ? "No matches." : "Nothing waiting right now. Thank you."}</p>}
      {[["more_info", "↩ Sent back, waiting on the student"], ["awarded", "✓ Approved"], ["withdrawn", "Withdrawn"], ["draft", "Not sent yet"]].map(([st, label]) => {
        const g = rest.filter((a) => a.status === st);
        return g.length ? <details key={st} className="rv-group" open={st === "more_info"}><summary><h2>{label} ({g.length})</h2></summary><div className="rv-list">{g.map(row)}</div></details> : null;
      })}
      </details>
    </>
  );
}

/* The saved "not this time" message, kept in this browser per program. Grocery Fund starts with the wording Shayna was shown on 11 Nov 2026. */
/* A rubric line whose key starts with t_ is a tick box worth its full points (Shayna, 11 Nov 2026: "a rubric on the side
   something we can tick ... a quick score that comes out with overall points"). */
export const isTick = (r: { key: string }) => r.key.startsWith("t_");

const QUICK_START: Record<string, string> = {
  "emergency-grant": "Thank you for applying for the EFF Emergency Grant. We're not able to award your request at this time. This is not a reflection of you or of your need. Please reach out to your college's financial aid office and dean of students about emergency funds on your campus, and visit reach.estherfundsfoundation.org/emergency for help near you. If things feel heavy, you can call or text 988 any time. \"For I know the thoughts that I think toward you, saith the LORD, thoughts of peace, and not of evil, to give you an expected end.\" Jeremiah 29:11",
  "reach-grocery-fund": "Thank you for applying to the REACH Grocery Fund. We received far more requests than we had cards to give, and we weren't able to select your application this time. The EFF Emergency Grant opens in January. Join the waiting list at reach.estherfundsfoundation.org/notify and we'll email you the day it opens. For food help near your campus right now, visit reach.estherfundsfoundation.org.",
};
const quickKey = (k: string) => `reach-review-quick:${k}`;

function AppView({ pass, board, a, say, busy, setBusy, back, reload, next }: { next: (id: string | null) => void; pass: string; board: Board; a: App; say: (m: string, bad?: boolean) => void; busy: boolean; setBusy: (b: boolean) => void; back: () => void; reload: (gone?: boolean) => void }) {
  const p = board.program;
  const [sc, setSc] = useState<Record<string, number>>(a.mine?.scores || {});
  const [note, setNote] = useState(a.mine?.note || "");
  const [dec, setDec] = useState({ note: "", amount: a.requested_cents ? String(Math.min(a.requested_cents, p.max_award_cents ?? a.requested_cents) / 100) : "" });
  const total = p.rubric.reduce((t, r) => t + (Number(sc[r.key]) || 0), 0);
  const max = p.rubric.reduce((t, r) => t + r.max, 0);
  const ck = ["submitted", "reviewing"].includes(a.status) ? clock(a.due_by) : null;
  const open = !["awarded", "not_selected"].includes(a.status);
  const [quick, setQuick] = useState(QUICK_START[p.key] || "");
  const [editQuick, setEditQuick] = useState(false);
  useEffect(() => { try { const v = localStorage.getItem(quickKey(p.key)); if (v != null) setQuick(v); } catch { /* private window */ } }, [p.key]);
  const saveQuick = (v: string) => { setQuick(v); try { localStorage.setItem(quickKey(p.key), v); } catch { /* private window */ } };
  const nextId = board.applications.filter((x) => x.id !== a.id && ["submitted", "reviewing"].includes(x.status)).sort((x, y) => (y.auto_score ?? -1) - (x.auto_score ?? -1))[0]?.id || null;
  async function quickNo() {
    if (quick.trim().length < 10) { say("Write your message first (10+ characters).", true); setEditQuick(true); return; }
    setBusy(true);
    try {
      const r = await fetch(`${MYEFF}/api/review`, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pass, action: "decide", id: a.id, status: "not_selected", note: quick.trim(), amount: null }) });
      const d = await r.json(); if (!r.ok) throw new Error(d.error);
      say(d.emailed ? `${fullName(a)} was emailed and is off your list.` : "Saved, but the email didn't send. EFF National will follow up.", !d.emailed);
      next(nextId);
    } catch (e) { say(e instanceof Error ? e.message : "That didn't save.", true); }
    setBusy(false);
  }

  async function file(key: string) {
    try {
      const r = await fetch(`${MYEFF}/api/review`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pass, action: "file", id: a.id, key }) });
      const d = await r.json(); if (!r.ok) throw new Error(d.error);
      window.open(d.url, "_blank", "noopener");
    } catch (e) { say(e instanceof Error ? e.message : "That file couldn't open.", true); }
  }
  async function score(go: boolean) {
    setBusy(true);
    const full = Object.fromEntries(p.rubric.map((r) => [r.key, Number(sc[r.key]) || 0]));
    try { await effRpc("eff_review_score", "", { p_token: pass, p_id: a.id, p_scores: full, p_note: note || null }); say(`Saved: ${total} / ${max}.`); if (go) next(nextId); else reload(); }
    catch (e) { say(e instanceof Error ? e.message : "That didn't save.", true); }
    setBusy(false);
  }
  async function decide(status: string) {
    if (status === "awarded" && !window.confirm(`Award ${fullName(a)} $${dec.amount}? They'll be emailed now, and EFF National pays it.`)) return;
    setBusy(true);
    try {
      const r = await fetch(`${MYEFF}/api/review`, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pass, action: "decide", id: a.id, status, note: dec.note, amount: status === "awarded" ? Number(dec.amount.replace(/[^0-9.]/g, "")) : null }) });
      const d = await r.json(); if (!r.ok) throw new Error(d.error);
      say(status === "reviewing" ? "Marked reviewing." : d.emailed ? "Done. The student has been emailed." : "Saved, but the email didn't send. EFF National will follow up.", !d.emailed && status !== "reviewing");
      reload();
    } catch (e) { say(e instanceof Error ? e.message : "That didn't save.", true); }
    setBusy(false);
  }
  /* "Reviewed by an EFF staff member": read, no decision yet. The student is emailed once that it's being reviewed. */
  const [revd, setRevd] = useState<{ at: string | null; by: string | null }>({ at: a.reviewed_at || null, by: a.reviewed_by || null });
  async function markRead(on: boolean) {
    setBusy(true);
    try {
      await effRpc("eff_review_mark", "", { p_token: pass, p_ids: [a.id], p_on: on });
      setRevd(on ? { at: new Date().toISOString(), by: "you" } : { at: null, by: null });
      say(on ? "Marked reviewed. The student was told her application is being reviewed." : "Reviewed mark taken off.");
    } catch (e) { say(e instanceof Error ? e.message : "That didn't save.", true); }
    setBusy(false);
  }
  const [bm, setBm] = useState(!!a.my_bm);
  const [bmNote, setBmNote] = useState(a.my_note || "");
  async function bookmark(on: boolean, text: string | null) {
    setBm(on);
    try { await effRpc("eff_review_bm_set", "", { p_token: pass, p_id: a.id, p_on: on, p_note: text }); say(on ? (text != null ? "Note saved." : "Bookmarked. It's under your name at the top.") : "Bookmark taken off."); }
    catch (e) { setBm(!on); say(e instanceof Error ? e.message : "That didn't save.", true); }
  }
  async function recuse() {
    if (!window.confirm("Step aside from this student? It moves off your list and the committee will know you stepped aside (not why).")) return;
    try { await effRpc("eff_review_recuse", "", { p_token: pass, p_id: a.id, p_reason: null }); say("You stepped aside. Thank you."); reload(true); }
    catch (e) { say(e instanceof Error ? e.message : "That didn't save.", true); }
  }

  return (
    <>
      <button className="btn o sm" onClick={back}>← {p.name}</button>
      <h1>{fullName(a)}</h1>
      <p className="sub">{a.number} · {STATUS[a.status] || a.status} · sent {when(a.submitted_at)}{a.school ? ` · ${a.school}` : ""}{a.level ? ` · ${a.level}` : ""}{a.state ? ` · ${a.state}` : ""}</p>
      {open ? (
        <div className={`rv-readbar${revd.at ? " on" : ""}`}>
          {revd.at ? (
            <><span>✓ Reviewed by {revd.by === "you" ? "you" : revd.by || "an EFF staff member"}{revd.by === "you" ? "" : ` · ${when(revd.at)}`}</span>
            <button className="btn o sm" disabled={busy} onClick={() => markRead(false)}>Undo</button></>
          ) : (
            <><span>Read it? Let her know it&rsquo;s being reviewed. No decision yet.</span>
            <button className="btn sm" disabled={busy} onClick={() => markRead(true)}>✓ Reviewed by EFF staff</button></>
          )}
        </div>
      ) : null}
      {board.role === "decider" && open ? <div className="rv-bmbar"><SendBack a={a} pass={pass} say={say} done={() => next(nextId)} /></div> : null}
      <Answered a={a} />
      <div className={`rv-bmbar${bm ? " on" : ""}`}>
        <button className={`rv-star${bm ? " on" : ""}`} onClick={() => bookmark(!bm, null)}>{bm ? "★ Bookmarked" : "☆ Bookmark"}</button>
        {bm ? <textarea className="ffield rv-note" rows={1} placeholder="Your private note (only you see it)" value={bmNote} onChange={(e) => setBmNote(e.target.value)} onBlur={(e) => { if (e.target.value !== (a.my_note || "")) bookmark(true, e.target.value); }} /> : <span className="tiny">Save her to your list under your name.</span>}
      </div>
      {a.ai_summary?.sum ? (
        <div className={`rv-ai ${a.ai_summary.call || ""}`}>
          <p className="rv-aisum">{a.ai_summary.sum}</p>
          {a.ai_summary.checks?.length ? <ul className="rv-aichk">{a.ai_summary.checks.map((c, i) => <li key={i}>{c}</li>)}</ul> : null}
          <p className="rv-aicall"><b>{a.ai_summary.call === "fund" ? "Suggest: fund" : a.ai_summary.call === "not" ? "Suggest: not this time" : "Suggest: look closer"}</b>{a.ai_summary.why ? ` · ${a.ai_summary.why}` : ""}</p>
        </div>
      ) : null}
      {ck ? <div className={`rv-banner ${ck.cls}`}><b>{ck.cls === "late" ? "Past the promise" : ck.text}</b> <span>The student was told EFF decides by {when(a.due_by)} ET.</span></div> : null}
      {a.requested_cents ? <p><b>Asks for {money(a.requested_cents)}</b></p> : null}
      {a.auto_score != null || a.auto_flags?.length ? (
        <section className="card">
          <h2>Automatic score: {a.auto_score ?? "–"} / 100</h2>
          {a.auto_flags?.length ? a.auto_flags.map((f) => <p key={f} className="tiny" style={{ margin: "3px 0", color: "#9a3412" }}>⚑ {f}</p>) : <p className="tiny">No flags.</p>}
          {a.auto_detail?.student ? <p className="tiny">Student check: {a.auto_detail.student.school ? <>school email belongs to <b>{a.auto_detail.student.school}</b></> : a.auto_detail.student.edu ? <>.edu email ({a.auto_detail.student.domain}), college not on our list</> : <>no school email</>}</p> : null}
          {a.auto_detail?.lines?.length ? <div className="tiny">{a.auto_detail.lines.map((l) => <div key={l.label} style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid rgba(0,0,0,.06)", padding: "2px 0" }}><span>{l.label}</span><b>{l.got} / {l.max}</b></div>)}</div> : null}
          <p className="tiny" style={{ opacity: 0.8 }}>The score ranks applications from their answers. You still decide.</p>
        </section>
      ) : null}
      <div className={p.rubric.length ? "rv-two" : undefined}>
      <section className="card">
        <h2>Their answers</h2>
        {p.questions.map((q) => { const v = a.answers[q.key]; return <div key={q.key} className="rv-ans"><div className="tiny"><b>{q.label}</b></div><div>{Array.isArray(v) ? v.join(", ") : v ? String(v) : <span className="tiny">No answer</span>}</div></div>; })}
        {a.documents.length ? <><h3>Documents</h3>{a.documents.map((f) => <p key={f.key}><button className="btn o sm" onClick={() => file(f.key)}>Open</button> {p.documents.find((x) => x.key === f.key)?.label || f.key}: {f.name}</p>)}<p className="tiny">Files open for two minutes. Please don&rsquo;t download or save them.</p></> : null}
      </section>
      {p.rubric.length ? (
        <section className="card rv-score">
          <h2>Your score <span className="rv-total">{total}</span><span className="tiny"> / {max}</span></h2>
          {p.rubric.some(isTick) ? <p className="tiny" style={{ margin: 0 }}>Tick what is true for this student. Each tick adds its points. Go by the facts and the proof, not by how the story is written.</p> : null}
          {p.rubric.map((r) => isTick(r) ? (
            <label key={r.key} className={`rv-tick${Number(sc[r.key]) > 0 ? " on" : ""}`}>
              <input type="checkbox" checked={Number(sc[r.key]) > 0} onChange={(e) => setSc({ ...sc, [r.key]: e.target.checked ? r.max : 0 })} />
              <span><b>{r.label}</b>{r.guide ? <span className="tiny"> {r.guide}</span> : null}</span>
              <em>+{r.max}</em>
            </label>
          ) : (
            <div key={r.key} className="rv-srow">
              <div><b>{r.label}</b> <span className="tiny">out of {r.max}</span>{r.guide ? <div className="tiny">{r.guide}</div> : null}
                <input type="range" min={0} max={r.max} value={Number(sc[r.key] ?? 0)} onChange={(e) => setSc({ ...sc, [r.key]: Number(e.target.value) })} aria-label={r.label} /></div>
              <input className="ffield" inputMode="numeric" value={sc[r.key] ?? ""} placeholder={`0–${r.max}`} onChange={(e) => setSc({ ...sc, [r.key]: Math.min(r.max, Number(e.target.value.replace(/\D/g, "")) || 0) })} />
            </div>
          ))}
          <input className="ffield" placeholder="A note for the committee (optional, the student never sees it)" value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="rv-btns"><button className="btn p sm" disabled={busy} onClick={() => score(false)}>{a.mine ? "Update my score" : "Save my score"}</button>
            {nextId ? <button className="btn o sm" disabled={busy} onClick={() => score(true)}>Save &amp; open the next one →</button> : null}</div>
          {a.others ? (
            <div className="tiny">
              <p>Committee average: <b>{a.score_avg ?? "–"}</b> / {max} from {a.score_count} reviewer{a.score_count === 1 ? "" : "s"}.</p>
              {a.others.map((o, i) => <p key={i}>{o.name}: {o.total}{o.note ? ` · ${o.note}` : ""}</p>)}
            </div>
          ) : null}
          {a.score_count > 0 && !a.mine ? <p className="tiny">Already scored by the committee. You don&rsquo;t have to score it too; add yours only if you want to.</p> : null}
        </section>
      ) : null}
      </div>
      {board.role === "decider" && open ? (
        <section className="card rv-dec">
          <h2>Not this time, in one tap</h2>
          {editQuick ? <textarea className="ffield" rows={5} value={quick} onChange={(e) => saveQuick(e.target.value)} aria-label="Your saved message" />
            : <p className="tiny" style={{ whiteSpace: "pre-wrap" }}>{quick ? <>&ldquo;{quick}&rdquo;</> : "No saved message yet."}</p>}
          <div className="rv-btns">
            <button className="btn p sm" disabled={busy} onClick={quickNo}>Send this &amp; go to the next one →</button>
            <button className="btn o sm" onClick={() => setEditQuick(!editQuick)}>{editQuick ? "Done" : "Change the message"}</button>
          </div>
          <p className="tiny" style={{ opacity: 0.8 }}>The student is emailed this message, and the application leaves your waiting list.{p.key === "reach-grocery-fund" ? " Their answers and files are wiped automatically 3 days later." : ""}</p>
        </section>
      ) : null}
      {board.role === "decider" && open ? (
        <section className="card rv-dec">
          <h2>Decide</h2>
          <textarea className="ffield" rows={3} placeholder="Note to the student. They read this. Required to ask for more or to say not this time." value={dec.note} onChange={(e) => setDec({ ...dec, note: e.target.value })} />
          <input className="ffield" placeholder="Award amount in dollars (e.g. 500)" value={dec.amount} onChange={(e) => setDec({ ...dec, amount: e.target.value })} />
          <p className="tiny">{p.max_award_cents != null ? `Most per student: ${money(p.max_award_cents)}. ` : ""}{p.fund_left_cents != null ? `Left in the fund: ${money(p.fund_left_cents)}. ` : ""}{p.fund_left_cents != null && Number(dec.amount) > 0 ? `After this award: ${money(p.fund_left_cents - Math.round(Number(dec.amount) * 100))}. ` : ""}EFF National pays every award, to the vendor when it can.</p>
          <div className="rv-btns">
            <button className="btn o sm" disabled={busy} onClick={() => decide("reviewing")}>Mark reviewing</button>
            <button className="btn p sm" disabled={busy} onClick={() => decide("awarded")}>{p.kind === "emergency" ? "Approve" : "Award"}</button>
            <button className="btn o sm" disabled={busy} onClick={() => decide("not_selected")}>{p.kind === "emergency" ? "Not right now (refer)" : "Not this time"}</button>
            <button className="btn o sm" disabled={busy} onClick={() => decide("more_info")}>{p.kind === "emergency" ? "Need more information" : "Ask for more"}</button>
          </div>
          {p.kind === "emergency" ? <p className="tiny">Approve tells her how she&rsquo;ll be paid (Zelle or Cash App for groceries and gas, straight to the company for bills). Not right now sends your note, help she can reach today, and the date she can apply again (3 weeks). Need more information asks for what you write and lets her upload it.</p> : null}
        </section>
      ) : null}
      {!open ? <section className="card"><p>{a.status === "awarded" ? `Awarded ${a.award_amount ? `$${a.award_amount}` : ""}` : "Not selected"} on {when(a.decided_at)}.</p>{a.decision_note ? <p className="tiny">Told the student: &ldquo;{a.decision_note}&rdquo;</p> : null}</section> : null}
      {a.more_info && a.status === "more_info" ? <p className="tiny">Asked the student: &ldquo;{a.more_info}&rdquo;</p> : null}
      <p><button className="btn o sm" onClick={recuse}>I know this student</button></p>
    </>
  );
}

/* The later pool: everyone who applied after the 300 being reviewed. They don't know they're waiting; EFF pulls them in when it's ready. */
function PullIn({ n, pull }: { n: number; pull: (n: number) => void }) {
  const [open, setOpen] = useState(false);
  const [k, setK] = useState(String(Math.min(n, 50)));
  if (!open) return <button className="btn o" onClick={() => setOpen(true)}>Later pool ({n}) · pull in →</button>;
  return (
    <span className="rv-pull">
      <input className="ffield" inputMode="numeric" value={k} onChange={(e) => setK(e.target.value.replace(/\D/g, "").slice(0, 3))} aria-label="How many to pull in" />
      <button className="btn p sm" disabled={!Number(k)} onClick={() => { pull(Math.min(Number(k), n)); setOpen(false); }}>Pull in the next {Math.min(Number(k) || 0, n)} (oldest first)</button>
      <button className="btn o sm" onClick={() => setOpen(false)}>Cancel</button>
    </span>
  );
}
