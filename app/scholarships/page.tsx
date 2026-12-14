import type { Metadata } from "next";
import Link from "next/link";
import { rpc, LEVELS, type Search, type Stats2 } from "./lib";
import { Top, Foot } from "./parts";
import { CardView, BrowseBlock } from "./cards";
import { ScopeBar } from "./Scope";
import "./scholarships.css";

/* REACH Scholarships: the directory. Server-rendered from MyEFF's eff_scholarships_find2 (one directory: REACH's
   listings plus EFF's checked deep records, which win where they exist; search, level, deadline window, state,
   GPA, field, who it's for, amount, checked-only; 24 a page), cached five minutes.
   14 Dec 2026: it opens on the scholarships any student can apply to (scope "open"). A scholarship only one
   college's students can get shows under "At my college" (?scope=college&college=<unitid>), and "Everything"
   (?scope=all) is the whole directory. Searching always looks through everything. */
export const metadata: Metadata = {
  title: "Scholarships | REACH by Esther Funds Foundation",
  description: "Thousands of real scholarships, checked every morning. Search by level and deadline, get matched in two minutes, save your list, and never pay to apply.",
  alternates: { canonical: "/scholarships" },
  openGraph: { title: "REACH Scholarships", description: "Real scholarships, checked every morning. Find yours in two minutes.", images: [{ url: "/og.png", width: 1536, height: 1024, alt: "REACH Scholarships" }] },
};

type Params = { q?: string; level?: string; deadline?: string; sort?: string; page?: string; state?: string; gpa?: string; major?: string; focus?: string; amount?: string; checked?: string; scope?: string; college?: string };

const FOCUS = [
  ["first_gen", "First in my family"], ["black", "Black / African American"], ["hispanic", "Hispanic / Latino"], ["native", "Native / Indigenous"],
  ["asian", "Asian American / Pacific Islander"], ["women", "Women"], ["low_income", "Low income / Pell"], ["military", "Military / veterans"],
  ["disability", "Living with a disability"], ["lgbtq", "LGBTQ+"], ["foster", "Foster care"], ["immigrant", "Immigrant / DACA"],
];
const STATES = "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY PR".split(" ");

export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const page = Math.max(1, Number.parseInt(p.page ?? "1", 10) || 1);
  let data: Search | null = null; let stats: Stats2 | null = null;
  const want = p.scope === "college" && /^\d{1,9}$/.test(p.college ?? "") ? "college" : p.scope === "all" ? "all" : "open";
  try {
    [data, stats] = await Promise.all([
      rpc<Search>("eff_scholarships_find2", { p: { q: p.q || null, level: p.level && p.level !== "all" ? p.level : null, deadline: p.deadline || "upcoming", sort: p.sort || "deadline", page, state: p.state || null,
        gpa: p.gpa || null, major: p.major || null, focus: p.focus || null, amount_min: p.amount || null, verified: p.checked === "1", scope: want, unitid: want === "college" ? p.college : null } }),
      rpc<Stats2>("eff_scholarships_stats2"),
    ]);
  } catch { /* shown below */ }
  const scope = data?.scope ?? want;
  const college = scope === "college" ? data?.college ?? null : null;
  const filtered = Boolean(p.q || (p.level && p.level !== "all") || (p.deadline && p.deadline !== "upcoming") || p.state || (p.sort && p.sort !== "deadline") || p.gpa || p.major || p.focus || p.amount || p.checked);
  const href = (n: number) => {
    const q = new URLSearchParams();
    for (const k of ["q", "level", "deadline", "sort", "state", "gpa", "major", "focus", "amount", "checked", "scope", "college"] as const) if (p[k]) q.set(k, p[k]!);
    q.set("page", String(n));
    return `/scholarships?${q}`;
  };

  return (
    <main className="sc">
      <Top on="/scholarships" />
      <section className="sc-hero">
        <div className="sc-wrap">
          <span className="sc-kick"><span className="dot" aria-hidden="true" />{stats ? `${stats.open.toLocaleString()} open to any student · ${stats.campus.toLocaleString()} more at ${stats.colleges.toLocaleString()} colleges` : "Checked every morning"}</span>
          <h1>Get paid <em>to learn.</em></h1>
          <p>Real scholarships from the people who give them, updated every day. Search, get matched in two minutes, save your list and put the deadlines in your calendar. Free, always. Never pay to apply.</p>
          <div className="sc-acts">
            <Link className="sc-btn coral" href="/scholarships/match">Match me in 2 minutes</Link>
            <Link className="sc-btn" href="/apply-with-me">Apply With Me</Link>
            <a className="sc-btn ghost" href="#browse">Browse by list</a>
            <a className="sc-btn ghost" href="#search">Search everything</a>
          </div>
        </div>
      </section>

      <div className="sc-wrap sc-section">
        <div className="sc-doors">
          <a className="sc-door" href="https://my.estherfundsfoundation.org/kit/pell"><b>Protect your Pell</b><span>New for 2026–27: too much scholarship money can cost you your Pell Grant. Check before you say yes.</span></a>
          <Link className="sc-door" href="/scholarships?deadline=soon"><b>Closing soon</b><span>{stats ? `${stats.open_soon.toLocaleString()} open to any student close in the next 30 days.` : "Due in the next 30 days."}</span></Link>
          <Link className="sc-door" href="/scholarships?deadline=rolling"><b>Apply anytime</b><span>Rolling deadlines: no clock ticking.</span></Link>
          <Link className="sc-door" href="/scholarships/eff"><b>EFF&rsquo;s own</b><span>The scholarships Esther Funds Foundation gives.</span></Link>
          <a className="sc-door" href="/scholarshipwalk"><b>The Scholarship Walk</b><span>167 hand-picked, in the order they close.</span></a>
          <Link className="sc-door" href="/scholarships/toolkits"><b>Essay &amp; planner toolkits</b><span>Free downloads to write and track it all.</span></Link>
        </div>

        <h2 className="sc-bh">Browse by list</h2>
        <p className="sc-small">Pick a door. Every scholarship in the directory is still here; these just sort them for you.</p>
        <BrowseBlock />

        <h2 className="sc-bh" id="search">Or search everything</h2>
        <ScopeBar scope={scope} college={college} stats={stats} />
        <form className="sc-filters" action="/scholarships">
          {scope !== "open" ? <input type="hidden" name="scope" value={scope} /> : null}
          {scope === "college" && college ? <input type="hidden" name="college" value={String(college.unitid)} /> : null}
          <label className="sc-field grow">Search<input name="q" defaultValue={p.q} placeholder="nursing, HBCU, first-gen, a sponsor…" /></label>
          <label className="sc-field">I&rsquo;m in<select name="level" defaultValue={p.level ?? "all"}><option value="all">Any level</option>{LEVELS.map((l) => <option key={l.v} value={l.v}>{l.label}</option>)}</select></label>
          <label className="sc-field">Deadline<select name="deadline" defaultValue={p.deadline ?? "upcoming"}><option value="upcoming">Still open</option><option value="soon">Next 30 days</option><option value="rolling">Apply anytime</option></select></label>
          <label className="sc-field">State<select name="state" defaultValue={p.state ?? ""}><option value="">Any state</option>{STATES.map((s) => <option key={s} value={s}>{s}</option>)}</select></label>
          <label className="sc-field">Sort<select name="sort" defaultValue={p.sort ?? "deadline"}><option value="deadline">Closing first</option><option value="amount">Biggest first</option></select></label>
          <details className="sc-more" open={Boolean(p.gpa || p.major || p.focus || p.amount || p.checked)}>
            <summary>More filters</summary>
            <div className="sc-more-in">
              <label className="sc-field">My GPA<input name="gpa" defaultValue={p.gpa} inputMode="decimal" placeholder="e.g. 3.2" pattern="[0-5](\.[0-9]{1,2})?" /></label>
              <label className="sc-field">What I study<input name="major" defaultValue={p.major} placeholder="e.g. nursing" /></label>
              <label className="sc-field">Made for<select name="focus" defaultValue={p.focus ?? ""}><option value="">Anyone</option>{FOCUS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
              <label className="sc-field">At least<select name="amount" defaultValue={p.amount ?? ""}><option value="">Any amount</option><option value="500">$500</option><option value="1000">$1,000</option><option value="2500">$2,500</option><option value="5000">$5,000</option><option value="10000">$10,000</option></select></label>
              <label className="sc-check"><input type="checkbox" name="checked" value="1" defaultChecked={p.checked === "1"} /> Only ones EFF checked on the provider&rsquo;s own page</label>
            </div>
          </details>
          <button className="sc-btn">Search</button>
        </form>
        <p className="sc-small">A GPA or field filter hides only listings that say you don&rsquo;t qualify. &ldquo;✓ Checked by EFF&rdquo; means a person at EFF checked it on the provider&rsquo;s own page. &ldquo;Read from their page&rdquo; means REACH read the amount or deadline off that page automatically, so confirm it there. &ldquo;Found on their site&rdquo; means REACH found the link and hasn&rsquo;t read the details yet. The rest are listed as their source shows them. A search looks through every scholarship, college ones included.</p>

        {!data ? (
          <div className="sc-empty"><h2>The list didn&rsquo;t load.</h2><p>That&rsquo;s on us, not you. Refresh in a minute, or take the <a href="/scholarshipwalk">Scholarship Walk</a> in the meantime.</p></div>
        ) : data.items.length ? (
          <>
            <p className="sc-count">{(filtered ? data.total : data.total - (data.leads ?? 0)).toLocaleString()} {(filtered ? data.total : data.total - (data.leads ?? 0)) === 1 ? "scholarship" : "scholarships"}{filtered ? " match" : scope === "college" && college ? ` only for ${college.name} students` : scope === "open" ? " open to any student" : " open"}{!filtered && data.leads ? ` · plus ${data.leads.toLocaleString()} ${data.leads === 1 ? "link" : "links"} REACH found and hasn\u2019t read yet, listed last` : ""} · page {data.page} of {data.pages}{filtered ? <> · <Link href={scope === "college" && college ? `/scholarships?scope=college&college=${college.unitid}#search` : scope === "all" ? "/scholarships?scope=all#search" : "/scholarships#search"}>clear</Link></> : null}</p>
            <div className="sc-grid">{data.items.map((c) => <CardView key={c.slug} c={c} />)}</div>
            {data.pages > 1 ? (
              <nav className="sc-pages" aria-label="Pages">
                {data.page > 1 ? <Link className="sc-btn ghost sm" href={href(data.page - 1)}>← Back</Link> : <span />}
                <span className="sc-small">Page {data.page} of {data.pages}</span>
                {data.page < data.pages ? <Link className="sc-btn sm" href={href(data.page + 1)}>More →</Link> : <span />}
              </nav>
            ) : null}
          </>
        ) : scope === "college" && college && !filtered ? (
          <div className="sc-empty"><h2>REACH hasn&rsquo;t read {college.name}&rsquo;s own scholarships yet.</h2>
            <p>Ask your financial aid office which ones you&rsquo;re in line for, see <Link href={`/my-college/${college.unitid}`}>what REACH has on {college.name}</Link>, or <Link href="/scholarships/missing">tell us one we&rsquo;re missing</Link>. Scholarships <Link href="/scholarships#search">open to any student</Link> are still yours to apply to.</p></div>
        ) : stats && !stats.current ? (
          <div className="sc-empty"><h2>The list is filling up.</h2><p>REACH is reading today&rsquo;s scholarships right now. Check back in a few minutes, or take the <a href="/scholarshipwalk">Scholarship Walk</a> while you wait.</p></div>
        ) : (
          <div className="sc-empty"><h2>Nothing matches that yet.</h2><p>Try fewer words, a different level, or <Link href="/scholarships">see everything</Link>. New scholarships come in every morning.</p>
            <p>Need money now? <a href="/apply/emergency-grant">The EFF Emergency Grant</a> pays a bill straight to the company, and <a href="/my-college">your college&rsquo;s own help</a> is listed too.</p></div>
        )}
        <section className="sc-box sc-trust">
          <h2>How REACH keeps this honest</h2>
          <ul>
            <li>Every link goes to the provider&rsquo;s own page. REACH never sends you to a scholarship search site.</li>
            <li>A passed deadline is never shown as open. When we don&rsquo;t know an amount, we say so.</li>
            <li>We never sell or share your information, and never will. No ads, no paid listings, never pay to apply.</li>
          </ul>
          <p className="sc-small">Know one we&rsquo;re missing? <Link href="/scholarships/missing">Tell us</Link> and a person checks it.</p>
        </section>
      </div>
      <Foot />
    </main>
  );
}
