/* A calendar file (iCalendar, RFC 5545) written by hand, so REACH keeps its no-new-dependencies rule.
   Used two ways: one reminder downloaded from the page, and her whole list at /api/cal/<link>.ics, the address
   Google Calendar and Apple Calendar subscribe to. */

export type CalItem = {
  id: string; title: string; note?: string | null; kind: string; due_at: string; all_day: boolean;
  done?: boolean; done_at?: string | null; updated_at?: string | null; est_minutes?: number | null; remind_at?: string[];
};

const two = (n: number) => String(n).padStart(2, "0");
const utc = (d: Date) => `${d.getUTCFullYear()}${two(d.getUTCMonth() + 1)}${two(d.getUTCDate())}T${two(d.getUTCHours())}${two(d.getUTCMinutes())}${two(d.getUTCSeconds())}Z`;
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");

/* the calendar day a moment falls on, in her time zone (the server runs on UTC, so it has to be told) */
export function dayIn(iso: string, tz?: string) {
  const d = new Date(iso);
  if (tz) {
    try { return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d).replace(/-/g, ""); } catch { /* unknown zone: fall through */ }
  }
  return `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}`;
}
function nextDay(ymd: string) {
  const d = new Date(Date.UTC(Number(ymd.slice(0, 4)), Number(ymd.slice(4, 6)) - 1, Number(ymd.slice(6, 8)) + 1));
  return `${d.getUTCFullYear()}${two(d.getUTCMonth() + 1)}${two(d.getUTCDate())}`;
}
/* lines longer than 75 bytes are folded; a multi-byte letter is never split */
function fold(line: string) {
  const enc = new TextEncoder(); if (enc.encode(line).length <= 75) return line;
  const out: string[] = []; let cur = ""; let size = 0; let limit = 75;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > limit) { out.push(cur); cur = ch; size = n; limit = 74; } else { cur += ch; size += n; }
  }
  if (cur) out.push(cur);
  return out.join("\r\n ");
}

export function buildIcs(items: CalItem[], o: { tz?: string; name?: string; feed?: boolean } = {}) {
  const L: string[] = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Esther Funds Foundation//REACH Remind me//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  if (o.name) L.push(`X-WR-CALNAME:${esc(o.name)}`);
  if (o.tz) L.push(`X-WR-TIMEZONE:${o.tz}`);
  if (o.feed) L.push("REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H");
  const stamp = utc(new Date());
  for (const it of items) {
    const due = new Date(it.due_at); if (Number.isNaN(due.getTime())) continue;
    const done = Boolean(it.done || it.done_at);
    L.push("BEGIN:VEVENT", `UID:${it.id}@reach.estherfundsfoundation.org`, `DTSTAMP:${it.updated_at ? utc(new Date(it.updated_at)) : stamp}`);
    if (it.all_day) { const a = dayIn(it.due_at, o.tz); L.push(`DTSTART;VALUE=DATE:${a}`, `DTEND;VALUE=DATE:${nextDay(a)}`); }
    else {
      const mins = Math.max(5, Math.min(600, it.est_minutes || (it.kind === "appointment" || it.kind === "class" || it.kind === "exam" ? 60 : 30)));
      const starts = it.kind === "appointment" || it.kind === "class" || it.kind === "exam";
      L.push(`DTSTART:${utc(starts ? due : new Date(due.getTime() - mins * 60000))}`, `DTEND:${utc(starts ? new Date(due.getTime() + mins * 60000) : due)}`);
    }
    L.push(`SUMMARY:${esc(`${done ? "✓ " : ""}${it.title}`)}`);
    L.push(`DESCRIPTION:${esc(`${it.note ? `${it.note}\n\n` : ""}From REACH Remind me: https://reach.estherfundsfoundation.org/remind`)}`);
    L.push("URL:https://reach.estherfundsfoundation.org/remind", "TRANSP:TRANSPARENT");
    if (!done) for (const t of (it.remind_at || []).slice(0, 4)) {
      const at = new Date(t); if (Number.isNaN(at.getTime())) continue;
      L.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(it.title)}`, `TRIGGER;VALUE=DATE-TIME:${utc(at)}`, "END:VALARM");
    }
    L.push("END:VEVENT");
  }
  L.push("END:VCALENDAR");
  return `${L.map(fold).join("\r\n")}\r\n`;
}

export function downloadIcs(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
