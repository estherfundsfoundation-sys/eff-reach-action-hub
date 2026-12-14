import { NextResponse } from "next/server";
import { rpc, isRead, type Card } from "../../../scholarships/lib";
import { rank, deepProfile, type Candidate, type Match, type Profile } from "../../../scholarships/match";

/* REACH Scholarships "Match me": the wider list. It ranks the open listings that EFF has not checked itself
   (as their sources show them) against the quiz answers and sends back the best 60 with their reasons. A
   scholarship only one college's students can get is included only for a student at that college (unitid).
   The checked records are matched separately, in MyEFF, by eff_sch_match2: the Match me page calls it itself;
   Apply With Me asks for them here with { checked: true } and gets them first in the list.
   The answers are used for this one request and never stored or logged; the student keeps them on their own phone. */
type DeepHit = Card & { why?: string[]; check?: string[] };
type DeepRes = { top: DeepHit[]; fits: DeepHit[]; state_aid: DeepHit[]; college: { items: DeepHit[] } | null };

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Profile & { checked?: boolean };
  const clip = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : null);
  const unitid = typeof body.unitid === "number" && Number.isInteger(body.unitid) && body.unitid > 0 ? body.unitid : null;
  const profile: Profile = {
    level: clip(body.level, 40), state: clip(body.state, 2), school: clip(body.school, 120), unitid, field: clip(body.field, 80), gpa: clip(body.gpa, 12),
    identity: Array.isArray(body.identity) ? body.identity.filter((x) => typeof x === "string").slice(0, 16) : [],
  };
  try {
    const items = await rpc<Candidate[]>("eff_scholarships_candidates2", { p_level: profile.level || null, p_unitid: unitid }, 900);
    // Her own college's portal listings are ranked on their own, so they never crowd out the national ones.
    const matches = [...rank(profile, items.filter((i) => i.mine), 12), ...rank(profile, items.filter((i) => !i.mine), 60)];
    let checked: Match[] = [];
    if (body.checked === true) {
      try {
        const d = await rpc<DeepRes>("eff_sch_match2", { p: deepProfile(profile) }, 0);
        const seen = new Set<string>();
        checked = [...(d.college?.items ?? []), ...(d.state_aid ?? []), ...(d.fits ?? [])]
          .filter((c) => (seen.has(c.slug) ? false : (seen.add(c.slug), true)))
          .slice(0, 30)
          .map((c) => {
            const { why, check, ...item } = c;
            // What a person checked and what REACH's reader read off the page are never called the same thing.
            const lead = isRead(c) ? "REACH read this off their page (confirm it there)." : "Checked by EFF.";
            return { item: item as Card, score: 100, confidence: "strong" as const,
              reasons: why?.length ? [`${lead} You meet: ${why.map((w) => w.replace(/ ✓$/, "")).join(", ")}.`] : [isRead(c) ? lead : "Checked by EFF on the provider's own page."],
              cautions: check?.length ? [`Check on their page: ${check.join("; ")}.`] : [] };
          });
      } catch { /* the wider list still stands */ }
    }
    return NextResponse.json({ matches, checked, considered: items.length }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "The list didn't load. Try again in a minute." }, { status: 502 });
  }
}
