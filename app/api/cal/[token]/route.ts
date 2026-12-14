import { SUPABASE, KEY } from "../../../scholarships/lib";
import { buildIcs, type CalItem } from "../../../remind/ics";

/* Her reminders as a calendar that Google Calendar and Apple Calendar can subscribe to:
   reach…/api/cal/<her private link>.ics. The link is a random 32-character key only she is shown (she can make a
   new one any time, which shuts the old one). No sign-in, because a calendar app can't sign in. Never cached. */
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const key = (token || "").replace(/\.ics$/i, "").replace(/[^A-Za-z0-9]/g, "").slice(0, 40);
  let feed: { tz?: string; items?: CalItem[] } | null = null;
  if (key.length === 32) {
    try {
      const r = await fetch(`${SUPABASE}/rest/v1/rpc/eff_reach_remind_feed`, {
        method: "POST", headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ p_feed: key }), cache: "no-store",
      });
      if (r.ok) feed = await r.json();
    } catch { feed = null; }
  }
  if (!feed || !Array.isArray(feed.items)) {
    return new Response("This calendar link isn't active. Open reach.estherfundsfoundation.org/remind to get your current link.\n", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
  }
  const body = buildIcs(feed.items, { tz: feed.tz, name: "REACH reminders", feed: true });
  return new Response(body, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'inline; filename="reach-reminders.ics"', "Cache-Control": "no-store, max-age=0", "X-Robots-Tag": "noindex" } });
}
