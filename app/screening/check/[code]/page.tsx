import type { Metadata } from "next";
import Check from "./Check";
import "../../../scholarships/scholarships.css";
import "../../screening.css";

export const metadata: Metadata = { title: "Your check-in | REACH by Esther Funds Foundation", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <Check code={code} />;
}
