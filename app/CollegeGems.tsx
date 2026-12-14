"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { count } from "./Count";
import { rpc, dueLabel, hasAmount, amountLine, type Card } from "./scholarships/lib";
import "./gems.css";

/* Hidden gems (14 Dec 2026, Shayna: "famu has the famu rise scholarship that helps with balances ... our website
   should cover hidden gems such as that"). What one college has for a student who owes money: the first paths of
   EFF's guide to that college (emergency money, holds and balances) and the scholarships at that college made for a
   balance, an emergency, finishing or coming back. One read of MyEFF's eff_college_gems; nothing about the student
   is sent or kept. `paths` shows the guide paths too (Balance Review); Get Help and the college page already show
   them, so there it lists only the gems. */
type Path = { id: string; section: string; title: string; summary: string | null; amount_text: string | null; steps: string[] | null; form_url: string | null; source_url: string; office?: string | null };
type Kind = "balance" | "emergency" | "completion" | "comeback" | "last_dollar";
type Gem = Card & { current?: boolean; gem: { kind: Kind; name: string; note: string | null; by: string; statewide: boolean } };
type Res = { unitid: number; name: string; state: string | null; guide: boolean; paths: Path[]; gems: Gem[] };

const KIND: Record<Kind, string> = { balance: "Helps with a balance", emergency: "Emergency money", completion: "For finishing your degree", comeback: "For coming back to finish", last_dollar: "Covers what aid doesn’t" };
const SECTION: Record<string, string> = { emergency_money: "Emergency money", holds_balances: "Holds and balances" };
const ASK = "Do you have an emergency fund, a completion grant or a balance relief fund I can apply for? I owe a balance and I want to stay enrolled.";

export default function CollegeGems({ unitid, name, paths = false, ask = false }: { unitid: number; name?: string | null; paths?: boolean; ask?: boolean }) {
  const [d, setD] = useState<Res | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    let on = true; setD(null); setFailed(false);
    rpc<Res | null>("eff_college_gems", { p_unitid: unitid }).then((r) => { if (on) { setD(r); if (r && (r.gems.length || (paths && r.paths.length))) count("gems"); } }).catch(() => { if (on) setFailed(true); });
    return () => { on = false; };
  }, [unitid, paths]);

  const college = d?.name || name || "your college";
  const ps = paths ? d?.paths ?? [] : [];
  const gems = d?.gems ?? [];
  if (failed || !d) return null;
  if (!ps.length && !gems.length) {
    if (!ask) return null;
    return (
      <section className="gm">
        <h2 className="gm-h">Ask {college} about its own funds</h2>
        <p className="gm-lead">Many colleges keep a small fund for students who owe a balance or are close to finishing, and most students never hear about it. REACH hasn&rsquo;t found one at {college} yet, so ask financial aid in these words:</p>
        <blockquote className="gm-say">{ASK}</blockquote>
        <div className="gm-acts">
          <button type="button" className="gm-btn" onClick={() => { navigator.clipboard?.writeText(ASK).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }).catch(() => {}); }}>{copied ? "Copied" : "Copy what to say"}</button>
          <Link className="gm-btn ghost" href="/scholarships/missing">Know a fund there? Tell us</Link>
        </div>
      </section>
    );
  }
  return (
    <section className="gm">
      <h2 className="gm-h">{ps.length ? `At ${college}: money made for this` : `Hidden gems at ${college}`}</h2>
      <p className="gm-lead">{ps.length ? "Funds and rules at your own college for students who owe a balance or hit an emergency. Most students never hear about them. Ask early: they run out." : "Funds at your college made for a balance, an emergency or finishing your degree. Most students never hear about them. Ask early: they run out."}</p>
      {ps.length ? (
        <ul className="gm-list">
          {ps.map((p) => (
            <li key={p.id} className="gm-item">
              <span className="gm-chip">{SECTION[p.section] || "On your campus"}</span>
              <h3>{p.title}</h3>
              {p.office ? <p className="gm-small">{p.office}</p> : null}
              {p.summary ? <p>{p.summary}</p> : null}
              {p.amount_text ? <p className="gm-amt">{p.amount_text}</p> : null}
              {p.steps?.length ? <ol className="gm-steps">{p.steps.slice(0, 3).map((x, i) => <li key={i}>{x}</li>)}</ol> : null}
              <div className="gm-acts">
                {p.form_url ? <a className="gm-btn" href={p.form_url} target="_blank" rel="noopener noreferrer">Open the form</a> : null}
                <a className="gm-btn ghost" href={p.source_url} target="_blank" rel="noopener noreferrer">Their page</a>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {gems.length ? (
        <>
          {ps.length ? <h3 className="gm-sub">Hidden gems at {college}</h3> : null}
          <ul className="gm-list">
            {gems.map((g) => (
              <li key={g.slug} className="gm-item">
                <span className={`gm-chip${g.current === false ? " closed" : ""}`}>{KIND[g.gem.kind] || "At your college"}</span>
                <h3><Link href={`/scholarships/${g.slug}`}>{g.gem.name}</Link></h3>
                {hasAmount(g.amount) ? <p className="gm-amt">{amountLine(g.amount)}</p> : null}
                {g.gem.note ? <p>{g.gem.note}</p> : null}
                <p className="gm-small">{g.current === false ? "Closed right now. Ask the office when it opens again." : dueLabel(g)}{g.gem.statewide && d.state ? ` · A ${d.state} program: ask your financial aid office` : ""}{g.gem.by === "rules" ? " · REACH found this by its name, so check their page" : ""}</p>
                <div className="gm-acts"><Link className="gm-btn ghost" href={`/scholarships/${g.slug}`}>See it</Link></div>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <p className="gm-more"><Link href={`/my-college/${unitid}`}>Everything REACH has on {college}</Link> · <Link href="/scholarships/missing">Know one we missed? Tell us</Link></p>
    </section>
  );
}
