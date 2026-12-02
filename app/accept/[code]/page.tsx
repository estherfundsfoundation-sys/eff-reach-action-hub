import type { Metadata } from "next";
import Accept from "./Accept";
import "../../scholarships/scholarships.css";
import "../../apply/[program]/apply.css";

export const metadata: Metadata = { title: "Accept your EFF grant | REACH", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <Accept code={code} />;
}
