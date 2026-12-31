/* My REACH: the student's sign-in. An email and a 6-digit code (MyEFF's /api/reach/pass
   emails it; eff_reach_code_verify trades it for a 30-day token). The token lives in this
   browser only (localStorage reach-pass) and every call carries it; MyEFF stores only its
   sha256. A REACH account is not a MyEFF membership. */
import { SUPABASE, KEY } from "../scholarships/lib";

export const MYEFF = "https://my.estherfundsfoundation.org";
const STORE = "reach-pass";

export type Pass = { token: string; email: string };
export function readPass(): Pass | null {
  try { const v = JSON.parse(localStorage.getItem(STORE) || "null"); return v && typeof v.token === "string" ? v : null; } catch { return null; }
}
export function writePass(p: Pass | null) {
  try { if (p) localStorage.setItem(STORE, JSON.stringify(p)); else localStorage.removeItem(STORE); window.dispatchEvent(new Event("reach-pass")); } catch { /* private mode */ }
}

export class SignedOut extends Error {}

export async function call<T>(fn: string, body: Record<string, unknown>): Promise<T> {
  const r = await fetch(`${SUPABASE}/rest/v1/rpc/${fn}`, {
    method: "POST", headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = (d as { message?: string })?.message || "Something went wrong. Try again.";
    if (/signed out/i.test(msg)) { writePass(null); throw new SignedOut(msg); }
    throw new Error(msg);
  }
  return d as T;
}

export async function startCode(email: string, website = "") {
  const r = await fetch(`${MYEFF}/api/reach/pass`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, website }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "The code didn't send. Try again.");
  return d as { session: string; returning: boolean };
}

/* Some phones hand over a photo with no type, and a big one can stall on a weak signal: name the type from the file's
   ending, and shrink a large picture before it goes (a screenshot stays readable at 2400 px). */
const TYPE_OF: Record<string, string> = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", heic: "image/heic", heif: "image/heif", webp: "image/webp", doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };
async function ready(file: File): Promise<File> {
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  const type = file.type || TYPE_OF[ext] || "";
  const named = type && type !== file.type ? new File([file], file.name, { type }) : file;
  if (!/^image\/(jpeg|png|webp)$/.test(type) || file.size < 2.5 * 1024 * 1024) return named;
  try {
    const img = await createImageBitmap(named);
    const k = Math.min(1, 2400 / Math.max(img.width, img.height));
    const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const g = c.getContext("2d"); if (!g) return named;
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.86));
    return b && b.size < named.size ? new File([b], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" }) : named;
  } catch { return named; }
}

export async function upload(token: string, application: string, key: string, picked: File) {
  const file = await ready(picked);
  const type = file.type;
  const r = await fetch(`${MYEFF}/api/reach/upload`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, application, key, name: file.name, type, size: file.size }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "The upload couldn't start.");
  const put = await fetch(d.url, { method: "PUT", headers: { "Content-Type": type, "x-upsert": "true" }, body: file });
  if (!put.ok) throw new Error("The upload didn't finish. Check your connection and try again.");
  return call<App>("eff_reach_doc_attach", { p_token: token, p_id: application, p_key: key, p_path: d.path, p_name: file.name });
}

/* Something EFF can't pay for (eff_grant_blocks, 21 Dec 2026, Shayna: "its like a auto no when they do it"). The
   category question lists them under their own heading; picking one is an automatic no on the spot. kind "paused"
   is a category National paused for now. */
export type Blocked = { key: string; label: string; kind?: string; note: string; link?: { label: string; href: string } | null };
export type Question = { key: string; label: string; kind: string; required?: boolean; options?: string[]; help?: string; max?: number; must?: string; must_note?: string; show_if?: { key: string; in: string[] }; blocked?: Blocked[]; blocked_heading?: string | null;
  /* A failed must answer can carry one place to go instead (21 Dec 2026: the balance and rent questions). */
  must_link?: { label: string; href: string } | null;
  /* A personal email (the gift card goes there): never a school address, and common misspellings are caught. */
  personal?: boolean;
  /* What counts as proof for each kind of help, keyed by the start of the category's label (the proof question). */
  proof_by?: Record<string, string> }
/* The automatic-no item a student picked, if any. */
export const blockedPick = (q: Question, v: unknown): Blocked | null => (q.blocked || []).find((b) => b.label === String(v ?? "")) || null;
export const shortLabel = (s: string) => s.replace(/\s*\(up to [^)]*\)\s*$/, "");
/* The round is full: every one of its first N spots is taken. */
export const roundFull = (p: Pick<Program, "first_cap" | "first_left"> | null | undefined) => Boolean(p?.first_cap) && p?.first_left === 0;
/* The email a gift card goes to: a real address, a personal one (school mail systems often block gift cards, and it
   stops working after graduation), without the usual typos. MyEFF's eff_app_submit_checks makes the same check. */
export function personalEmailProblem(v: unknown): string {
  const s = String(v ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(s)) return "Check your personal email. It should look like name@gmail.com.";
  const d = s.split("@")[1];
  if (/\.edu$/.test(d)) return "Use a personal email here, like Gmail or Yahoo, not your school email. Schools often block gift cards.";
  if (/^(gmial|gmal|gmai|gamil|gnail|gmaill|gmali|gmil)\.com$|^gmail\.(co|con|cm|comm|cpm|vom|om|net|org)$|^(yaho|yahooo|yhoo|yahho)\.com$|^yahoo\.(co|con|cm)$|^(hotmial|hotmal|hotmai)\.com$|^hotmail\.(co|con)$|^(outlok|outloook)\.com$|^outlook\.(co|con)$|^(iclod|icoud|icloude)\.com$|^icloud\.(co|con|cm)$/.test(d)) return `Check the spelling of your personal email: "${d}" looks like a typo.`;
  return "";
}
/* The proof a student needs for the help she picked, from the proof question's proof_by map. */
export const proofFor = (q: Question | undefined, category: unknown) => {
  const c = String(category ?? "");
  if (!q?.proof_by || !c) return "";
  const hit = Object.keys(q.proof_by).find((k) => c.toLowerCase().startsWith(k.toLowerCase()));
  return hit ? q.proof_by[hit] : "";
};
/* A question with show_if appears only when another answer is one of the listed values. */
export const shown = (q: Question, answers: Record<string, unknown>) => !q.show_if || (q.show_if.in || []).includes(String(answers[q.show_if.key] ?? ""));;
export type DocReq = { key: string; label: string; required?: boolean; help?: string; required_when?: { key: string; in: string[] } };
export type Program = {
  key: string; name: string; kind: string; summary: string; amount: string | null; who: string | null; audience: string;
  open: boolean; status: string; cycle: string | null; opens_at: string | null; closes_at: string | null; rolling: boolean;
  description?: string; questions?: Question[]; documents?: DocReq[];
  turnaround_hours?: number | null; max_award?: number | null; rubric?: Array<{ label: string; max: number; guide?: string }>; fund_left?: boolean | null;
  review_weekday?: number | null; require_edu?: boolean;
  /* A round takes only the first N applications sent (eff_programs.first_cap, 21 Dec 2026, Shayna: "we are only
     considering the first 100 applications"). first_left is how many spots are still open; 0 means the round is full. */
  first_cap?: number | null; first_left?: number | null; first_starts?: string | null;
};
export type App = {
  id: string; number: string; program: string; cycle: string; status: string; answers: Record<string, unknown>;
  documents: Array<{ key: string; name: string; size: number; at: string }>; submitted_at: string | null; decided_at: string | null;
  decision_note: string | null; more_info: string | null; award_amount: number | null; updated_at: string;
  events: Array<{ at: string; kind: string; actor: string }>; program_name?: string; program_kind?: string; program_open?: boolean; closes_at?: string | null;
  due_by?: string | null; payments?: Array<{ to: string; kind: string; amount: number; on: string }>; checkins?: Array<{ day: number; due_on: string; code: string | null; answered: boolean }>;
  accept_code?: string | null; accept_by?: string | null; accepted_at?: string | null; accept_choice?: string | null;
  /* proof of use after EFF pays (MyEFF eff_grant_proof_due): due 14 days after the first payment */
  proof?: { due_on: string | null; sent_at: string | null } | null;
};
export type Me = {
  email: string; is_member: boolean; applications: App[];
  profile: { first_name: string | null; last_name: string | null; preferred_name: string | null; phone: string | null; school: string | null; level: string | null; grad_year: number | null; state: string | null };
};

export const STATUS_WORDS: Record<string, { label: string; tone: string; line: string }> = {
  draft: { label: "Draft", tone: "", line: "Not sent yet. Finish it before it closes." },
  submitted: { label: "Sent", tone: "ok", line: "EFF has it. You'll get an email when there's news." },
  reviewing: { label: "Being reviewed", tone: "ok", line: "Someone at EFF is reading it now." },
  more_info: { label: "EFF needs more", tone: "hot", line: "EFF asked for something. Add it and send it again." },
  awarded: { label: "Selected", tone: "win", line: "Congratulations. EFF will contact you about next steps." },
  not_selected: { label: "Not selected", tone: "", line: "Not this time. Keep going: thousands of other scholarships are open." },
  withdrawn: { label: "Withdrawn", tone: "", line: "You withdrew this application." },
};

/* the promised decision time, in the student's words */
export function decideBy(due: string | null | undefined): string | null {
  if (!due) return null;
  const t = new Date(due);
  const left = t.getTime() - Date.now();
  const far = left > 6 * 86400000;
  const at = t.toLocaleString("en-US", { weekday: "long", ...(far ? { month: "long", day: "numeric" } : {}), hour: "numeric", minute: "2-digit", timeZone: "America/New_York" });
  if (left <= 0) return `EFF promised a decision by ${at} ET. It's taking longer than we said, and we're sorry. It's still being worked on.`;
  if (far) return `You'll hear from EFF by ${at} ET. If you're picked, you'll hear sooner.`;
  const h = Math.floor(left / 3600000), m = Math.floor((left % 3600000) / 60000);
  return `EFF decides by ${at} ET (${h ? `${h}h ` : ""}${m}m from now).`;
}
