import type { Metadata } from "next";
import Experience from "./Experience";
import "./experience.css";

export const metadata: Metadata = {
  title: "REACH: before you drop out",
  description: "A five-minute walk through REACH with Nia and Jordan: reach out, engage, access, care, hold on. Free, private, and every step hands you a real tool.",
  robots: { index: false },
};

export default function Page() {
  return (<>
    <link rel="stylesheet" precedence="default" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Fraunces:ital,opsz,wght@1,9..144,500&display=swap" />
    <Experience />
  </>);
}
