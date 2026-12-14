import type { Metadata } from "next";
import Tour from "./Tour";
import "../scholarships/scholarships.css";
import "./tour.css";

export const metadata: Metadata = {
  title: "First time here? A two-minute tour of REACH",
  description: "New to REACH? Nia walks you through it in two minutes: the two buttons on every page, your own college, what to do if you owe money, scholarships, and where a real person is.",
  alternates: { canonical: "/first-time" },
};

export default function Page() {
  return (<>
    <link rel="stylesheet" precedence="default" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&display=swap" />
    <Tour />
  </>);
}
