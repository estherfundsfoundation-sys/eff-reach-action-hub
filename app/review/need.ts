/* How much an application needs EFF, worked out from what the student wrote, so reviewers can sort a mass pile
   (Shayna, 30 Nov 2026: "good sorting is important when reviewing and reading a mass ... my school, region, need etc").
   The automatic score only measures completeness (most score 90 to 100), so it can't separate students. This adds:
   urgency (when it's due, shutoff/eviction words), what it is (a hold before a bag of groceries), whether $500 can
   actually fix it, and hardship signs. Reasons are shown so nobody is ranked by a number they can't see. A person decides. */
import type { App } from "./Review";

const REGIONS: Record<string, string[]> = {
  Southeast: ["AL", "AR", "FL", "GA", "KY", "LA", "MS", "NC", "SC", "TN", "VA", "WV"],
  Northeast: ["CT", "DE", "DC", "ME", "MD", "MA", "NH", "NJ", "NY", "PA", "RI", "VT"],
  Midwest: ["IL", "IN", "IA", "KS", "MI", "MN", "MO", "NE", "ND", "OH", "SD", "WI"],
  Southwest: ["AZ", "NM", "OK", "TX"],
  West: ["AK", "CA", "CO", "HI", "ID", "MT", "NV", "OR", "UT", "WA", "WY"],
};
const STATES: Record<string, string> = {
  alabama: "AL", alaska: "AK", arizona: "AZ", arkansas: "AR", california: "CA", colorado: "CO", connecticut: "CT", delaware: "DE",
  "district of columbia": "DC", "washington dc": "DC", "washington d.c.": "DC", florida: "FL", georgia: "GA", hawaii: "HI", idaho: "ID",
  illinois: "IL", indiana: "IN", iowa: "IA", kansas: "KS", kentucky: "KY", louisiana: "LA", maine: "ME", maryland: "MD",
  massachusetts: "MA", michigan: "MI", minnesota: "MN", mississippi: "MS", missouri: "MO", montana: "MT", nebraska: "NE",
  nevada: "NV", "new hampshire": "NH", "new jersey": "NJ", "new mexico": "NM", "new york": "NY", "north carolina": "NC",
  "north dakota": "ND", ohio: "OH", oklahoma: "OK", oregon: "OR", pennsylvania: "PA", "rhode island": "RI", "south carolina": "SC",
  "south dakota": "SD", tennessee: "TN", texas: "TX", utah: "UT", vermont: "VT", virginia: "VA", washington: "WA",
  "west virginia": "WV", wisconsin: "WI", wyoming: "WY",
};
export const REGION_NAMES = Object.keys(REGIONS);

export function stateCode(raw: unknown): string {
  const s = String(raw ?? "").trim().toLowerCase().replace(/\.$/, "");
  if (!s) return "";
  if (/^[a-z]{2}$/.test(s)) return s.toUpperCase();
  return STATES[s] || STATES[s.replace(/[^a-z ]/g, "").trim()] || "";
}
export function regionOf(code: string): string {
  for (const [r, list] of Object.entries(REGIONS)) if (list.includes(code)) return r;
  return code ? "Other" : "Unknown";
}

/* Short names for the category answer. Order = priority (Shayna's draft order; change here). */
export const CATS: { key: string; label: string; test: RegExp; pts: number }[] = [
  { key: "hold", label: "School hold", test: /school balance|registration hold/i, pts: 25 },
  { key: "rent", label: "Rent", test: /rent/i, pts: 22 },
  { key: "utility", label: "Utilities", test: /utility/i, pts: 20 },
  { key: "groceries", label: "Groceries", test: /groceries/i, pts: 16 },
  { key: "medical", label: "Medical", test: /prescription|medical/i, pts: 16 },
  { key: "childcare", label: "Childcare", test: /childcare/i, pts: 16 },
  { key: "gas", label: "Gas", test: /gas or transportation/i, pts: 12 },
  { key: "books", label: "Books", test: /books/i, pts: 10 },
  { key: "phone", label: "Phone", test: /phone bill/i, pts: 10 },
];
export const catOf = (a: App) => CATS.find((c) => c.test.test(String(a.answers?.category ?? ""))) || null;

const text = (a: App) => ["what_happened", "school_impact", "anything_else"].map((k) => String(a.answers?.[k] ?? "")).join(" ");

export type Need = { score: number; reasons: string[]; urgent: boolean; partial: boolean; days: number | null; state: string; region: string; cat: string };

export function needOf(a: App): Need {
  const reasons: string[] = [];
  let score = 0;
  const c = catOf(a);
  if (c) { score += c.pts; reasons.push(c.label); }
  const t = text(a).toLowerCase();

  /* When it's due. */
  let days: number | null = null;
  const due = String(a.answers?.due_date ?? "");
  if (/^\d{4}-\d{2}-\d{2}/.test(due)) {
    days = Math.round((Date.parse(due.slice(0, 10)) - Date.now()) / 86400000);
    if (days < 0) { score += 30; reasons.push("past due"); }
    else if (days <= 7) { score += 30; reasons.push(`due in ${days} day${days === 1 ? "" : "s"}`); }
    else if (days <= 14) { score += 20; reasons.push(`due in ${days} days`); }
    else if (days <= 30) { score += 10; reasons.push("due this month"); }
  }
  /* Notices that mean it's about to get worse. */
  if (/evict|notice to vacate|pay or quit|court date/.test(t)) { score += 20; reasons.push("eviction"); }
  if (/shut ?off|shut off|disconnect|cut off|turned off/.test(t)) { score += 15; reasons.push("shutoff"); }
  if (/can'?t register|cannot register|unable to register|hold on my account|registration hold|dropped from (my )?classes|purge/.test(t)) { score += 12; reasons.push("blocked from spring"); }
  /* Hardship signs. */
  if (/skip(ped|ping)? meals|haven'?t eaten|no food|go(ing)? hungry|food insecur/.test(t)) { score += 10; reasons.push("going without food"); }
  if (/my (son|daughter|kids|child|baby)|single (mom|mother|parent|dad)|pregnan/.test(t)) { score += 6; reasons.push("student parent"); }
  if (/homeless|car to sleep|sleeping in my car|couch|shelter/.test(t)) { score += 15; reasons.push("housing unstable"); }
  if (/lost my job|laid off|hours (were )?cut|fired/.test(t)) { score += 5; reasons.push("lost income"); }

  /* Already asked for help, or not yet. */
  const tried = Array.isArray(a.answers?.tried) ? (a.answers!.tried as string[]) : [];
  if (tried.some((x) => /emergency fund|financial aid|payment plan/i.test(x))) { score += 5; reasons.push("asked her school"); }
  if (String(a.answers?.eff_before ?? "").toLowerCase() === "yes") { score -= 5; reasons.push("helped by EFF before"); }

  /* Can the grant actually fix it? The biggest dollar figure she wrote is the bill; $500 against $4,000 is not a fix. */
  const asked = a.requested_cents ? a.requested_cents / 100 : Number(String(a.answers?.amount ?? "").replace(/[^0-9.]/g, "")) || 0;
  const nums = (t.match(/\$\s?\d[\d,]*(\.\d+)?/g) || []).map((m) => Number(m.replace(/[^0-9.]/g, ""))).filter((n) => n > 0 && n < 100000);
  const bill = nums.length ? Math.max(...nums) : 0;
  const partial = bill > 1000 && bill > asked * 2.5;
  if (partial) { score -= 15; reasons.push(`$500 won't clear $${bill.toLocaleString()}`); }
  else if (asked && asked <= 500) { score += 5; }

  if (String(a.answers?.classification ?? "") === "Senior" || String(a.answers?.classification ?? "").startsWith("Fifth")) { score += 4; reasons.push("close to graduating"); }

  const state = stateCode(a.answers?.state ?? a.state);
  return { score, reasons, urgent: (days != null && days <= 7) || reasons.some((r) => /eviction|shutoff|blocked from spring|housing unstable/.test(r)), partial, days, state, region: regionOf(state), cat: c?.key || "" };
}
