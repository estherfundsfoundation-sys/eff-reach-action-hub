import type { Metadata } from "next";
import { Suspense } from "react";
import Notify from "./Notify";
import "../scholarships/scholarships.css";
import "./notify.css";

export const metadata: Metadata = {
  title: "Be first to know | REACH by Esther Funds Foundation",
  description: "See whether the EFF Emergency Grant is open, apply, or get an email the day it opens again. Free. No password.",
  alternates: { canonical: "/notify" },
  openGraph: {
    title: "Be first to know.",
    description: "See whether the EFF Emergency Grant is open, or get an email the day it opens again. Free. No password.",
    url: "https://reach.estherfundsfoundation.org/notify",
    images: ["/og.png"],
  },
};

export default function Page() {
  return <Suspense fallback={null}><Notify /></Suspense>;
}
