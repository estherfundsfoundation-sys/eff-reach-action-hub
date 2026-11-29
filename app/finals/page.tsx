import type { Metadata } from "next";
import Finals from "./Finals";
import "../scholarships/scholarships.css";
import "./finals.css";

export const metadata: Metadata = {
  title: "Finals Fuel: coffee on EFF | REACH by Esther Funds Foundation",
  description: "College students: confirm your school email, show your finals schedule, and Esther Funds Foundation sends you a Starbucks eGift card for finals week. Free.",
  alternates: { canonical: "/finals" },
  openGraph: {
    title: "Finals Fuel: your next coffee is on us.",
    description: "Free Starbucks eGift cards for college students during finals, from Esther Funds Foundation.",
    url: "https://reach.estherfundsfoundation.org/finals",
    images: ["/og.png"],
  },
};

export default function Page() { return <Finals />; }
