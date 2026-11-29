import type { Metadata } from "next";
import Link from "next/link";
import Impact from "../Impact";
import { SiteTop, SiteFoot } from "../../myreach/ui";
import "../../scholarships/scholarships.css";
import "../finals.css";

export const metadata: Metadata = {
  title: "Finals Fuel impact report | REACH by Esther Funds Foundation",
  description: "Live: how many college students got a finals-week coffee from Esther Funds Foundation, and at which colleges.",
  alternates: { canonical: "/finals/impact" },
  openGraph: {
    title: "Finals Fuel: the live impact report",
    description: "Real coffee. Real students. Counted live.",
    url: "https://reach.estherfundsfoundation.org/finals/impact",
    images: ["/og.png"],
  },
};

export default function Page() {
  return (
    <div className="sc ff">
      <SiteTop />
      <main className="sc-wrap ff-main">
        <Impact full />
        <p><Link className="sc-btn" href="/finals">Get my Finals Fuel ☕</Link></p>
      </main>
      <SiteFoot />
    </div>
  );
}
