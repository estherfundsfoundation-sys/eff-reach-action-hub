import type { Metadata } from "next";
import Toolkit from "./Toolkit";
import "../../scholarships/scholarships.css";
import "../night.css";
import "./toolkit.css";

export const metadata: Metadata = {
  title: "Your REACH Night toolkit · REACH",
  description: "Every free REACH tool we walk through at REACH Night, sorted by what students asked for. Find your own college's help in one search.",
};

export default function Page() { return <Toolkit />; }
