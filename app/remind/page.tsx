import type { Metadata } from "next";
import Remind from "./Remind";
import "../scholarships/scholarships.css";
import "./remind.css";

export const metadata: Metadata = {
  title: "Remind me: never forget an assignment, a form or a deadline",
  description: "Tell REACH what you can't forget, in your own words. It goes on your list, into Google or Apple Calendar, and into your inbox before it's due. Free. Made for ADHD, autistic and busy brains.",
  alternates: { canonical: "/remind" },
};

export default function Page() {
  return (<>
    <link rel="stylesheet" precedence="default" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Lexend:wght@400;500;700;800&display=swap" />
    <Remind />
  </>);
}
