import type { Metadata } from "next";
import Share from "./Share";
import "../../scholarships/scholarships.css";
import "../night.css";

export const metadata: Metadata = {
  title: "Get your REACH Night link | Esther Funds Foundation",
  description: "REACH ambassadors: get your personal registration link for REACH Night and see how many students you've brought.",
  robots: { index: false },
};

export default function Page() { return <Share />; }
