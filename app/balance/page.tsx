import type { Metadata } from "next";
import Balance from "./Balance";
import "../scholarships/scholarships.css";
import "../holdup/holdup.css";
import "../owed/owed.css";
import "./balance.css";

/* Balance Review: every state, every college. Rules only, in the browser. */
export const metadata: Metadata = {
  title: "Balance Review: what you can ask to have taken off your college bill | REACH by Esther Funds Foundation",
  description: "Owe your college money? Pick your school, tick what's on your bill, and see what you can ask to have removed, the state and federal money you may be owed, your state's transcript law and the emails to send. Free, no sign-in, nothing leaves your phone.",
  alternates: { canonical: "/balance" },
  openGraph: { title: "Your balance, reviewed.", description: "Every state. Every college. What to ask to have taken off your bill, and the emails to send.", url: "https://reach.estherfundsfoundation.org/balance", images: ["/og.png"] },
};

export default function Page() { return <Balance />; }
