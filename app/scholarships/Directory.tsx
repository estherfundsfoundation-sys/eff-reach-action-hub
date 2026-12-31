import { Fragment } from "react";
import Link from "next/link";
import { rpc, type Search, type Stats2 } from "./lib";
import { CardView, BrowseBlock } from "./cards";
import { Finder } from "./Finder";
import { dirHref, namedLine, type Params, type Scope } from "./filters";

/* The directory itself: the finder and the results, side by side on a computer and stacked on a phone, with the
   results in reach of the first screen. Shared by /scholarships and every browse list (a list is the directory
   with one filter already on).

   14 Dec 2026, measured on a phone before this: 4,122 px of scrolling (five screens) before the first scholarship;
   pressing Search or "More" sent her back to the top of the page with her results five screens down; changing
   the view wiped her search. Now the first card is on the first screen, Search and "More" land on the results,
   and every filter applies in place.

   Read from MyEFF's eff_scholarships_find3 (find2's filters and counts; when a field, state or level is chosen
   the scholarships made for that pick come first). If find3 ever fails, find2 answers. Cached five minutes. */
export type Loaded = { data: Search | null; stats: Stats2 | null; want: Scope };

export async function loadDirectory(p: Params): Promise<Loaded> {
  const page = Math.max(1, Number.parseInt(p.page ?? "1", 10) || 1);
  const want: Scope = p.scope === "college" && /^\d{1,9}$/.test(p.college ?? "") ? "college" : p.scope === "all" ? "all" : "open";
  const body = { p: { q: p.q || null, level: p.level && p.level !== "all" ? p.level : null, deadline: p.deadline || "upcoming", sort: p.sort || "deadline", page, state: p.state || null,
    gpa: p.gpa || null, major: p.major || null, focus: p.focus || null, amount_min: p.amount || null, verified: p.checked === "1", scope: want, unitid: want === "college" ? p.college : null } };
  const find = async () => {
    try { return await rpc<Search>("eff_scholarships_find3", body); }
    catch { return await rpc<Search>("eff_scholarships_find2", body); }
  };
  const [d, s] = await Promise.allSettled([find(), rpc<Stats2>("eff_scholarships_stats2")]);
  return { data: d.status === "fulfilled" ? d.value : null, stats: s.status === "fulfilled" ? s.value : null, want };
}

export function DirectoryView({ p, data, stats, want, listKey, pageBase }: Loaded & { p: Params; listKey?: string; pageBase?: string }) {
  const scope: Scope = data?.scope ?? want;
  const college = scope === "college" ? data?.college ?? null : null;
  const filtered = Boolean(p.q || (p.level && p.level !== "all") || (p.deadline && p.deadline !== "upcoming") || p.state || (p.sort && p.sort !== "deadline") || p.gpa || p.major || p.focus || p.amount || p.checked);
  const pageHref = (n: number) => (pageBase ? `${pageBase}${n > 1 ? `?page=${n}` : ""}#results` : dirHref(p, { page: String(n) }, "results"));
  const shown = data ? (filtered ? data.total : data.total - (data.leads ?? 0)) : 0;
  const named = data?.named ?? null;
  const line = namedLine(p, named);
  /* Where "the rest" begin on this page, when the ones made for her pick come first. */
  const cut = data && named != null && named > 0 && named < data.total ? named - (data.page - 1) * 24 : -1;
  const hasCut = Boolean(data && cut >= 0 && cut < data.items.length && (cut > 0 || data.page > 1));
  /* A field picked while looking at "any student": most scholarships for a field belong to one college, so say where they are. */
  const tip = p.major && scope === "open" && !p.q ? (
    <>Most {p.major} scholarships belong to one college. See yours with <b>At my college</b>, or <Link href={dirHref(p, { scope: "all", page: undefined }, pageBase ? "search" : "")} scroll={pageBase ? undefined : false}>look through every college&rsquo;s</Link>.</>
  ) : null;
  const fp: Params = { q: p.q, level: p.level, deadline: p.deadline, sort: p.sort, state: p.state, gpa: p.gpa, major: p.major, focus: p.focus, amount: p.amount, checked: p.checked, scope: p.scope, college: p.college };

  return (
    <>
      <div className="sc-wrap sc-dir" id="search">
        <div className="sc-dir-side">
          <Finder p={fp} scope={scope} college={college} stats={stats} home={!pageBase} />
        </div>
        <div className="sc-dir-main" id="results">
          {!data ? (
            <div className="sc-empty"><h2>The list didn&rsquo;t load.</h2><p>That&rsquo;s on us, not you. Refresh in a minute, or take the <a href="/scholarshipwalk">Scholarship Walk</a> in the meantime.</p></div>
          ) : data.items.length ? (
            <>
              <div className="sc-rhead">
                <p className="sc-count"><b>{shown.toLocaleString()}</b> {shown === 1 ? "scholarship" : "scholarships"}{filtered ? (shown === 1 ? " matches" : " match") : scope === "college" && college ? ` only for ${college.name} students` : scope === "open" ? " open to any student" : " open"}</p>
                <span className="sc-small">Page {data.page.toLocaleString()} of {data.pages.toLocaleString()}</span>
              </div>
              {line ? <p className="sc-named">{line}</p> : null}
              {tip && !hasCut ? <p className="sc-small sc-tip">{tip}</p> : null}
              <div className="sc-grid sc-grid-dir">
                {data.items.map((c, i) => (
                  <Fragment key={c.slug}>
                    {hasCut && i === cut ? <div className="sc-divider"><b>Also open to you</b>{tip ? <p className="sc-small">{tip}</p> : null}</div> : null}
                    <CardView c={c} />
                  </Fragment>
                ))}
              </div>
              {data.pages > 1 ? (
                <nav className="sc-pages" aria-label="Pages">
                  {data.page > 1 ? <Link className="sc-btn ghost sm" href={pageHref(data.page - 1)}>← Back</Link> : <span />}
                  <span className="sc-small">Page {data.page.toLocaleString()} of {data.pages.toLocaleString()}</span>
                  {data.page < data.pages ? <Link className="sc-btn sm" href={pageHref(data.page + 1)}>More →</Link> : <span />}
                </nav>
              ) : null}
              <p className="sc-small sc-uplink"><a href="#search">↑ Back to search and filters</a></p>
              {!filtered && data.leads ? <p className="sc-small sc-leadnote">Plus {data.leads.toLocaleString()} {data.leads === 1 ? "link" : "links"} REACH found and hasn&rsquo;t read yet, listed last.</p> : null}
              <details className="sc-legend">
                <summary>What the labels mean</summary>
                <p>A GPA or field filter hides only listings that say you don&rsquo;t qualify. &ldquo;✓ Checked by EFF&rdquo; means a person at EFF checked it on the provider&rsquo;s own page. &ldquo;Read from their page&rdquo; means REACH read the amount or deadline off that page automatically, so confirm it there. &ldquo;Found on their site&rdquo; means REACH found the link and hasn&rsquo;t read the details yet. The rest are listed as their source shows them. A search looks through every scholarship, college ones included.</p>
              </details>
            </>
          ) : listKey ? (
            <div className="sc-empty"><h2>Nothing open on this list today.</h2><p>New scholarships come in every morning. Try another list below, or <Link href="/scholarships/match">get matched in 2 minutes</Link>.</p></div>
          ) : scope === "college" && college && !filtered ? (
            <div className="sc-empty"><h2>REACH hasn&rsquo;t read {college.name}&rsquo;s own scholarships yet.</h2>
              <p>Ask your financial aid office which ones you&rsquo;re in line for, see <Link href={`/my-college/${college.unitid}`}>what REACH has on {college.name}</Link>, or <Link href="/scholarships/missing">tell us one we&rsquo;re missing</Link>. Scholarships <Link href="/scholarships#search">open to any student</Link> are still yours to apply to.</p></div>
          ) : stats && !stats.current ? (
            <div className="sc-empty"><h2>The list is filling up.</h2><p>REACH is reading today&rsquo;s scholarships right now. Check back in a few minutes, or take the <a href="/scholarshipwalk">Scholarship Walk</a> while you wait.</p></div>
          ) : (
            <div className="sc-empty"><h2>Nothing matches that yet.</h2><p>Take a filter off above, try fewer words, or <Link href="/scholarships">see everything</Link>. New scholarships come in every morning.</p>
              <p>Need money now? <a href="/apply/emergency-grant">The EFF Emergency Grant</a> helps with books, groceries, gas or a ride to class, and <a href="/my-college">your college&rsquo;s own help</a> is listed too.</p></div>
          )}
        </div>
      </div>

      <div className="sc-wrap sc-section">
        <h2 className="sc-bh">More ways in</h2>
        <div className="sc-doors">
          <Link className="sc-door" href="/scholarships/match"><b>Match me in 2 minutes</b><span>Answer a few questions and start with the five that fit you best.</span></Link>
          <a className="sc-door" href="https://my.estherfundsfoundation.org/kit/pell"><b>Protect your Pell</b><span>New for 2026–27: too much scholarship money can cost you your Pell Grant. Check before you say yes.</span></a>
          <Link className="sc-door" href="/scholarships?deadline=soon#results"><b>Closing soon</b><span>{stats ? `${stats.open_soon.toLocaleString()} open to any student close in the next 30 days.` : "Due in the next 30 days."}</span></Link>
          <Link className="sc-door" href="/scholarships?deadline=rolling#results"><b>Apply anytime</b><span>Rolling deadlines: no clock ticking.</span></Link>
          <Link className="sc-door" href="/scholarships/eff"><b>EFF&rsquo;s own</b><span>The scholarships Esther Funds Foundation gives.</span></Link>
          <a className="sc-door" href="/scholarshipwalk"><b>The Scholarship Walk</b><span>167 hand-picked, in the order they close.</span></a>
          <Link className="sc-door" href="/scholarships/toolkits"><b>Essay &amp; planner toolkits</b><span>Free downloads to write and track it all.</span></Link>
        </div>

        <h2 className="sc-bh">{listKey ? "Browse another list" : "Browse by list"}</h2>
        <p className="sc-small">Pick a door. Every scholarship in the directory is still here; a list is the directory with one filter already on, and you can add more once you&rsquo;re in.</p>
        <BrowseBlock on={listKey} />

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
    </>
  );
}
