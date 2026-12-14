import type { Metadata } from "next";
import View from "./View";
import "../../../scholarships/scholarships.css";
import "../../../first-time/tour.css";
import "../../peer.css";

export const metadata: Metadata = {
  title: "REACH Peer certificate",
  description: "Check that a REACH Peer certificate from Esther Funds Foundation is real and current.",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return (<>
    <link rel="stylesheet" precedence="default" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Fraunces:ital,wght@1,400&display=swap" />
    <View code={code} />
  </>);
}
