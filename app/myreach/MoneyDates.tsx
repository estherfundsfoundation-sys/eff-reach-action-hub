"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import "./money-dates.css";

/* When EFF can give out money (Shayna, 30 Dec 2026: "we will not be able to physically give out any money until after
   January 10th ... it will have to be between January 10th and January 20th ... this is not an approval. This is almost
   just like a making them aware"). It shows on the Balance Screening, the early access box, the Emergency Grant for a
   student who is applying early, and Send your proof, and takes itself down after the last day.
   The two dates live here for REACH and in lib/money-dates.ts for MyEFF's emails: change both together. */
const FROM = "2027-01-10";
const TO = "2027-01-20";
const day = (s: string) => new Date(`${s}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
const mon = (s: string) => new Date(`${s}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
const num = (s: string) => String(Number(s.slice(8)));

export default function MoneyDates({ where }: { where: "early" | "apply" | "proof" | "screening" }) {
  /* A page built in December has to be right in January too, so today's date (Eastern) is read once the page is open. */
  const [today, setToday] = useState("");
  useEffect(() => { setToday(new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" })); }, []);
  if (today > TO) return null;
  const before = today < FROM;
  /* The open round pays on its own dates after January 10, so the apply box only matters before then (31 Dec 2026). */
  if (where === "apply" && !before) return null;
  return (
    <aside className="md-box" aria-label="When EFF can give out money">
      <span className="md-cal" aria-hidden="true"><small>{mon(FROM)}</small>{num(FROM)}<i>to {num(TO)}</i></span>
      <div>
        <b className="md-h">{before ? `EFF can't give out any money before ${day(FROM)}.` : `EFF is giving out early access money between ${day(FROM)} and ${day(TO)}.`}</b>
        {where === "screening" ? (
          <p>A Balance Screening is mentoring, not a request for money. If you also asked for early access to the EFF Emergency Grant, any money approved there would go out between {day(FROM)} and {day(TO)}.</p>
        ) : before && where === "apply" ? (
          <p>If you&rsquo;re selected, your gift card comes after that.</p>
        ) : before ? (
          <p>If your request is approved, the money would go out between {day(FROM)} and {day(TO)}.</p>
        ) : null}
        <p><b>This is not an approval.</b> It&rsquo;s here so you can plan. If anything changes, we&rsquo;ll contact you personally.</p>
        {before && where !== "screening" ? (
          <p>Bill due before {day(FROM)}? Please don&rsquo;t wait on us. Ask your financial aid office today about emergency funds, a payment plan or more time. <Link href="/emergency-aid">See what your college offers</Link></p>
        ) : null}
      </div>
    </aside>
  );
}
