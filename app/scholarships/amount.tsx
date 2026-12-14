import { amountParts, amountRest, hasAmount } from "./lib";

/* How REACH shows what a scholarship pays. The money at the start of the provider's line goes in the heavy type; the
   rest of that same line sits under it in the reading size, in the provider's own words and order (see amountParts
   in lib.ts). A line that doesn't start with the money is shown whole in the reading size, never in the giant type. */

/* On a card. `none` is what to say when nothing is stated. */
export function CardAmount({ amount, none }: { amount?: string | null; none: string }) {
  if (!hasAmount(amount)) return <div className="sc-amt quiet">{none}</div>;
  const p = amountParts(amount);
  if (!p.head) return <div className="sc-amt quiet lone">{amountRest(p.rest, 96)}</div>;
  return (
    <>
      <div className={p.size === "big" ? "sc-amt" : "sc-amt mid"}>{p.head}</div>
      {p.rest ? <div className="sc-amt quiet rest">{amountRest(p.rest)}</div> : null}
    </>
  );
}

/* At the top of the scholarship's own page: all of the line, the money first. */
export function BigAmount({ amount, none }: { amount?: string | null; none: string }) {
  if (!hasAmount(amount)) return <div className="sc-bigamt"><span className="sc-amt quiet">{none}</span></div>;
  const p = amountParts(amount);
  return (
    <>
      {p.head ? <div className={p.size === "big" ? "sc-bigamt" : "sc-bigamt mid"}>{p.head}</div> : null}
      {p.rest ? <p className={p.head ? "sc-amtrest" : "sc-amtrest lone"}>{p.rest}</p> : null}
    </>
  );
}
