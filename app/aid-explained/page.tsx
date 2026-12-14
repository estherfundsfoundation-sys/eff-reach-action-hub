import type { Metadata } from "next";
import Play from "./Play";
import "../scholarships/scholarships.css";
import "../my-college/college.css";
import "./aid-explained.css";

export const metadata: Metadata = {
  title: "Financial aid, a story you play | REACH by Esther Funds Foundation",
  description: "Follow Maya through college in eight short parts, and do something in each one: slide the gap, spend the Pell bank, open the three locks on a loan, find your magic number.",
  alternates: { canonical: "/aid-explained" },
};

export default function Page() {
  return <Play />;
}
