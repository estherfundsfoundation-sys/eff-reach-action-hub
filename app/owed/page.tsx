import type { Metadata } from "next";
import Owed from "./Owed";
import "../scholarships/scholarships.css";
import "../holdup/holdup.css";
import "./owed.css";

/* What You May Be Owed: a five-minute check for any student with a balance or a hold. Rules only, in the browser. */
export const metadata: Metadata = {
  title: "What You May Be Owed: check before you pay a balance | REACH by Esther Funds Foundation",
  description: "Owe your college money or have a hold? Answer a few questions and see the financial aid you may be missing, in dollars, with the exact words to say to financial aid and the bursar. Free, no sign-in, nothing leaves your phone.",
  alternates: { canonical: "/owed" },
  openGraph: {
    title: "Before you pay it, check what you may be owed.",
    description: "A five-minute check for students with a balance or a hold. The aid you may be missing and the exact words to ask for it.",
    url: "https://reach.estherfundsfoundation.org/owed",
    images: ["/og.png"],
  },
};

export default function Page() {
  return <Owed />;
}
