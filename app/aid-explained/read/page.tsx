import type { Metadata } from "next";
import Story from "../Story";
import "../../scholarships/scholarships.css";
import "../../my-college/college.css";
import "../aid-explained.css";

/* The reading version: the whole story on one page, as it was before 14 Dec 2026. The page you play is /aid-explained. */
export const metadata: Metadata = {
  title: "Financial aid, explained like a story (reading version) | REACH by Esther Funds Foundation",
  description: "The whole story on one page: the gap, Pell, loans, the report card rule, second looks, holds and the magic number, and the 60% line.",
  alternates: { canonical: "/aid-explained" },
};

export default function Page() {
  return <Story />;
}
