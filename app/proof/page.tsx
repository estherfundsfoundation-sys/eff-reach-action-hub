import type { Metadata } from "next";
import Proof from "./Proof";
import "../scholarships/scholarships.css";
import "../apply/[program]/apply.css";
import "./proof.css";

export const metadata: Metadata = {
  title: "Send your proof | REACH",
  description: "Upload the proof EFF asked for on your early access request. A person at EFF reads it.",
  robots: { index: false },
};

export default function Page() {
  return <Proof />;
}
