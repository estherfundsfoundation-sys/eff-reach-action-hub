import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Top, Foot } from "../../parts";
import { DirectoryView, loadDirectory } from "../../Directory";
import { presetParams, readParams } from "../../filters";
import { ALL, byKey } from "../../browse";
import "../../scholarships.css";

/* One browse list: the directory with one filter already chosen (see ../../browse.ts), 24 a page.
   14 Dec 2026: a list now carries the same finder as the directory, so a student can add a state, a level or a
   search to it without starting over, and it opens on the scholarships any student can apply to, like the
   directory does ("At my college" and "Everything" are one tap away, with the list's filter kept). */
export function generateStaticParams() { return ALL.map((b) => ({ key: b.key })); }
export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ key: string }> }): Promise<Metadata> {
  const b = byKey((await params).key);
  if (!b) return { title: "Scholarships | REACH" };
  return { title: `${b.title} | REACH by Esther Funds Foundation`, description: `${b.blurb} Real scholarships, checked every morning. Free, always. Never pay to apply.`,
    alternates: { canonical: `/scholarships/browse/${b.key}` },
    openGraph: { title: b.title, description: b.blurb, images: [{ url: "/og.png", width: 1536, height: 1024, alt: "REACH Scholarships" }] } };
}

export default async function Page({ params, searchParams }: { params: Promise<{ key: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const b = byKey((await params).key);
  if (!b) notFound();
  const p = { ...presetParams(b.find), page: readParams(await searchParams).page };
  const loaded = await loadDirectory(p);
  return (
    <main className="sc">
      <Top on="/scholarships" />
      <section className="sc-hero sc-hero-sm sc-hero-list">
        <div className="sc-wrap">
          <span className="sc-kick"><Link href="/scholarships#browse">← All lists</Link></span>
          <h1 className="sc-h1-sm">{b.title}</h1>
          <p>{b.blurb}</p>
        </div>
      </section>
      <DirectoryView p={p} {...loaded} listKey={b.key} pageBase={`/scholarships/browse/${b.key}`} />
      <Foot />
    </main>
  );
}
