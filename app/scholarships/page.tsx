import type { Metadata } from "next";
import Link from "next/link";
import { Top, Foot } from "./parts";
import { DirectoryView, loadDirectory } from "./Directory";
import { readParams } from "./filters";
import "./scholarships.css";

/* REACH Scholarships: the directory. Server-rendered from MyEFF (see Directory.tsx), cached five minutes.
   It opens on the scholarships any student can apply to (scope "open"). A scholarship only one college's students
   can get shows under "At my college" (?scope=college&college=<unitid>), and "Everything" (?scope=all) is the whole
   directory. Searching always looks through everything.
   14 Dec 2026: rebuilt to be easier to get around: a short hero, then the finder and the results together, with
   the first scholarship on the first screen of a phone. The doors and the browse lists follow the results. */
export const metadata: Metadata = {
  title: "Scholarships | REACH by Esther Funds Foundation",
  description: "Thousands of real scholarships, checked every morning. Search by level and deadline, get matched in two minutes, save your list, and never pay to apply.",
  alternates: { canonical: "/scholarships" },
  openGraph: { title: "REACH Scholarships", description: "Real scholarships, checked every morning. Find yours in two minutes.", images: [{ url: "/og.png", width: 1536, height: 1024, alt: "REACH Scholarships" }] },
};

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = readParams(await searchParams);
  const loaded = await loadDirectory(p);
  const { stats } = loaded;

  return (
    <main className="sc">
      <Top on="/scholarships" />
      <section className="sc-hero sc-hero-dir">
        <div className="sc-wrap">
          <span className="sc-kick"><span className="dot" aria-hidden="true" />{stats ? `${stats.open.toLocaleString()} open to any student · ${stats.campus.toLocaleString()} more at ${stats.colleges.toLocaleString()} colleges` : "Checked every morning"}</span>
          <h1>Get paid <em>to learn.</em></h1>
          <p className="sc-hero-lg">Real scholarships from the people who give them, updated every day. Search, get matched in two minutes, save your list and put the deadlines in your calendar. Free, always. Never pay to apply.</p>
          <p className="sc-hero-sm-p">Real scholarships from the people who give them, updated every day. Free, always. Never pay to apply.</p>
          <div className="sc-acts">
            <Link className="sc-btn coral" href="/scholarships/match">Match me in 2 minutes</Link>
            <Link className="sc-btn ghost" href="/apply-with-me">Apply With Me</Link>
          </div>
        </div>
      </section>
      <DirectoryView p={p} {...loaded} />
      <Foot />
    </main>
  );
}
