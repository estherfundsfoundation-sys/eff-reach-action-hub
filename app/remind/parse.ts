/* "Hey REACH, remind me to turn in my bio lab report Friday at 5pm."
   Rules only, in the browser: no AI and nothing sent anywhere. It pulls out a day, a time and what kind of thing it
   is, and leaves the rest as the title. It is right most of the time, so the page always shows what it heard and
   lets her fix it before anything is saved. */

export type Kind = "homework" | "exam" | "class" | "bill" | "form" | "appointment" | "step" | "other";
export type Repeat = "day" | "week" | "2week";
export type Parsed = { title: string; date: Date | null; hasTime: boolean; kind: Kind; guessedTime: boolean; repeat: Repeat | null };

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const NUM: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, couple: 2, few: 3 };
const LEAD = /^\s*(hey|hi|ok|okay)?\s*,?\s*(reach)?\s*[,!.:]*\s*(please\s+)?(can you\s+|could you\s+)?(remind me\s+(to|about|that|of)?|send me a reminder\s*(to|about|for|of|that)?|set a reminder\s*(to|for|about)?|don'?t let me forget\s*(to|about)?|i need to|i have to|i've got to|i gotta|remember to)?\s*/i;

const KIND_RULES: [Kind, RegExp][] = [
  ["exam", /\b(exam|midterm|final|finals|test|quiz)\b/i],
  ["bill", /\b(pay|payment|bill|tuition|rent|fee|deposit|balance)\b/i],
  ["form", /\b(fafsa|form|application|apply|register|registration|enroll|appeal|verification|paperwork|waiver)\b/i],
  ["appointment", /\b(appointment|meeting|meet|advisor|adviser|office hours|doctor|dentist|therapy|counsel|interview|tutor|call)\b/i],
  ["class", /\b(class|lecture|seminar|lab section|recitation)\b/i],
  ["homework", /\b(homework|hw|assignment|essay|paper|lab|report|problem set|pset|reading|read|project|discussion|post|draft|study|chapter|worksheet|presentation|slides)\b/i],
];

export function guessKind(text: string): Kind {
  for (const [k, re] of KIND_RULES) if (re.test(text)) return k;
  return "other";
}

function nextDow(now: Date, dow: number, forceNext: boolean) {
  const d = new Date(now); d.setHours(0, 0, 0, 0);
  let add = (dow - d.getDay() + 7) % 7;
  if (forceNext) add += add === 0 ? 7 : 7;
  d.setDate(d.getDate() + add);
  return d;
}

export function parseReminder(input: string, now: Date = new Date()): Parsed {
  let s = ` ${input.replace(/\s+/g, " ").trim()} `;
  const lead = s.match(LEAD); if (lead && lead[0].trim()) s = ` ${s.slice(lead[0].length)} `;
  const kind = guessKind(s);
  let day: Date | null = null; let h: number | null = null; let m = 0; let rel: Date | null = null;
  const cut = (re: RegExp) => { const x = s.match(re); if (x) s = s.replace(re, " "); return x; };
  const duey = /\b(due|submit|turn in|hand in|deadline)\b/i.test(s);

  /* "every Monday", "every day", "weekly": she picks how long on the card; here we only notice it */
  let repeat: Repeat | null = null;
  if (cut(/\b(every\s+other\s+week|every\s+(2|two)\s+weeks|bi-?weekly)\b/i)) repeat = "2week";
  else if (cut(/\b(every\s+(single\s+)?(day|night|morning|evening)|daily|each\s+day)\b/i)) repeat = "day";
  else if (cut(/\b(every\s+week|weekly|each\s+week)\b/i)) repeat = "week";
  if (/\bevery\s+(?=(sun|mon|tue|wed|thu|fri|sat))/i.test(s)) { s = s.replace(/\bevery\s+(?=(sun|mon|tue|wed|thu|fri|sat))/i, " "); repeat = repeat || "week"; }

  /* time */
  let x = cut(/\b(?:at|by|@|before)?\s*(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)(?=[\s,.!?])/i);
  if (x) { h = Number(x[1]) % 12; if (/p/i.test(x[3])) h += 12; m = x[2] ? Number(x[2]) : 0; }
  if (h === null) { x = cut(/\b(?:at|by|@|before)\s+(\d{1,2}):(\d{2})\b/i) || cut(/\b(\d{1,2}):(\d{2})\b/); if (x) { h = Number(x[1]); m = Number(x[2]); if (h >= 1 && h <= 7) h += 12; } }
  if (h === null) { x = cut(/\b(?:at|by|@)\s+(\d{1,2})\b(?!\s*(?:\/|-|st\b|nd\b|rd\b|th\b|days?\b|weeks?\b|hours?\b|min))/i); if (x && Number(x[1]) >= 1 && Number(x[1]) <= 12) { h = Number(x[1]); if (h >= 1 && h <= 7) h += 12; else if (h === 12) h = 12; } else if (x) s += ` ${x[0]} `; }
  if (h === null && cut(/\b(at\s+|by\s+)?noon\b/i)) { h = 12; m = 0; }
  if (h === null && cut(/\b(at\s+|by\s+)?midnight\b/i)) { h = 23; m = 59; }
  if (h === null && cut(/\b(by\s+)?(the\s+)?(end of (the\s+)?day|eod)\b/i)) { h = 23; m = 59; }
  let part: number | null = null;
  if (cut(/\b(in the |this |that )?morning\b/i)) part = 9;
  else if (cut(/\b(in the |this |that )?afternoon\b/i)) part = 14;
  else if (cut(/\b(in the |this |that )?evening\b/i)) part = 18;

  /* a day */
  x = cut(/\bin\s+(\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten|a couple(?: of)?|a few)\s+(minute|min|hour|hr|day|week)s?\b/i);
  if (x) {
    const raw = x[1].toLowerCase().replace(/^a (couple|few).*/, "$1"); const n = /^\d+$/.test(raw) ? Number(raw) : NUM[raw] || 1; const u = x[2].toLowerCase();
    rel = new Date(now);
    if (u.startsWith("min")) rel.setMinutes(rel.getMinutes() + n); else if (u.startsWith("h")) rel.setHours(rel.getHours() + n);
    else rel.setDate(rel.getDate() + n * (u === "week" ? 7 : 1));
    if (u.startsWith("min") || u.startsWith("h")) { h = rel.getHours(); m = rel.getMinutes(); }
    day = new Date(rel); day.setHours(0, 0, 0, 0);
  }
  if (!day && cut(/\b(tonight|to-night)\b/i)) { day = new Date(now); day.setHours(0, 0, 0, 0); if (h === null && part === null) part = 20; }
  if (!day && cut(/\btoday\b/i)) { day = new Date(now); day.setHours(0, 0, 0, 0); }
  if (!day && cut(/\b(tomorrow|tmrw|tmr|tomorow|tommorow|tommorrow)\b/i)) { day = new Date(now); day.setHours(0, 0, 0, 0); day.setDate(day.getDate() + 1); }
  if (!day) {
    x = cut(/\b(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(\d{4}))?\b/i);
    const y = x ? null : cut(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?(?:,?\s*(\d{4}))?\b/i);
    const mon = x ? x[1] : y ? y[2] : null; const dd = x ? Number(x[2]) : y ? Number(y[1]) : 0; const yr = x ? x[3] : y ? y[3] : undefined;
    if (mon && dd >= 1 && dd <= 31) {
      const mi = MONTHS.indexOf(mon.slice(0, 3).toLowerCase());
      day = new Date(yr ? Number(yr) : now.getFullYear(), mi, dd);
      if (!yr && day.getTime() < new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) day.setFullYear(day.getFullYear() + 1);
    }
  }
  if (!day) {
    x = cut(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
    if (x && Number(x[1]) >= 1 && Number(x[1]) <= 12 && Number(x[2]) >= 1 && Number(x[2]) <= 31) {
      const yr = x[3] ? (x[3].length === 2 ? 2000 + Number(x[3]) : Number(x[3])) : now.getFullYear();
      day = new Date(yr, Number(x[1]) - 1, Number(x[2]));
      if (!x[3] && day.getTime() < new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) day.setFullYear(day.getFullYear() + 1);
    }
  }
  if (!day) {
    x = cut(/\b(?:on\s+)?the\s+(\d{1,2})(?:st|nd|rd|th)\b/i);
    if (x && Number(x[1]) >= 1 && Number(x[1]) <= 31) {
      day = new Date(now.getFullYear(), now.getMonth(), Number(x[1]));
      if (day.getTime() < new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) day = new Date(now.getFullYear(), now.getMonth() + 1, Number(x[1]));
    }
  }
  if (!day) {
    x = cut(/\b(next|this|on)?\s*(sun|mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?)(?:day)?s?\b/i);
    if (x) day = nextDow(now, DAYS.indexOf(x[2].slice(0, 3).toLowerCase()), (x[1] || "").toLowerCase() === "next");
  }
  if (!day && cut(/\bnext week\b/i)) { day = new Date(now); day.setHours(0, 0, 0, 0); day.setDate(day.getDate() + 7); }
  if (!day && cut(/\b(this\s+)?weekend\b/i)) day = nextDow(now, 6, false);
  if (!day && cut(/\b(the\s+)?end of (the\s+)?week\b/i)) day = nextDow(now, 5, false);

  /* put the two together */
  if (h === null && part !== null) { h = part; m = 0; }
  const hasTime = h !== null;
  let guessedTime = false;
  if (!day && hasTime) { day = new Date(now); day.setHours(0, 0, 0, 0); const t = new Date(day); t.setHours(h as number, m, 0, 0); if (t.getTime() <= now.getTime()) day.setDate(day.getDate() + 1); }
  if (!day && repeat) { day = new Date(now); day.setHours(0, 0, 0, 0); day.setDate(day.getDate() + 1); }
  let date: Date | null = null;
  if (day) {
    date = new Date(day);
    if (hasTime) date.setHours(h as number, m, 0, 0);
    else { guessedTime = true; if (duey || kind === "homework" || kind === "form" || kind === "bill") date.setHours(23, 59, 0, 0); else date.setHours(9, 0, 0, 0); }
    /* "Friday" said on a Friday afternoon about something at 9 a.m. means next Friday */
    if (date.getTime() < now.getTime() - 60000 && !rel) date.setDate(date.getDate() + 7);
  }

  let title = s.replace(/\s+/g, " ").trim().replace(/^(that|to|about|for|how|when)\s+/i, "");
  /* drop the little words left hanging where the day and time were ("... due the", "... is due on") */
  for (let i = 0; i < 6; i++) {
    const t = title.replace(/[\s,;:.-]+$/g, "").replace(/\s+(is|it'?s|are|due|by|on|at|before|for|this|next|until|till|the|of|in)$/i, "");
    if (t === title) break;
    title = t;
  }
  title = title.replace(/^[\s,;:.-]+/, "").replace(/\s{2,}/g, " ").trim();
  if (title) title = title[0].toUpperCase() + title.slice(1);
  return { title, date, hasTime, kind, guessedTime, repeat };
}
