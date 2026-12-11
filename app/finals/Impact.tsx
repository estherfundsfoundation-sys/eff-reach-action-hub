"use client";

/* The Finals Fuel public impact report (29 Nov 2026, Shayna: "document this impact report on our page so people dont think
   we are scams"). Live from MyEFF's eff_finals_impact(): coffees sent, dollars given, colleges and states reached, HBCUs,
   and every college by its official name. Counts only: never a student's name or email (the opt-in wall is separate). */
import Link from "next/link";
import { useEffect, useState } from "react";
import { call } from "../myreach/pass";

type Row = { college: string; state: string | null; hbcu: boolean; n: number };
export type ImpactData = { season: string; name: string; goal: number; sent: number; cents: number; colleges: number; states: number; hbcus: number;
  first_at: string | null; last_at: string | null; list: Row[]; by_state: Record<string, number> };

const money = (c: number) => `$${(c / 100).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
const when = (s: string | null) => s ? new Date(s).toLocaleString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + " ET" : "";

export default function Impact({ full = false }: { full?: boolean }) {
  const [d, setD] = useState<ImpactData | null>(null);
  const [all, setAll] = useState(full);
  useEffect(() => {
    let live = true;
    const go = () => call<ImpactData>("eff_finals_impact", {}).then((x) => { if (live) setD(x); }).catch(() => {});
    go();
    const t = setInterval(go, 60000);
    return () => { live = false; clearInterval(t); };
  }, []);
  if (!d || !d.sent) return null;
  const list = all ? d.list : d.list.slice(0, 12);
  const states = Object.entries(d.by_state).sort((a, b) => b[1] - a[1]);
  return (
    <section className="ff-imp" aria-labelledby="ff-imp-h">
      <span className="ff-imp-kick">Live impact report · Fall 2026</span>
      <h2 id="ff-imp-h">Real coffee. Real students. Counted live.</h2>
      <p className="ff-imp-lead">Every number here comes straight from our records the moment a card is sent. Each student confirmed a college .edu email before EFF sent anything, and Esther Funds Foundation (a 501(c)(3), EIN 93-4917509) paid for every card.</p>
      <div className="ff-imp-stats">
        <div><b>{d.sent.toLocaleString()}</b><span>coffees sent{d.goal && d.sent < d.goal ? ` of ${d.goal}` : ""}</span></div>
        <div><b>{money(d.cents)}</b><span>given to students</span></div>
        <div><b>{d.colleges}</b><span>colleges reached</span></div>
        <div><b>{d.states}</b><span>states</span></div>
        <div><b>{d.hbcus}</b><span>HBCUs</span></div>
      </div>
      {d.goal && d.sent < d.goal ? <div className="ff-imp-bar" role="img" aria-label={`${d.sent} of ${d.goal} sent`}><i style={{ width: `${Math.min(100, (d.sent / d.goal) * 100)}%` }} /></div> : null}
      <h3>Where the coffee went</h3>
      <ul className="ff-imp-list">
        {list.map((r) => (
          <li key={r.college}><span>{r.college}{r.state ? <em>, {r.state}</em> : null}{r.hbcu ? <i>HBCU</i> : null}</span><b>{r.n} ☕</b></li>
        ))}
      </ul>
      {!all && d.list.length > 12 ? <button className="sc-btn ff-imp-more" onClick={() => setAll(true)}>See all {d.list.length} colleges</button> : null}
      {full && states.length ? (<>
        <h3>By state</h3>
        <div className="ff-imp-states">{states.map(([s, n]) => <span key={s}><b>{s}</b> {n}</span>)}</div>
      </>) : null}
      <p className="sc-small">First card sent {when(d.first_at)} · latest {when(d.last_at)}. Updates every minute. We never show a student&rsquo;s name unless she chose the wall. Not sponsored or endorsed by Starbucks.{!full ? <> <Link href="/finals/impact">Open the full report</Link>.</> : null}</p>
    </section>
  );
}
