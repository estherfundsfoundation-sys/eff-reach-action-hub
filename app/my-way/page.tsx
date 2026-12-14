import type { Metadata } from "next";
import MyWay from "./MyWay";
import "../scholarships/scholarships.css";
import "../remind/remind.css";
import "./myway.css";

export const metadata: Metadata = {
  title: "My Way: tools for ADHD, autistic and differently wired students",
  description: "Free tools that work the way your brain works: break a big assignment into small steps, a two-minute start timer, leave on time, cards to show when you can't talk, words for hard moments, and how to get accommodations. No diagnosis needed.",
  alternates: { canonical: "/my-way" },
};

export default function Page() {
  return (<>
    <link rel="stylesheet" precedence="default" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Lexend:wght@400;500;700;800&display=swap" />
    <MyWay />
  </>);
}
