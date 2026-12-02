import type { Metadata } from "next";
import { Suspense } from "react";
import Night from "./Night";
import "../scholarships/scholarships.css";
import "./night.css";

export const metadata: Metadata = {
  title: "REACH Night: Everything Within Reach | Esther Funds Foundation",
  description: "A free virtual workshop for college students on Monday, December 14 at 7 PM Eastern: every REACH resource, your own college's help, ways to get involved with EFF in 2027, and one live scholarship and gift cards given on the spot.",
  alternates: { canonical: "/night" },
  openGraph: {
    title: "REACH Night: Everything Within Reach",
    description: "Free virtual workshop · Monday, December 14 · 7 PM Eastern. Register on REACH.",
    url: "https://reach.estherfundsfoundation.org/night",
    images: ["/og.png"],
  },
};

export default function Page() {
  return <Suspense fallback={null}><Night /></Suspense>;
}
