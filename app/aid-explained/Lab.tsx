"use client";

import { useState } from "react";

/* Try it: one thing to DO in every part of the aid story (14 Dec 2026, Shayna: "interactive interactive practical
   where they can interact with it like a story"). Every number and rule here is one the story already states in
   content.ts; nothing new is claimed. Pretend money on purpose, like the story. Nothing is sent or kept. */

export const LAB_TITLE: Record<string, string> = {
  gap: "Slide the family number and watch the gap move",
  pell: "Spend the Pell piggy bank, semester by semester",
  loans: "Open the three locks on Maya’s loan",
  sap: "Pass or fail her classes and watch the line",
  second: "Guess what the aid office can change",
  balance: "Find the real number you need to pay",
  leave: "Drag the day you leave and see what you keep",
  pots: "Work a few weeks and try to pay today’s bill",
};

function Gap() {
  const [fam, setFam] = useState(3);
  const [sch, setSch] = useState(false);
  const gap = 10 - fam; const s = sch ? Math.min(2, gap) : 0;
  return (
    <div className="lab">
      <p className="lab-ask">One year costs <b>$10</b>. Slide Maya’s family number.</p>
      <label className="lab-slide"><span>Family number <b>{fam}</b></span>
        <input type="range" min={0} max={9} step={1} value={fam} onChange={(e) => setFam(Number(e.target.value))} aria-label="Family number" /></label>
      <div className="lab-blocks" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => <i key={i} className={i < fam ? "fam" : i < fam + s ? "sch" : "gap"} />)}
      </div>
      <p className="lab-key"><span><i className="k fam" />family number</span><span><i className="k gap" />the gap</span>{sch ? <span><i className="k sch" />outside scholarship</span> : null}</p>
      <p className="lab-out" aria-live="polite">$10 price tag − {fam} family number = <b>${gap} gap</b></p>
      <button type="button" className={`lab-chip${sch ? " on" : ""}`} aria-pressed={sch} onClick={() => setSch(!sch)}>{sch ? "✓ " : "+ "}Add a $2 scholarship from outside</button>
      {sch ? <p className="lab-note" aria-live="polite">The scholarship fills ${s} of the gap. Other aid now has <b>${gap - s}</b> to fill, not ${gap}. Everything has to fit under the price tag.</p> : null}
    </div>
  );
}

function Pell() {
  const [left, setLeft] = useState(12);
  const [last, setLast] = useState(0);
  const take = (credits: number) => { if (left <= 0) return; setLeft(Math.max(0, Math.round((left - credits / 12) * 100) / 100)); setLast(credits); };
  const pct = Math.round((last / 12) * 100);
  return (
    <div className="lab">
      <p className="lab-ask">Maya’s Pell bank holds about <b>12 full-time semesters</b>, for life. Give her a semester.</p>
      <div className="lab-coins" role="img" aria-label={`${left} of 12 semesters left`}>
        {Array.from({ length: 12 }, (_, i) => { const f = Math.max(0, Math.min(1, left - i)); return <i key={i} style={{ background: `linear-gradient(to top, var(--y) ${f * 100}%, transparent ${f * 100}%)` }} />; })}
      </div>
      <div className="lab-row">
        <button type="button" className="lab-chip" disabled={left <= 0} onClick={() => take(12)}>12 credits</button>
        <button type="button" className="lab-chip" disabled={left <= 0} onClick={() => take(9)}>9 credits</button>
        <button type="button" className="lab-chip" disabled={left <= 0} onClick={() => take(6)}>6 credits</button>
        <button type="button" className="lab-chip quiet" onClick={() => { setLeft(12); setLast(0); }}>Start over</button>
      </div>
      <p className="lab-out" aria-live="polite">
        {left <= 0 ? <>The bank is empty. <b>Pell is over for good.</b> Nobody can refill it: not her school, not an appeal.</>
          : last ? <>That semester paid <b>{pct}%</b> of her Pell and used {pct === 100 ? "one whole semester" : `${pct}% of a semester`} from the bank. <b>{left}</b> left.</>
            : <>Tap a semester. Fewer classes means a smaller gift, and a smaller bite out of the bank.</>}
      </p>
    </div>
  );
}

const LOCKS: [string, string][] = [
  ["Accept it", "In her school’s portal."],
  ["Entrance counseling", "A short online class at StudentAid.gov."],
  ["Sign the promise note", "The Master Promissory Note (MPN), at StudentAid.gov."],
];
function Loans() {
  const [on, setOn] = useState([false, false, false]);
  const [dad, setDad] = useState<"" | "refuse" | "denied">("");
  const [yr, setYr] = useState<"" | "low" | "high">("");
  const n = on.filter(Boolean).length;
  return (
    <div className="lab">
      <p className="lab-ask">Maya clicked yes, but her <b>$2</b> isn’t moving. Open all three locks.</p>
      <div className="lab-locks">
        {LOCKS.map(([t, d], i) => (
          <button key={t} type="button" className={`lab-lock${on[i] ? " on" : ""}`} aria-pressed={on[i]} onClick={() => setOn(on.map((v, j) => (j === i ? !v : v)))}>
            <span aria-hidden="true">{on[i] ? "🔓" : "🔒"}</span><b>{i + 1}. {t}</b><small>{d}</small>
          </button>
        ))}
      </div>
      <p className={`lab-out${n === 3 ? " win" : ""}`} aria-live="polite">{n === 3 ? <>All three done. <b>The $2 moves to Maya’s bill.</b></> : <>{3 - n} to go. Miss one and the money just sits there.</>}</p>
      <p className="lab-ask two">Now the door most families never hear about. Her dad…</p>
      <div className="lab-row">
        <button type="button" className={`lab-chip${dad === "refuse" ? " on" : ""}`} aria-pressed={dad === "refuse"} onClick={() => { setDad("refuse"); setYr(""); }}>says “I won’t apply”</button>
        <button type="button" className={`lab-chip${dad === "denied" ? " on" : ""}`} aria-pressed={dad === "denied"} onClick={() => setDad("denied")}>applies and is told no</button>
      </div>
      {dad === "refuse" ? <p className="lab-note" aria-live="polite">The door stays shut. A refusal opens nothing. Only a real “no” on a Parent PLUS application does.</p> : null}
      {dad === "denied" ? (
        <div aria-live="polite">
          <p className="lab-note">The door opens. Maya can borrow more in her own name. What year is she?</p>
          <div className="lab-row">
            <button type="button" className={`lab-chip${yr === "low" ? " on" : ""}`} aria-pressed={yr === "low"} onClick={() => setYr("low")}>Freshman or sophomore</button>
            <button type="button" className={`lab-chip${yr === "high" ? " on" : ""}`} aria-pressed={yr === "high"} onClick={() => setYr("high")}>Junior or senior</button>
          </div>
          {yr ? <p className="lab-out win"><b>{yr === "low" ? "$4,000" : "$5,000"} more a year.</b> And a “yes” never forces her dad to borrow.</p> : null}
        </div>
      ) : null}
    </div>
  );
}

const CLASSES = ["English", "Biology", "Math", "History", "Chemistry", "Art"];
function Sap() {
  const [pass, setPass] = useState([true, true, true, false, false, false]);
  const [gpa, setGpa] = useState(1.8);
  const p = pass.filter(Boolean).length; const paceOk = p * 3 >= pass.length * 2; const gpaOk = gpa >= 2;
  return (
    <div className="lab">
      <p className="lab-ask">Maya signed up for six classes. She failed two and dropped one. <b>Tap a class to change how it went.</b></p>
      <div className="lab-classes">
        {CLASSES.map((c, i) => <button key={c} type="button" className={`lab-class${pass[i] ? " on" : ""}`} aria-pressed={pass[i]} onClick={() => setPass(pass.map((v, j) => (j === i ? !v : v)))}><b>{c}</b><small>{pass[i] ? "Passed" : "Not passed"}</small></button>)}
      </div>
      <div className="lab-meter"><i style={{ width: `${Math.round((p / pass.length) * 100)}%` }} className={paceOk ? "ok" : "bad"} /><u style={{ left: "66.7%" }} /></div>
      <p className="lab-key">Passed {p} of {pass.length}. The line is about 2 out of every 3.</p>
      <label className="lab-slide"><span>Her grade average <b>{gpa.toFixed(1)}</b> (the line is 2.0, about a C)</span>
        <input type="range" min={0} max={4} step={0.1} value={gpa} onChange={(e) => setGpa(Number(e.target.value))} aria-label="Grade average" /></label>
      <p className={`lab-out${paceOk && gpaOk ? " win" : ""}`} aria-live="polite">
        {paceOk && gpaOk ? <><b>Inside the lines.</b> Her aid keeps paying.</>
          : <><b>Outside the lines</b> ({[!paceOk ? "not enough classes finished" : "", !gpaOk ? "grades under 2.0" : ""].filter(Boolean).join(" and ")}). Aid stops until she passes enough classes, uses a warning semester if her school gives one, or wins an appeal.</>}
      </p>
      <p className="lab-note">There’s a third line too: time. A 4-year degree lets her attempt about 6 years’ worth of classes.</p>
    </div>
  );
}

const CAN: { t: string; can: boolean; why: string }[] = [
  { t: "Use this year’s real income after her mom lost her job", can: true, why: "That’s changing an ingredient. Bring proof of the change." },
  { t: "Just type in a lower family number", can: false, why: "They can change the ingredients, never the number itself." },
  { t: "Add a laptop, childcare or medical bills to her costs", can: true, why: "Real costs can be added to the price tag." },
  { t: "Skip a rule for her", can: false, why: "Nobody at the aid office can skip a rule." },
  { t: "Treat her as independent because her home is abusive or unsafe", can: true, why: "That’s a dependency override. She can ask." },
  { t: "Raise a lifetime limit, like the Pell piggy bank", can: false, why: "A lifetime limit can’t be raised by anyone." },
  { t: "Treat her as independent only because her parents won’t pay", can: false, why: "It’s hard, but on its own it doesn’t open that door." },
];
function Second() {
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<boolean | null>(null);
  const [right, setRight] = useState(0);
  if (i >= CAN.length) {
    return (
      <div className="lab">
        <p className="lab-out win" aria-live="polite"><b>{right} of {CAN.length}.</b> A second look can change the ingredients, never the recipe.</p>
        <button type="button" className="lab-chip" onClick={() => { setI(0); setPick(null); setRight(0); }}>Play again</button>
      </div>
    );
  }
  const c = CAN[i];
  return (
    <div className="lab">
      <p className="lab-ask">Maya asks the aid office for a second look. <b>Can they do this?</b></p>
      <div className="lab-card"><small>{i + 1} of {CAN.length}</small><p>{c.t}</p></div>
      {pick === null ? (
        <div className="lab-row">
          <button type="button" className="lab-chip big" onClick={() => { setPick(true); if (c.can) setRight(right + 1); }}>They can</button>
          <button type="button" className="lab-chip big" onClick={() => { setPick(false); if (!c.can) setRight(right + 1); }}>They can’t</button>
        </div>
      ) : (
        <div aria-live="polite">
          <p className={`lab-out${pick === c.can ? " win" : ""}`}><b>{pick === c.can ? "Yes." : "Not quite."}</b> They {c.can ? "can" : "can’t"}. {c.why}</p>
          <button type="button" className="lab-chip on" onClick={() => { setI(i + 1); setPick(null); }}>{i + 1 < CAN.length ? "Next one →" : "See my score →"}</button>
        </div>
      )}
    </div>
  );
}

const money = (v: string) => { const n = Number(v.replace(/[^0-9.]/g, "")); return Number.isFinite(n) ? n : 0; };
const usd = (n: number) => `$${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
function Balance() {
  const [owe, setOwe] = useState("900");
  const [magic, setMagic] = useState("500");
  const [copied, setCopied] = useState(false);
  const o = money(owe); const m = money(magic); const pay = Math.max(0, o - m);
  const ASK = "What balance do I need to get under to register?";
  async function copy() { try { await navigator.clipboard.writeText(ASK); setCopied(true); setTimeout(() => setCopied(false), 2200); } catch { /* she can still read it */ } }
  return (
    <div className="lab">
      <p className="lab-ask">These are Maya’s numbers. <b>Change them to yours.</b></p>
      <div className="lab-two">
        <label className="lab-in"><span>I owe my school</span><div><i>$</i><input inputMode="decimal" value={owe} onChange={(e) => setOwe(e.target.value)} aria-label="What I owe my school" /></div></label>
        <label className="lab-in"><span>My school’s magic number</span><div><i>$</i><input inputMode="decimal" value={magic} onChange={(e) => setMagic(e.target.value)} aria-label="My school's magic number" /></div></label>
      </div>
      <p className={`lab-out big${pay > 0 ? "" : " win"}`} aria-live="polite">
        {o <= 0 ? <>Type what you owe.</> : pay > 0 ? <>To register you need to pay about <b>{usd(pay)}</b>. Not the whole {usd(o)}.</> : <>You’re already at or under that line. Ask the bursar why the hold is still on.</>}
      </p>
      <div className="lab-say"><small>Don’t know your magic number? Ask the bursar this, word for word:</small><p>“{ASK}”</p>
        <button type="button" className="lab-chip" onClick={copy}>{copied ? "Copied ✓" : "Copy the words"}</button></div>
      <p className="lab-note">Every school sets its own. One says $225, another $500, another everything.</p>
    </div>
  );
}

function Leave() {
  const [pct, setPct] = useState(20);
  const earned = pct > 60 ? 100 : pct;
  return (
    <div className="lab">
      <p className="lab-ask">Maya’s cousin left in week 3. <b>Drag the day he leaves.</b></p>
      <label className="lab-slide"><span>He leaves <b>{pct}%</b> of the way through the term</span>
        <input type="range" min={0} max={100} step={5} value={pct} onChange={(e) => setPct(Number(e.target.value))} aria-label="How far into the term" /></label>
      <div className="lab-meter tall"><i style={{ width: `${earned}%` }} className={earned === 100 ? "ok" : "mid"} /><u style={{ left: "60%" }} /><em style={{ left: "60%" }}>60% line</em></div>
      <p className={`lab-out${earned === 100 ? " win" : ""}`} aria-live="polite">
        {earned === 100 ? <>Past 60%. <b>He earned all of it.</b> Nothing goes back.</> : <>He earned <b>{earned}%</b> of his aid. The other <b>{100 - earned}%</b> goes back, and that can turn into a bill.</>}
      </p>
      <p className="lab-note">A cushion: half of grant money is protected when you leave, and owing $50 or less of grant money is forgiven.</p>
    </div>
  );
}

function Pots() {
  const [wk, setWk] = useState(1);
  const [file, setFile] = useState<"" | "early" | "late">("");
  const earned = wk * 100; const BILL = 1278;
  return (
    <div className="lab">
      <p className="lab-ask">Pretend award: <b>$1,500</b> of work-study, about $100 a week. A <b>$1,278</b> bill is due this week. Work a few weeks.</p>
      <label className="lab-slide"><span>Week <b>{wk}</b> of 15</span>
        <input type="range" min={1} max={15} step={1} value={wk} onChange={(e) => setWk(Number(e.target.value))} aria-label="Week of the semester" /></label>
      <div className="lab-meter"><i style={{ width: `${(earned / 1500) * 100}%` }} className="mid" /><u style={{ left: `${(BILL / 1500) * 100}%` }} /></div>
      <p className="lab-out" aria-live="polite">
        {earned >= BILL ? <>By week {wk} she has earned <b>{usd(earned)}</b>. Enough now, but <b>the bill was due in week 1.</b></> : <>She has earned <b>{usd(earned)}</b>. The bill is {usd(BILL)} today. <b>Work-study can’t clear it.</b></>}
      </p>
      <p className="lab-ask two">The other pot is a line. When does Maya file her FAFSA?</p>
      <div className="lab-row">
        <button type="button" className={`lab-chip${file === "early" ? " on" : ""}`} aria-pressed={file === "early"} onClick={() => setFile("early")}>In October, when it opens</button>
        <button type="button" className={`lab-chip${file === "late" ? " on" : ""}`} aria-pressed={file === "late"} onClick={() => setFile("late")}>In the spring</button>
      </div>
      {file ? <p className="lab-note" aria-live="polite">{file === "early" ? "She’s near the front of the line, and her school’s pot still has money in it." : "By then her school’s pot may be empty. When the pot is empty, it’s empty."}</p> : null}
    </div>
  );
}

export function Lab({ k }: { k: string }) {
  if (k === "gap") return <Gap />;
  if (k === "pell") return <Pell />;
  if (k === "loans") return <Loans />;
  if (k === "sap") return <Sap />;
  if (k === "second") return <Second />;
  if (k === "balance") return <Balance />;
  if (k === "leave") return <Leave />;
  if (k === "pots") return <Pots />;
  return null;
}
