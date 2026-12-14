import type { Metadata } from "next";
import Peer from "./Peer";
import "../scholarships/scholarships.css";
import "../first-time/tour.css";
import "./peer.css";

export const metadata: Metadata = {
  title: "REACH Peer Training: help a friend stay in school",
  description: "A free, interactive training in peer-to-peer college dropout prevention. Learn five moves for when a friend says they're done with school: notice, ask, listen, connect, follow up. About half an hour, with a certificate good for one year.",
  alternates: { canonical: "/peer" },
};

export default function Page() {
  return (<>
    <link rel="stylesheet" precedence="default" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Fraunces:ital,wght@1,400&display=swap" />
    <Peer />
  </>);
}
