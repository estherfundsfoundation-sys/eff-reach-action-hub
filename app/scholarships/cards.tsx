import Link from "next/link";
import { dueLabel, urgent, checkedOn, isChecked, isRead, isLead, amountVaries, type Card } from "./lib";
import { CardAmount } from "./amount";
import { SaveButton } from "./parts";
import { GROUPS } from "./browse";

/* One scholarship card, and the Browse block of doors, shared by the directory and every browse list.
   14 Dec 2026: the card is about half as tall, so twice as many fit on a phone screen. The name leads; the money
   and the deadline sit side by side under it; Save is a heart at the top right; the label ("Checked by EFF",
   "Read from their page", "Found on their site") and when it was last checked are the last line. Every fact and
   every label is the same as before. */
export function CardView({ c }: { c: Card }) {
  const lead = isLead(c);
  const checked = isChecked(c);
  const read = isRead(c);
  return (
    <article className="sc-card sc-cx">
      <SaveButton slug={c.slug} icon />
      <h3><Link href={`/scholarships/${c.slug}`}>{c.title}</Link></h3>
      {c.sponsor ? <p className="sc-by">Offered by {c.sponsor}</p> : null}
      <div className="sc-cx-facts">
        <CardAmount amount={c.amount} none={lead ? "Details on their page" : c.deep && !amountVaries(c.amount) ? "Amount not stated" : "Amount varies"} />
        <span className={`sc-due${urgent(c) ? " hot" : ""}`}>{dueLabel(c)}</span>
      </div>
      {c.featured || checked || read || lead ? (
        <p className="sc-cx-foot">
          {c.featured ? <span className="sc-feat">EFF pick</span> : null}
          {checked ? <span className="sc-checked" title={`Checked on the provider's own page ${checkedOn(c.deep?.last_verified_at) || ""}`}>✓ Checked by EFF</span>
            : read ? <span className="sc-checked read" title="REACH read these details off the provider's own page. Confirm them there before you apply.">Read from their page</span>
            : lead ? <span className="sc-checked found" title="REACH found this on the provider's own site and hasn't read the details yet">Found on their site</span> : null}
          {checked && c.deep?.last_verified_at ? <span className="sc-last">Last checked {checkedOn(c.deep.last_verified_at)}</span> : null}
          {read ? <span className="sc-last">Confirm the details on their page</span> : null}
        </p>
      ) : null}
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
