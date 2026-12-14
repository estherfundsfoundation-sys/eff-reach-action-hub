import Link from "next/link";
import { dueLabel, urgent, checkedOn, isChecked, isRead, isLead, hasAmount, amountIsShort, amountLine, amountVaries, type Card } from "./lib";
import { SaveButton } from "./parts";
import { GROUPS } from "./browse";

/* One scholarship card, and the Browse block of doors, shared by the directory and every browse list. */
export function CardView({ c }: { c: Card }) {
  return (
    <article className="sc-card">
      {c.featured ? <span className="sc-feat">EFF pick</span> : null}
      {isChecked(c) ? <span className="sc-checked" title={`Checked on the provider's own page ${checkedOn(c.deep?.last_verified_at) || ""}`}>✓ Checked by EFF</span>
        : isRead(c) ? <span className="sc-checked read" title="REACH read these details off the provider's own page. Confirm them there before you apply.">Read from their page</span>
        : isLead(c) ? <span className="sc-checked found" title="REACH found this on the provider's own site and hasn't read the details yet">Found on their site</span> : null}
      <span className={`sc-due${urgent(c) ? " hot" : ""}`}>{urgent(c) ? "⏳ " : ""}{dueLabel(c)}</span>
      <div className={hasAmount(c.amount) && amountIsShort(c.amount) ? "sc-amt" : "sc-amt quiet"}>{hasAmount(c.amount) ? amountLine(c.amount) : isLead(c) ? "Details on their page" : c.deep && !amountVaries(c.amount) ? "Amount not stated" : "Amount varies"}</div>
      <h3><Link href={`/scholarships/${c.slug}`}>{c.title}</Link></h3>
      {c.sponsor ? <p className="sc-by">Offered by {c.sponsor}</p> : null}
      {isChecked(c) && c.deep?.last_verified_at ? <p className="sc-by sc-last">Last checked {checkedOn(c.deep.last_verified_at)}</p> : null}
      {isRead(c) ? <p className="sc-by sc-last">Confirm the details on their page</p> : null}
      <SaveButton slug={c.slug} compact />
    </article>
  );
}

export function BrowseBlock({ on }: { on?: string }) {
  return (
    <section className="sc-browse" id="browse" aria-label="Browse scholarships">
      {GROUPS.map((g) => g.key === "state" ? (
        <details key={g.key} className="sc-bgroup" open={Boolean(on?.startsWith("state-"))}>
          <summary><h3>{g.title}</h3><span>Pick your state</span></summary>
          <div className="sc-chips">{g.lists.map((b) => <Link key={b.key} className={`sc-chip${on === b.key ? " on" : ""}`} href={`/scholarships/browse/${b.key}`}>{b.label}</Link>)}</div>
        </details>
      ) : (
        <div key={g.key} className="sc-bgroup">
          <h3>{g.title}</h3>
          <div className="sc-chips">{g.lists.map((b) => <Link key={b.key} className={`sc-chip${on === b.key ? " on" : ""}`} href={`/scholarships/browse/${b.key}`}>{b.label}</Link>)}</div>
        </div>
      ))}
    </section>
  );
}
