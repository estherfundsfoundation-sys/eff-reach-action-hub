/* REACH Balance Screening: every route, in one place.
   The same file lives in the REACH repo (app/screening/routes.ts); keep the two identical, like the questions file.
   It has no imports on purpose: the student's page works her answer out the moment she finishes (REACH), and MyEFF
   writes the same answer into her email and onto National's screen.

   29 Dec 2026 (Shayna): "based on the information that they tell us, we automatically give them a response ... I would
   rather it just tell them what to do, and then on our end we'll just reach out to their school to request this";
   "let's do different scenarios, different routes"; "they need to include all the money they currently get so we can
   see the deficiency".

   A route is one situation: what is going on, what to do, and what EFF asks her school for. A student usually fits
   several. The order is the Balance Case Standard's (docs/fsa/balance-case-standard.md): aid that cannot pay comes first.

   Facts: every federal rule below was read on the official text on 29 Dec 2026. The notes are in
   research_notes/Screening routes 2026-12/ and reports/Balance screening routes research.md. The amounts and dates in
   YEAR are for the 2026-27 award year: check them each July. Never add a fact that is not in those notes, never
   promise money, and never say a school "will" do something. The school decides. */

export type A = Record<string, unknown>;
export type Office = "aid" | "bursar" | "dean" | "registrar" | "intl";
export type ScreenRoute = {
  key: string;
  title: string;          // the line she reads first
  why: string;            // what is going on, in one to three short sentences
  steps: string[];        // what she does, in order
  bring?: string[];       // papers to gather
  note?: string;          // one thing worth knowing
  eff?: string;           // what EFF asks her school for, in words she reads
  office?: Office;        // who EFF would write to
  links?: { label: string; href: string }[];
  waiting?: boolean;      // she already asked and is waiting to hear
};
export type MoneyLine = { key: string; label: string; amount: number | null };
export type Money = {
  asked: boolean;                 // she filled in the money step
  period: "term" | "year" | null;
  charges: number | null;         // what her school charges for that time
  lines: MoneyLine[];             // every source she ticked
  total: number;                  // the amounts she typed, added up
  complete: boolean;              // every source she ticked has an amount
  gap: number | null;             // charges minus total, when both are known
  balance: number | null;         // what she owes now
  loanLimit: number | null;       // federal loan limit for her year (whole school year)
  loanRoom: number | null;        // what may be left of it
  away: number | null;            // how far she is from the balance that lets her register
  notes: string[];                // the picture, in sentences
};
/* What else is open to her, with nobody's permission needed (31 Dec 2026). onlyNo: shown only when she told EFF not to
   contact her school, because the steps above already say it to everyone else. */
export type Door = { key: "parent" | "private" | "partners" | "scholarships" | "transfer"; title: string; text: string; steps?: string[]; link: { label: string; href: string }; onlyNo?: boolean };
export type Screened = { routes: ScreenRoute[]; money: Money; safety: boolean; needs: string[]; soon: boolean; big: boolean; keys: string[]; doors: Door[] };

const REACH = "https://reach.estherfundsfoundation.org";
const MYEFF = "https://my.estherfundsfoundation.org";

/* 2026-27 numbers, each read on the official text (34 CFR 685.203, 668.164(c)(3), the 2026-27 Handbook). */
export const YEAR = {
  label: "2026-27", fafsaLastDay: "June 30, 2027", taxYear: "2024",
  dependent: { y1: 5500, y2: 6500, y3: 7500 } as Record<string, number>,      // Direct Loan limit for the year
  independent: { y1: 9500, y2: 10500, y3: 12500 } as Record<string, number>,  // also the total after a PLUS denial
  extraEarly: 4000, extraLater: 5000,                                         // more loan after a Parent PLUS denial
  plusYear: 20000, plusTotal: 65000,                                          // Parent PLUS, periods from July 1, 2026
  priorYear: 200,                                                             // this year's aid toward an earlier year
};

/* The 36 UNCF member colleges, from uncf.org/member-colleges on 29 Dec 2026. UNCF Emergency Student Aid goes through
   these schools only: a student cannot apply to UNCF. */
const UNCF = ["allen", "benedict", "bennett", "bethune-cookman", "claflin", "clark atlanta", "dillard", "edward waters", "fisk", "florida memorial",
  "huston-tillotson", "interdenominational theological", "jarvis christian", "johnson c. smith", "johnson c smith", "lane college", "lemoyne-owen", "livingstone", "miles college",
  "morehouse college", "morris college", "oakwood", "paine", "philander smith", "rust college", "shaw university", "spelman", "stillman", "talladega", "texas college",
  "tougaloo", "tuskegee", "virginia union", "voorhees", "wilberforce", "wiley", "xavier university of louisiana"];
/* Majors Last Mile Education Fund lists (its 24 Sept 2026 list): computing, engineering, math, statistics, skilled trades, and a few more. */
const LAST_MILE_MAJOR = /comput|software|cyber|informat|data|engineer|math|statistic|actuar|accounting|physics|neuroscien|electric|mechanic|welding|hvac/i;

/* State aid applications for students who can't file the FAFSA. Each was read on the state agency's own page on
   29 Dec 2026 (international_undocumented.md, rows U10 to U22). Only states whose page was opened are here. Illinois
   is listed with its warning because the state itself says it could not pay 2026-27 aid. Texas is left out on purpose:
   its state aid now requires lawful presence. These programs are in court in most states, so the answer always says
   "ask what is true this term". */
const STATE_APP: Record<string, { name: string; warn?: string }> = {
  CA: { name: "the California Dream Act Application (CADAA)" },
  WA: { name: "the Washington Application for State Financial Aid (WASFA)" },
  NJ: { name: "the New Jersey Alternative Financial Aid Application" },
  CO: { name: "the Colorado Application for State Financial Aid (CASFA)" },
  OR: { name: "the Oregon Student Aid Application (ORSAA)" },
  MA: { name: "the Massachusetts Application for State Financial Aid (MASFA)" },
  VA: { name: "the Virginia Alternative State Aid (VASA) application" },
  VT: { name: "the Vermont Grant Pathway Application" },
  NY: { name: "the NYS DREAM Act application" },
  IL: { name: "the Alternative Application for Illinois Financial Aid", warn: "Illinois could not pay state aid through this application for 2026-27, and it warns the same could happen for 2027-28." },
};

const s = (v: unknown) => (typeof v === "string" ? v.trim() : v == null ? "" : String(v));
export const isUncfMember = (school: unknown) => { const low = s(school).toLowerCase(); return Boolean(low) && UNCF.some((n) => low.includes(n)); };
const num = (v: unknown) => { const n = Number(String(v ?? "").replace(/[$,\s]/g, "")); return Number.isFinite(n) && n > 0 ? n : 0; };
export const usd = (n: number) => "$" + Math.round(n).toLocaleString("en-US");

export function buildRoutes(pre: A, full: A, ctx: { school?: string | null; state?: string | null; today?: string | null } = {}): Screened {
  const a: A = { ...pre, ...full };
  const arr = (k: string) => (Array.isArray(a[k]) ? (a[k] as unknown[]).map(String) : []);
  const t = (k: string) => s(a[k]);
  const typed = s(ctx.school) || t("school");
  const sc = typed && /[A-Z]/.test(typed) ? typed : "your school";
  const state = (s(ctx.state) || t("school_state")).toUpperCase();
  const todayYmd = /^\d{4}-\d{2}-\d{2}$/.test(s(ctx.today)) ? s(ctx.today) : "";

  /* ---- what she told us ---- */
  const level = t("level"), grad = level === "grad", undergrad = !grad;
  const yr = level === "y1" ? "y1" : level === "y2" ? "y2" : level === "y3" || level === "y4" ? "y3" : "";
  const changed = arr("changed"), forWhat = arr("for"), todayNeeds = arr("today"), aidReq = arr("aid_requests");
  const life = changed.filter((c) => ["job", "income", "divorce", "death", "medical"].includes(c));
  const fafsa = t("fafsa"), cantFafsa = fafsa === "not_eligible", noFafsa = fafsa === "no";
  const onOwnFafsa = t("fafsa_who") === "me";
  const unsafeParents = t("fafsa_who") === "cant";
  const parentsRefuse = t("fafsa_who") === "refuse";
  const also = arr("also");
  const bal = num(a.balance);
  const hold = t("hold");
  const blocked = hold === "registration" || hold === "both" || ["blocked_next", "cant_register"].includes(t("where")) || t("deadline") === "gone";
  const soon = ["gone", "7", "21"].includes(t("deadline"));
  const big = bal >= 10000;
  const finishing = t("where") === "finishing";
  const stopped = t("where") === "stopped_out";
  const sap = t("aid") === "suspended" || aidReq.includes("sap");
  const verify = t("aid") === "docs_asked" || aidReq.includes("verification");
  const pending = t("aid") === "pending";
  const plus = t("plus");
  const plusDenied = plus === "denied" || changed.includes("plus_denied");
  const loansOffered = ["some_declined", "no_loans"].includes(t("loans"));
  /* "I don't want loans": every step about borrowing in her own name is left out, and scholarships lead (section 4). */
  const noLoans = t("loans") === "no_loans";
  const plan = t("plan");
  const full_time = t("enroll_next") === "" || t("enroll_next") === "full";
  const asked = (v: string) => ["waiting", "approved", "denied", "got"].includes(v);
  /* Screenings from before 29 Dec 2026 answered one "What have you already done?" list. Respect it, so nobody is sent back to a door they tried. */
  const oldTried = arr("tried");

  const routes: ScreenRoute[] = [];
  const add = (r: ScreenRoute | null | false | undefined) => { if (r) routes.push({ ...r, steps: r.steps.filter(Boolean) }); };

  /* ---- today's needs: a screening is about the school balance, so these get a door, not a plan ---- */
  const needs = todayNeeds.filter((x) => ["housing", "food", "utilities"].includes(x));
  const safety = todayNeeds.includes("safety");

  /* ---- 1. aid that cannot pay until something is fixed ---- */
  if (sap) {
    const st = t("t_sap") || (oldTried.includes("appeal") ? "waiting" : "");
    if (st === "waiting") add({ key: "sap_wait", waiting: true, office: "aid",
      title: "Your SAP appeal is in. Find out when it will be decided.",
      why: "Until the appeal is decided, federal aid can't pay this balance. The date tells you how long your school needs to wait for you.",
      steps: ["Ask financial aid for the date of the decision.", "Ask student accounts to hold your classes until then."],
      eff: "We'll ask financial aid when your appeal will be decided, and ask whether your hold can wait until then." });
    else if (st !== "approved") add({ key: "sap", office: "aid",
      title: st === "denied" ? "Your SAP appeal was denied. Ask what earns your aid back." : "Your aid stopped for grades or pace. Appeal it.",
      why: "Schools call this SAP, satisfactory academic progress. Until it's fixed, federal aid can't pay this balance, so it comes before everything else.",
      steps: st === "denied"
        ? ["Ask financial aid exactly what you must do to earn aid back, and whether another appeal is allowed.", "Ask your advisor for an academic plan you can show them."]
        : ["Ask financial aid for the SAP appeal form and its deadline.", "Write what got in the way (illness, a death, work, housing) and what is different now.", "Ask your advisor for an academic plan to send with it."],
      bring: ["A short letter in your own words", "Proof of what happened, if you have it", "An academic plan from your advisor"],
      eff: st === "denied" ? "We'll ask financial aid what would restore your aid and whether another appeal is allowed." : "We'll ask financial aid for the appeal deadline, and whether your hold can wait while it's decided." });
  }
  if (verify) add({ key: "verify", office: "aid",
    title: "Your school is waiting on documents from you.",
    why: "This is called verification. Your aid can't pay in until it's done, and it's often the fastest fix on this page.",
    steps: ["Ask financial aid exactly which documents are still missing.", "Send them this week and ask for a reply saying they got them.", "Ask student accounts to hold your classes while your aid is processed."],
    eff: "We'll ask financial aid which documents are missing, and whether your hold can wait until your aid posts." });
  if (pending) add({ key: "pending", office: "aid",
    title: "Some of your aid hasn't paid in yet.",
    why: "Aid that shows as pending or anticipated doesn't come off your balance until it posts. Many schools will hold your classes when aid is on the way.",
    steps: ["Ask financial aid what is needed to release it, and the date it will post.", "Ask student accounts not to drop you before that date."],
    eff: "We'll ask what is holding your aid, and whether the hold can wait until it posts." });

  /* ---- 1b. federal aid that is blocked or used up (lost_or_exhausted_federal_aid.md; each fact read on the official text) ---- */
  const stop = arr("aid_stop");
  if (stop.includes("default")) add({ key: "default", office: "aid",
    title: "A federal loan in default blocks your aid. There are set ways back.",
    why: "While a federal student loan is in default, or you owe a federal grant back, no federal aid can be paid. It comes before everything else on this page, and it can be fixed.",
    steps: ["Sign in at StudentAid.gov to see who holds the loan. For loans the Department of Education holds, the number is 1-800-621-3115.",
      "Ask about the ways to get aid back: consolidating the loan, or six on-time monthly payments in a row. The six-payment way can be used only once.",
      "If it's a grant you owe back, ask for a repayment agreement. That restores your aid too.",
      "Tell financial aid as soon as it's arranged, and ask what proof they need."],
    note: "A balance your school caused by its own mistake can't be turned into a federal debt that blocks your aid.",
    links: [{ label: "StudentAid.gov", href: "https://studentaid.gov" }],
    eff: "We'll ask financial aid what proof they need once this is resolved, and whether your hold can wait." });
  if (stop.includes("loan_steps")) add({ key: "loan_steps", office: "aid",
    title: "Your loan can't pay until two short steps are done.",
    why: "A federal loan can't be paid until you've signed the loan agreement (the Master Promissory Note). First-time borrowers also do entrance counseling. Both are online and free.",
    steps: ["Sign in at StudentAid.gov and finish the Master Promissory Note and entrance counseling.", "Tell financial aid when they're done, and ask the date your loan will pay in.",
      "If the term has already ended, ask whether it can still be paid. While you're enrolled in the same school year, a school can pay for terms that are finished."],
    links: [{ label: "StudentAid.gov", href: "https://studentaid.gov" }],
    eff: "We'll ask financial aid what is still open on your loan and whether it can still pay for this term." });
  if (stop.includes("half_time")) add({ key: "half_time", office: "aid",
    title: "Federal loans need at least half-time enrollment.",
    why: "A loan can't be paid for a term when you're enrolled less than half time. The Pell Grant doesn't have that rule. It's only made smaller.",
    steps: ["Ask financial aid how many credits count as half time at your school.", "Ask what adding a class before the add deadline would do to your loans and to your bill.", "If you get Pell, ask whether it was worked out for the credits you're taking now."],
    eff: "We'll ask financial aid what counts as half time and what your loan would be with more credits." });
  if (stop.includes("credits_down")) add({ key: "credits_down", office: "aid",
    title: "You dropped classes and your aid went down. Find out how it was worked out.",
    why: "Since July 2026, the federal loan limit shrinks when a student is under full time for the year, and schools work it out again before each payment. Dropping classes in the fall can make a spring loan smaller, or zero. A failed class isn't the same as a dropped one.",
    steps: ["Ask financial aid how your loan was recalculated, in writing.", "Ask how many credits would bring it back, and by what date.", "Ask before you drop anything else this year."],
    eff: "We'll ask financial aid how your loan was recalculated and how many credits would restore it." });
  if (stop.includes("loan_limit") && !grad) add({ key: "loan_limit", office: "aid",
    title: "You've hit a federal loan limit. Find out which one.",
    why: "There's a yearly limit and a running total. The yearly limit starts over with a new school year, or when you move up a grade level. The running total for undergraduates is $31,000, or $57,500 for independent students, and it opens up again as you pay loans down.",
    steps: ["Ask financial aid which limit you reached, and the date you can borrow again.", "If it's the yearly limit, ask whether moving up a grade level this year changes it.",
      undergrad && !onOwnFafsa ? "If your parent can't get a Parent PLUS loan, the higher limits can apply to you. Ask about it." : ""],
    eff: "We'll ask financial aid which loan limit applies and when you can borrow again." });
  if (stop.includes("pell_used")) add({ key: "pell_used", office: "aid",
    title: "You're at or near the lifetime limit for the Pell Grant.",
    why: "A student can get Pell for the equivalent of six full school years. Your school sees the count as a percentage. Close to the limit, you can still get whatever is left, even a small amount.",
    steps: ["Sign in at StudentAid.gov and look for your Pell lifetime eligibility used.", "Ask financial aid for your exact percentage and how much Pell is left for you this year.", "If the count looks wrong, for example Pell you never received, ask how to dispute it."],
    eff: "We'll ask financial aid for your exact Pell lifetime percentage and what is left this year." });
  if (changed.includes("aid_down") && !stop.includes("credits_down") && !sap) add({ key: "aid_down", office: "aid",
    title: "Your aid went down. Ask exactly what changed.",
    why: "Aid usually drops for one of a few reasons: fewer credits, a change after your school checked your FAFSA, or a new scholarship that replaced other aid. You can't answer it until you know which.",
    steps: ["Ask financial aid, in writing, what changed, on what date, and why.", "Ask what would bring it back."],
    eff: "We'll ask financial aid what changed in your aid and what would restore it." });
  if (grad && !cantFafsa) add({ key: "grad", office: "aid",
    title: "Graduate loans changed in July 2026. Check which rules you're under.",
    why: "New graduate students can't borrow Grad PLUS loans any more. The yearly federal limit is $20,500 for graduate programs and $50,000 for professional programs. Students who were already in their program with a federal loan before July 1, 2026 can keep the older rules for a limited time.",
    steps: ["Ask financial aid whether the older rules apply to you, and until when.", "Ask whether your program is classed as graduate or professional. It changes your yearly limit.", "Ask whether your limit was reduced for part-time enrollment."],
    eff: "We'll ask financial aid which loan rules apply to you and how your program is classed." });

  /* ---- 2. the FAFSA itself ---- */
  if (noFafsa) add({ key: "fafsa", office: "aid",
    title: "File this year's FAFSA. It isn't too late.",
    why: `You can file the ${YEAR.label} FAFSA until ${YEAR.fafsaLastDay}. If your school has it before your last day of class this year, it may pay aid for terms you already finished this year.`,
    steps: ["File at StudentAid.gov. It's free.", "Tell financial aid the day you file, and ask what else they need from you.", "Ask student accounts to hold your classes while it's processed."],
    links: [{ label: "File the FAFSA at StudentAid.gov", href: "https://studentaid.gov/h/apply-for-aid/fafsa" }],
    eff: "We'll ask financial aid how fast aid can be offered once your FAFSA is in, and whether your hold can wait." });
  if (fafsa === "unknown") add({ key: "fafsa_check", office: "aid",
    title: "Find out whether your FAFSA is on file.",
    why: `Most aid starts with the FAFSA. If yours isn't there, you can still file for ${YEAR.label} until ${YEAR.fafsaLastDay}.`,
    steps: [`Sign in at StudentAid.gov and look for a ${YEAR.label} FAFSA.`, "If there isn't one, file it. It's free.", "Ask financial aid whether they have received it."],
    links: [{ label: "StudentAid.gov", href: "https://studentaid.gov/h/apply-for-aid/fafsa" }],
    eff: "We'll ask financial aid whether your FAFSA is on file and what is still needed." });
  if (cantFafsa) {
    const why = t("fafsa_why");
    if (why === "intl") {
      const j1 = t("visa") === "j1";
      const office = j1 ? "the office that runs your exchange program (your Responsible Officer)" : "your international student office (your DSO)";
      add({ key: "intl", office: "bursar",
        title: j1 ? "Talk to your exchange program's office before you're dropped from classes." : "Talk to your international student office before you're dropped from classes.",
        why: j1
          ? "On a J-1 visa, your program sponsor decides what happens when you can't enroll, so being dropped over a balance is more than a money problem. Federal aid isn't open to students on a visa, which is why the help is at your own school."
          : "Your status as a student depends on being enrolled full time, so being dropped over a balance is more than a money problem. Federal aid isn't open to students on a visa, which is why the help is at your own school.",
        steps: [`Meet with ${office} before your drop date. Ask what happens to your record if the hold isn't cleared, and what your choices are.`,
          j1 ? "Don't stop going to class, drop classes or take a term off until you've talked with them."
            : "Don't stop going to class, drop below full time or take a term off until they've approved it. A withdrawal they approve first gives you 15 days to leave the U.S. and an easier way back. Without their approval there's no extra time. Make this decision with them.",
          "Ask student accounts, in writing, for a payment plan that lets you register, the exact amount, and the last day to pay.",
          "Ask financial aid which grants or emergency funds of the school's own don't need a FAFSA.",
          "If a sponsor or family abroad is paying, ask student accounts for an itemized statement on letterhead you can send them."],
        note: "EFF doesn't give immigration advice. For questions about your status, your international student office or an immigration attorney is the right person.",
        links: [{ label: "REACH for international, DACA and undocumented students", href: `${MYEFF}/kit/dreamers` }],
        eff: "We'll ask student accounts for a payment plan that lets you register, the exact amount and the last day in writing. We won't write to anyone about your visa." });
      add({ key: "intl_work", office: "intl",
        title: "Working to pay it: what's allowed on a student visa.",
        why: j1
          ? "On a J-1 visa, any job needs written approval from your Responsible Officer first. It's limited to 20 hours a week while classes are in session."
          : "On an F-1 visa you may work on campus up to 20 hours a week while classes are in session, and full time during school breaks. You don't have to wait a year for a campus job.",
        steps: [j1 ? "Ask your Responsible Officer, in writing, before you take any job." : "Ask your international student office and the campus job office about on-campus jobs.",
          "Don't take any job off campus, even a small one, without written permission. Your school has to report it, and it can end your status.",
          !j1 && t("intl_year") === "yes" ? "You've finished a full school year, so you can ask your international student office to recommend off-campus work permission for severe economic hardship. It means a form to USCIS (Form I-765, $520 on paper), it can take months, and you can't work until the card arrives. It won't fix a deadline this month." : "",
          !j1 && t("intl_year") === "no" ? "After one full school year, you can ask about off-campus work permission for severe economic hardship. It isn't open to you yet." : ""],
        note: "Most private lenders want a cosigner who is a U.S. citizen or permanent resident. The two well-known lenders that don't ask for one aren't taking new applications right now. EFF doesn't recommend any lender." });
    } else if (why === "parent" || why === "unsure") add({ key: "fafsa_can", office: "aid",
      title: why === "parent" ? "You may be able to file the FAFSA after all." : "Check whether you can file the FAFSA. Many students who think they can't, can.",
      why: `A student who is a U.S. citizen can file even when a parent isn't: the FAFSA doesn't ask about a parent's status, and a parent doesn't need a Social Security number to do their part. Students with a green card, refugee or asylum status, a T visa or certain kinds of parole can get federal aid too. You can still file for ${YEAR.label} until ${YEAR.fafsaLastDay}.`,
      steps: ["Ask financial aid to check whether you can file. Tell them only what you're comfortable sharing.",
        "If you can, file at StudentAid.gov. A parent without a Social Security number can still make an account and fill in their section.",
        "Ask what a FAFSA filed now can still pay toward this year's balance."],
      note: "If your parent can't borrow a Parent PLUS loan because of their own status, your school can give you extra loan in your own name instead. Ask financial aid about it.",
      links: [{ label: "Who can get federal aid (StudentAid.gov)", href: "https://studentaid.gov/understand-aid/eligibility/requirements/non-us-citizens" }],
      eff: "We'll ask financial aid what a FAFSA filed now could still pay toward this year, and whether your hold can wait." });
    else {
      const app = STATE_APP[state];
      const here = t("hs_here");
      add({ key: "no_fafsa", office: "aid",
        title: "You can't file the FAFSA. Your school and your state are where the help is.",
        why: "Federal aid is for U.S. citizens and certain noncitizens, so the federal steps on this page don't apply to you. Colleges can still give their own aid, and some states have their own application.",
        steps: ["Ask financial aid which grants or emergency funds of the school's own don't need a FAFSA, and which form they use instead.",
          app && here !== "no" ? `Your college's state has its own aid application for students who can't file the FAFSA: ${app.name}. It usually depends on where you went to high school. Ask financial aid whether yours is on file and what it can still pay this term.${app.warn ? " " + app.warn : ""}` : "",
          !app ? "Ask financial aid whether your state has its own aid application for students who can't file the FAFSA." : "",
          "If you have a Social Security number, ask financial aid whether they want you to fill out the FAFSA anyway. It won't bring federal aid, but some colleges and states use it to give their own.",
          "Ask student accounts, in writing, for a payment plan that lets you register."],
        note: app ? "State programs like this are being challenged in court, and some changed this year. Ask what is true this term before you count on it." : "EFF doesn't give immigration advice. For questions about status, an immigration attorney or a DOJ accredited representative is the right person.",
        links: [{ label: "REACH for international, DACA and undocumented students", href: `${MYEFF}/kit/dreamers` }],
        eff: "We'll ask financial aid which aid a student who can't file the FAFSA can get, and ask student accounts for a payment plan that lets you register. We won't say why you can't file." });
    }
  }

  /* ---- 2b. Who counts as independent (the list is fixed by law, HEA 480(d); family_and_independence.md) ---- */
  const fosterYouth = also.includes("foster"), onOwnNoHome = also.includes("homeless") || t("housing_now") === "unstable", raisingChild = also.includes("parent");
  if (undergrad && !onOwnFafsa && !cantFafsa && fafsa !== "" && (fosterYouth || (onOwnNoHome && (unsafeParents || parentsRefuse || also.includes("homeless"))) || raisingChild)) {
    const dep = yr ? YEAR.dependent[yr] : 0, ind = yr ? YEAR.independent[yr] : 0;
    const limits = yr ? ` Independent students don't use a parent's information, and their federal loan limit is higher: ${usd(ind)} this year instead of ${usd(dep)}.` : " Independent students don't use a parent's information, and their federal loan limit is higher.";
    if (fosterYouth) add({ key: "independent_foster", office: "aid",
      title: "You were in foster care. Check that your FAFSA treats you as independent.",
      why: `Anyone who was in foster care or a ward of the court at any time since turning 13 is independent on the FAFSA, even if that changed later.${limits}`,
      steps: ["Check your FAFSA. The foster care box should be ticked, even if you aren't in foster care today.", "If it isn't, ask financial aid how to correct your dependency status for this year.",
        "If they ask for proof, one of these is enough: a court order, a letter or call from the child welfare agency, or a letter from your attorney, guardian ad litem or CASA."],
      bring: ["A court order or a letter from the child welfare agency, if they ask"],
      eff: "We'll ask financial aid how to correct your dependency status and what proof they need." });
    else if (onOwnNoHome && (unsafeParents || parentsRefuse || also.includes("homeless"))) add({ key: "independent_homeless", office: "aid",
      title: "You're on your own without stable housing. You may count as independent.",
      why: `A student who isn't living with a parent or guardian and is homeless, or is paying their own way and about to lose housing, is independent on the FAFSA. If nobody has confirmed it for you yet, your financial aid office has to make the decision itself, from your written statement or an interview. It decides whether you fit, not why it happened.${limits}`,
      steps: ["If that describes you, tell financial aid and ask for a homeless youth determination. Only say what is true for you.",
        "If a school district homeless liaison, a shelter or program director, or a TRIO or GEAR UP director knows your situation, ask them for a short letter. If nobody does, your own written statement counts.",
        "Ask how long the decision takes, and ask student accounts to hold your classes until then."],
      bring: ["A short letter from someone who knows your situation, or your own written statement"],
      links: [{ label: "Housing help near you tonight", href: `${REACH}/emergency` }],
      eff: "We'll ask financial aid how they make a homeless youth determination and how long it takes." });
    else if (raisingChild) add({ key: "independent_parent", office: "aid",
      title: "You're raising a child. You may count as independent for financial aid.",
      why: `A student whose child lives with them and gets more than half of their support from them is independent on the FAFSA.${limits}`,
      steps: ["Check your FAFSA. It asks whether you have children who live with you and get more than half their support from you.", "If that's true and your FAFSA has your parents on it, ask financial aid how to correct it for this year."],
      eff: "We'll ask financial aid how to correct your dependency status for this year." });
  }
  if (undergrad && parentsRefuse && !cantFafsa && !noLoans) add({ key: "parents_refuse", office: "aid",
    title: "Your parents won't give their information. You can still ask for a federal loan.",
    why: `When parents refuse to fill in the FAFSA, or have stopped supporting a student, a school may offer an unsubsidized loan in the student's own name: up to ${usd(yr ? YEAR.dependent[yr] : YEAR.dependent.y1)} this year${yr ? "" : " in the first year"}. It doesn't open the Pell Grant or other federal aid, and it's your school's choice.`,
    steps: ["If your parent is worried that the FAFSA makes them responsible for your bill, it doesn't. Their answers only help work out your aid. Only the person who signs a loan has to repay it.",
      "If they still won't, answer yes on your FAFSA to the question about parents refusing to provide information, and submit it.",
      "Ask financial aid for the unsubsidized loan for students whose parents refuse.",
      "They need it in writing: a signed, dated statement from a parent that they won't complete the FAFSA or no longer support you. If your parent won't sign, a statement from a teacher, counselor, pastor or court works."],
    bring: ["A signed statement from a parent, or from a teacher, counselor or pastor who knows"],
    note: "Refusing parents don't make a student independent. If you can't contact your parents or it isn't safe, that's a different request, called a dependency override.",
    eff: "We'll ask financial aid whether they'll consider the unsubsidized loan and what statement they need." });
  if (raisingChild && !cantFafsa) add({ key: "dependent_care", office: "aid",
    title: "Ask your school to count child care in your cost of attendance.",
    why: "Federal law lets your school add what child care really costs you while you're in class, studying and commuting. It doesn't add money by itself. It raises the ceiling on your aid, which can make room for more.",
    steps: ["Ask financial aid, in writing, to add a dependent care allowance to your cost of attendance.", "Bring what you pay: your provider's name and rate, or recent receipts, and your class schedule."],
    bring: ["Your child care provider's rate or receipts"],
    eff: "We'll ask financial aid how you request the dependent care allowance and what they need." });

  /* ---- 3. Parent PLUS: the loan a parent applies for ---- */
  const dependentUndergrad = undergrad && !onOwnFafsa && !cantFafsa;
  const mayBeIndependent = routes.some((r) => r.key.startsWith("independent_"));
  const parentsInPicture = !unsafeParents && !parentsRefuse && !mayBeIndependent;   // a parent who can't be reached or refuses the FAFSA won't be applying for a loan
  const extra = yr === "y3" ? YEAR.extraLater : YEAR.extraEarly;
  if (noLoans) { /* scholarships instead, in section 4 */ }
  else if (dependentUndergrad && plusDenied && t("plus_unsub") !== "yes") add({ key: "plus_denied", office: "aid",
    title: "Your parent's PLUS loan was denied. That can open more loan in your own name.",
    why: `When a parent is denied a Parent PLUS loan because of credit, your school can let you borrow more yourself: up to ${usd(yr ? extra : YEAR.extraEarly)} more this year${yr ? "" : ` (${usd(YEAR.extraLater)} from your third year on)`}.${full_time ? "" : " It's less when you're not full time."}`,
    steps: ["Ask financial aid to add the additional unsubsidized loan because of the PLUS denial.", "Send them the denial notice if they don't have it.", "Ask the date it will pay in, and ask student accounts to wait for it."],
    bring: ["The Parent PLUS denial notice (your parent gets it by email)"],
    note: "A parent who is denied is asked what they want to do next. Choosing not to pursue the loan is what tells your school to look at the extra loan for you. It doesn't apply if two parents applied and one of them was approved.",
    links: [{ label: "Parent PLUS denied: the full guide", href: `${REACH}/aid-moves#plus-denied` }],
    eff: "We'll ask financial aid to add the additional unsubsidized loan to your aid for this year." });
  else if (dependentUndergrad && parentsInPicture && plus === "cant") add({ key: "plus_cant", office: "aid",
    title: "Your parent can't apply for a PLUS loan. You may still be able to get the extra loan.",
    why: `If your school documents that your parent truly can't borrow, it can give you up to ${usd(yr ? extra : YEAR.extraEarly)} more in loan without a denial. The federal rules list a parent in prison, a parent who can't be found, a parent living only on public assistance or disability benefits, a bankruptcy order against new debt, and a parent who isn't a U.S. citizen or permanent resident.`,
    steps: ["Tell financial aid why your parent can't borrow, and ask what proof they need.", "Ask them to add the additional unsubsidized loan once it's documented."],
    note: "A parent who simply doesn't want to borrow doesn't count for this.",
    eff: "We'll ask financial aid what they need to document this and add the extra loan." });
  else if (dependentUndergrad && parentsInPicture && ["not_applied", "wont", "unknown"].includes(plus)) add({ key: "plus_parent", office: "aid",
    title: plus === "unknown" ? "There's a federal loan a parent can apply for: Parent PLUS." : "Your parent hasn't applied for a Parent PLUS loan. Here's why it still matters.",
    why: `A Parent PLUS loan is a federal loan a parent takes out for your school costs. When a parent applies, one of two things happens. Approved: they can borrow up to ${usd(YEAR.plusYear)} a year for you, and they choose whether to. Denied because of credit: you can get up to ${usd(yr ? extra : YEAR.extraEarly)} more in loan in your own name. A parent who never applies opens neither one.`,
    steps: ["Ask your parent to apply at StudentAid.gov. It's free, and it includes a credit check. If they froze their credit, they need to lift the freeze first.", "If they're approved, they decide whether to borrow and how much.", "If they're denied, ask financial aid for the additional unsubsidized loan in your name."],
    links: [{ label: "Parent PLUS denied: the full guide", href: `${REACH}/aid-moves#plus-denied` }],
    eff: "We'll ask financial aid what happens to your aid once your parent applies, either way." });
  else if (dependentUndergrad && parentsInPicture && plus === "capped") add({ key: "plus_capped", office: "aid",
    title: "Your parent's PLUS loan doesn't cover all of it.",
    why: `Since July 2026, parents can borrow at most ${usd(YEAR.plusYear)} a year for each student in Parent PLUS loans, and ${usd(YEAR.plusTotal)} in all. An older, higher limit can still apply to students who were already enrolled with a federal loan before July 1, 2026.`,
    steps: ["Ask financial aid how your parent's PLUS amount was set, and whether they can borrow more this year.", "Ask whether the older limit applies to you.", "Then work the other routes on this page for the rest."],
    eff: "We'll ask financial aid how the PLUS amount was set and whether the older limit applies to you." });

  /* ---- 4. federal loans in her own name ----
     Shayna, 31 Dec 2026: "if they don't want to take out federal loans, then they need to apply for scholarships ... That's
     literally our only answer"; "EFF is only going to fund students that have exhausted all options." */
  if (noLoans) add({ key: "no_loans", office: "aid",
    title: "You don't want loans, so scholarships are your way to pay this.",
    why: "It's okay to say no to loans. Without them, what's left for a balance is money you don't pay back: scholarships and grants. EFF only funds students who have tried every other option first.",
    steps: ["Ask your school which scholarships and grants are open to you now, and whether any can pay this term.",
      "Open Match me on REACH and apply to every scholarship you fit. Apply With Me helps you fill them out.",
      "Most scholarships pay for a coming term. Ask student accounts for a payment plan or more time on this balance while you apply.",
      dependentUndergrad && parentsInPicture && ["not_applied", "unknown"].includes(plus) ? "A parent can choose to borrow with a Parent PLUS loan. That loan would be theirs, not yours." : "",
      cantFafsa ? "" : "If you change your mind, ask financial aid whether federal loans are still open to you this year."],
    links: [{ label: "Match me", href: `${REACH}/scholarships/match` }, { label: "Apply With Me", href: `${REACH}/apply-with-me` }],
    eff: "We'll ask your school which scholarships and grants are open to you now, and whether any can pay this term." });
  else if (loansOffered && !cantFafsa) add({ key: "loans", office: "aid",
    title: "Accept the federal loans you were offered first.",
    why: "Federal student loans are usually the lowest-cost money left on the table, and EFF only funds students who have tried every other option first. Not wanting debt makes sense. It just isn't treated as a reason to cover a balance another way.",
    steps: ["Ask financial aid to accept the loans you were offered for this year.", "Ask how much will pay toward this term, and when.", "If you don't want loans, scholarships are the other way. Match me on REACH shows the ones you fit."],
    links: [{ label: "Match me", href: `${REACH}/scholarships/match` }],
    eff: "We'll ask financial aid whether the loans you were offered can still be accepted for this term." });

  /* ---- 5. her family ---- */
  if (unsafeParents && undergrad && !cantFafsa) {
    const st = t("t_override");
    if (st === "waiting") add({ key: "override_wait", waiting: true, office: "aid",
      title: "Your dependency override is in. Find out when it will be decided.",
      why: "If it's approved, your aid is worked out again without your parents' information.",
      steps: ["Ask financial aid for the date of the decision.", "Ask student accounts to hold your classes until then."],
      eff: "We'll ask financial aid when your override will be decided." });
    else if (st !== "approved" && st !== "denied") add({ key: "override", office: "aid",
      title: "You can't involve your parents. Ask for a dependency override.",
      why: "When a student can't safely contact their parents, because of things like abuse, abandonment or being cut off, a financial aid office can treat them as independent. That can mean more grant and loan in your own name.",
      steps: ["Ask financial aid for their dependency override form. Some schools call it unusual circumstances.", "Ask one or two adults who know your situation for a short letter: a counselor, teacher, pastor, social worker or doctor.", "Write your own short statement of what happened."],
      bring: ["A letter from an adult who knows your situation", "Your own statement"],
      note: "Parents who can pay and simply won't don't count for an override.",
      eff: "We'll ask financial aid how to request the override and what they need from you." });
  }
  if (life.length && !cantFafsa) {
    const st = t("t_pj");
    const proof = [life.includes("job") && "a layoff letter, your last pay stubs or unemployment papers", life.includes("income") && "pay stubs or a letter showing the new income",
      life.includes("divorce") && "divorce or separation papers", life.includes("death") && "a death certificate or obituary", life.includes("medical") && "medical bills you've paid"].filter(Boolean) as string[];
    if (st === "waiting") add({ key: "pj_wait", waiting: true, office: "aid",
      title: "Your special circumstances review is in. Find out when it will be decided.",
      why: "If it's approved, your school recalculates your aid with your family's real income.",
      steps: ["Ask financial aid for the date of the decision.", "Ask student accounts to hold your classes until then."],
      eff: "We'll ask financial aid when your review will be decided, and whether your hold can wait." });
    else if (st !== "approved" && st !== "denied") add({ key: "pj", office: "aid",
      title: "Your family's money changed. Ask for a special circumstances review.",
      why: `Your FAFSA used your family's ${YEAR.taxYear} income. When income drops after that, your school is allowed to recalculate your aid. Schools call it a special circumstances review, or professional judgment. Your school decides, and it needs documents.`,
      steps: ["Ask financial aid for their special circumstances form.", `Gather proof of what changed: ${proof.join("; ")}.`, "Turn it in and ask how long a decision takes."],
      bring: proof.map((p) => p.charAt(0).toUpperCase() + p.slice(1)),
      eff: "We'll ask financial aid to start this review and tell us what documents they need." });
  }

  /* ---- 6. the balance itself ---- */
  if (forWhat.includes("aid_back")) add({ key: "r2t4", office: "bursar",
    title: "Aid was taken back after you dropped or withdrew. Check the math.",
    why: "When a student leaves before about 60% of the term, the school has to send part of their federal aid back, and then it bills the student. The amount depends on the exact date the school used.",
    steps: ["Ask student accounts for your Return of Title IV calculation.", "Check the withdrawal date they used against your last day in class.", "If the date is wrong, ask them in writing to correct it.",
      "Ask whether your school uses the full refund withdrawal exemption. A school may choose to treat a student who withdrew as never having attended that term: it sends all the aid back, refunds the charges and cancels the balance. Schools use it for things like medical withdrawals or leaving early in the term."],
    links: [{ label: "Before You Withdraw: check the numbers", href: `${MYEFF}/kit/withdraw` }],
    eff: "We'll ask student accounts to send you the calculation." });
  if (["earlier", "both"].includes(t("term"))) {
    const when = t("old_when");
    if (when === "this_year") add({ key: "old_same_year", office: "bursar",
      title: "Part of your balance is from earlier this school year. This term's aid may be able to pay it.",
      why: "A balance from an earlier term in the same school year isn't treated as old debt. Your school may apply this term's federal aid to it.",
      steps: ["Ask student accounts whether this term's aid will be applied to the earlier balance.", "Ask what would still be left after that."],
      eff: "We'll ask student accounts to apply this term's aid to the earlier balance and tell us what's left." });
    else if (when === "before") add({ key: "old_prior_year", office: "bursar",
      title: `Part of your balance is from an earlier school year. Aid can pay only ${usd(YEAR.priorYear)} of that.`,
      why: `Federal rules let your school use this year's aid for at most ${usd(YEAR.priorYear)} of charges left from an earlier year. The rest has to be handled another way, usually a payment agreement.`,
      steps: ["Ask student accounts for a list of the old charges, by term.", "Ask what you must pay now to register, and put the rest on a payment agreement.", "Ask whether your school has its own funds or forgiveness for old balances."],
      eff: "We'll ask student accounts what must be paid now to register, and whether the rest can go on a payment agreement." });
    else add({ key: "old_term", office: "bursar",
      title: "Part of your balance is from an earlier term. Find out which year it's from.",
      why: `It matters. A balance from earlier this school year can be paid by this term's aid. A balance from a year before can't, beyond ${usd(YEAR.priorYear)}.`,
      steps: ["Ask student accounts for an itemized statement, term by term."],
      eff: "We'll ask student accounts for an itemized statement, term by term." });
  }
  if (big) add({ key: "big", office: "bursar",
    title: "A balance this size needs a different plan.",
    why: `Aid alone rarely closes a balance of ${usd(bal)}, and no outside program pays one. The first number to find is the smallest amount ${sc} needs to let you register. It is often far less than the whole balance.`,
    steps: ["Ask student accounts, in writing, what balance lets you register and what payment agreement covers the rest.",
      "Ask financial aid to check every route on this page before you pay anything.",
      t("residency") === "out" ? "You pay out-of-state tuition. Ask the registrar what it takes to be reclassified as in-state." : "",
      "If the number still can't work, ask which credits your school will release on a transcript, and look at finishing where it costs less."],
    eff: "We'll ask student accounts for the exact amount that lets you register and what agreement covers the rest." });
  if (blocked && t("t_magic") !== "yes" && !big) add({ key: "magic", office: "bursar",
    title: "Ask for the exact number that lets you register.",
    why: "Many schools let students register while they still owe a small amount. Knowing that number tells you how far away you really are.",
    steps: ["Ask student accounts, in writing, what balance lets you register and by what date."],
    eff: "We'll ask student accounts for that number in writing." });
  if (plan === "didnt_know" || plan === "not_offered" || (plan === "" && !oldTried.includes("payment_plan"))) add({ key: "plan", office: "bursar",
    title: "Ask for a payment plan.",
    why: plan === "not_offered" ? "You told us your school doesn't offer one. Ask again in writing: many schools make payment agreements for students with a hold even when no plan is advertised." : "Most schools will split a balance into monthly payments, and the first payment often lifts the hold.",
    steps: ["Ask student accounts for a payment plan, and what the first payment would be.", blocked ? "Ask whether that first payment lifts your hold." : ""],
    eff: blocked ? "We'll ask student accounts whether a payment plan would lift your hold." : "We'll ask student accounts whether the balance can go on a payment plan." });
  else if (plan === "tried") add({ key: "plan_lower", office: "bursar",
    title: "The payment plan was too high. Ask for a smaller one.",
    why: "Payment plans aren't always one size. Schools can stretch them over more months or lower the first payment.",
    steps: ["Tell student accounts the amount you can pay each month.", "Ask them to spread the payments out or lower the first one."],
    eff: "We'll ask whether the payments can be spread over more months or the first payment lowered." });
  else if (plan === "on" && blocked) add({ key: "plan_on", office: "bursar",
    title: "You're on a payment plan and still blocked. Ask what lifts the hold.",
    why: "Being current on a plan lifts the hold at many schools. If yours hasn't lifted, there's usually one specific thing missing.",
    steps: ["Ask student accounts whether your hold lifts when your payments are current, and what is still missing."],
    eff: "We'll ask student accounts whether the hold lifts once your payments are current." });
  if (soon && t("t_deferral") !== "got") add({ key: "deferral", office: "bursar",
    title: t("t_deferral") === "denied" ? "They said no to more time. Ask again, with a plan." : "Ask for more time on your hold.",
    why: "A deadline can often move when your school can see what you're doing about the balance: aid on the way, an appeal filed, or a payment plan.",
    steps: ["Ask student accounts to move your deadline while the rest of this page is worked out.", "Tell them which steps are already in motion."],
    eff: "We'll ask student accounts whether your deadline can move while the rest is worked out." });
  if (t("t_latefee") === "no" || t("t_latefee") === "denied" || (t("t_latefee") === "" && forWhat.includes("fines"))) add({ key: "latefee", office: "bursar",
    title: "Ask them to take the late fees off.",
    why: "Late fees are your school's own charge, so your school can remove them. It costs nothing to ask.",
    steps: ["Ask student accounts in writing to waive the late fees, and say what you're doing to clear the balance."],
    eff: "We'll ask student accounts to waive the late fees." });
  {
    const st = t("t_efund");
    if (st === "waiting") add({ key: "efund_wait", waiting: true, office: "dean",
      title: "Your emergency fund request is in. Find out when you'll hear.",
      why: "These funds are small and decided by a person, so a polite follow-up helps.",
      steps: ["Ask the office you applied to when a decision will be made."],
      eff: "We'll ask when your emergency fund request will be decided." });
    else if (!asked(st) && !oldTried.includes("emergency_fund")) add({ key: "efund", office: "dean",
      title: finishing ? "You're close to finishing. Ask about a completion grant." : "Ask about your school's emergency fund.",
      why: "Most colleges keep a small fund for students about to lose their classes over a balance. It's rarely advertised. You usually have to ask the dean of students or financial aid.",
      steps: ["Ask the dean of students or financial aid whether there is an emergency fund or completion grant, and how to apply.", finishing ? "Say how close you are to graduating. Completion grants are made for that." : ""],
      links: [{ label: "Look up emergency aid at your campus", href: `${REACH}/emergency-aid` }],
      eff: "We'll ask whether there is an emergency fund or completion grant you can apply for." });
  }
  if (hold === "transcript" || hold === "both") add({ key: "transcript", office: "registrar",
    title: "Your transcript is on hold. Part of it may have to be released.",
    why: "Federal rules say your school must give you a transcript showing the credits from any term where you received federal aid and your charges were paid or are on a payment agreement. It can still hold the terms you haven't paid for.",
    steps: ["Ask the registrar for a transcript of the terms that are paid.", "Ask student accounts whether a payment agreement releases the rest."],
    eff: "We'll ask which terms can be released now and what releases the rest." });
  if (t("collections") === "yes") add({ key: "collections", office: "bursar",
    title: "Your balance went to collections. Ask your school to take it back.",
    why: "Once a balance is with a collection agency, fees can be added to it. Ask whether your school will bring it back if you sign a payment agreement.",
    steps: ["Ask student accounts whether the balance can be recalled from collections with a payment agreement.", "Ask for the amount you owe without collection fees."],
    eff: "We'll ask student accounts whether the balance can be recalled with a payment agreement." });
  if (stopped) add({ key: "stopped", office: "bursar",
    title: "You're not enrolled right now. Ask what it takes to come back.",
    why: "Some colleges forgive part of an old balance when a student returns and finishes. It's worth one question before you assume the whole balance is due.",
    steps: ["Ask your school whether it has a returning-student or balance forgiveness program.", "Ask for the smallest amount that lets you re-enroll."],
    eff: "We'll ask whether your school has a returning-student program and what it takes to re-enroll." });

  /* ---- 6b. money that comes from somewhere else (other_money_and_protections.md) ---- */
  if (also.includes("va")) add({ key: "va", office: "bursar",
    title: "Using VA education benefits? Your school can't penalize you while the VA's payment is on the way.",
    why: "Federal law covers students using the Post-9/11 GI Bill, Veteran Readiness and Employment, Dependents' Educational Assistance and, since August 2026, the Selected Reserve GI Bill. For up to 90 days after your school certifies your enrollment, it may not charge late fees, block your classes or make you borrow because the VA hasn't paid yet. That covers the tuition and fees the VA pays. Housing, meal plans and any share the VA doesn't cover can still be billed.",
    steps: ["Ask your school's VA certifying official what date your enrollment was certified, and whether the VA has paid.",
      "Make sure they have your certificate of eligibility or Statement of Benefits. Without it you aren't protected.",
      "Ask student accounts to take the hold and late fees off the part the VA pays.",
      t("residency") === "out" ? "You pay out-of-state tuition. Public colleges have to charge the in-state rate to most students using these benefits who live in the state. Ask the certifying official." : ""],
    note: "If your school won't follow the rule, the VA takes complaints through its GI Bill School Feedback Tool.",
    links: [{ label: "The VA's page on this rule", href: "https://benefits.va.gov/gibill/fgib/transition_act.asp" }],
    eff: "We'll ask when your enrollment was certified to the VA, and whether the hold covers charges the VA is paying." });
  if (fosterYouth) add({ key: "foster_money", office: "aid",
    title: "Former foster youth can get up to $5,000 a year more for school.",
    why: "States give Education and Training Vouchers to students who were in foster care at 14 or older: up to $5,000 a year, in some states until age 26. Your school doesn't count it against your federal aid. Many states also waive tuition at public colleges. Each state runs its own program and decides.",
    steps: ["Contact your state's child welfare agency and ask for the Education and Training Voucher (ETV) application.", "Ask financial aid whether your state has a tuition waiver for former foster youth.", "Ask whether your school has a contact person for foster youth."],
    links: [{ label: "REACH for foster youth", href: `${MYEFF}/kit/foster` }] });
  if (also.includes("disability")) add({ key: "vr", office: "aid",
    title: "Your state's Vocational Rehabilitation agency may pay part of college.",
    why: "State Vocational Rehabilitation helps students with disabilities when school is part of a job plan it approves. Each state sets its own rules, and it usually pays for what is in the plan it approved, so think of it for next term more than for this balance.",
    steps: ["Find your state's Vocational Rehabilitation agency and apply. It has 60 days to decide whether you're eligible.", "Ask disability services whether your school works with the state agency.",
      "Ask financial aid whether disability costs you pay yourself can be added to your cost of attendance. That can make room for more aid."],
    links: [{ label: "Find your state's agency (U.S. Department of Education)", href: "https://rsa.ed.gov/about/states" }, { label: "Ask for accommodations", href: `${MYEFF}/kit/access` }] });
  if (also.includes("employer")) add({ key: "employer", office: "bursar",
    title: "Your job offers tuition help. Find out how it pays.",
    why: "Your employer's plan decides what it pays, when it pays, and whether it pays your school or pays you back. Get the written policy before you count on it for this balance.",
    steps: ["Ask HR for the written tuition assistance policy: what it covers, when it pays, and whether it pays your school directly.",
      "Ask student accounts for an itemized statement that separates tuition, fees and books from housing and meals. Employers usually need it.",
      "If it's approved, ask student accounts to treat it as money on the way and hold off on late fees."],
    eff: "We'll ask student accounts for an itemized statement that separates tuition and fees from housing and meals." });
  if (t("t_private") === "approved") add({ key: "private_loan", office: "aid",
    title: "Before you take the private loan, check two things.",
    why: "Private loans don't have the repayment protections federal loans have, and a cosigner is fully responsible for the debt too.",
    steps: ["Ask financial aid to go over every federal, state and school option with you first. Schools have to do that when a student asks.",
      "If you go ahead, you can cancel at no cost until midnight of the third business day after you get the final loan papers."],
    eff: "We'll ask financial aid to go over your federal, state and school options before you borrow privately." });

  /* ---- 7. help outside her school: small, and mostly decided by the school ---- */
  {
    const steps: string[] = [];
    const links: { label: string; href: string }[] = [];
    const low = typed.toLowerCase();
    if (isUncfMember(low)) steps.push("Your college is a UNCF member. Ask financial aid whether it has UNCF Emergency Student Aid this term. It can cover up to $2,500 of an unpaid balance. Your school chooses who gets it, and students can't apply to UNCF directly.");
    const lastMileOk = !cantFafsa || t("fafsa_why") === "intl";
    if (lastMileOk && (level === "y3" || level === "y4" || finishing) && LAST_MILE_MAJOR.test(t("major"))) {
      steps.push(`Last Mile Education Fund helps juniors and seniors in computing, engineering, math and a few other majors with unpaid tuition.${cantFafsa ? " Students on an F-1 visa can apply, for smaller amounts, with a Social Security number or an ITIN." : " It expects you to accept your federal loans first."} ${todayYmd && todayYmd < "2027-01-04" ? "Its application reopens January 4, 2027." : "Check its site to see whether applications are open."}`);
      links.push({ label: "Last Mile Education Fund", href: "https://www.lastmile-ed.org" });
    }
    if (state === "GA" && (level === "y3" || level === "y4" || finishing)) steps.push("Georgia has a College Completion Grant of up to $2,500 for students who have finished most of their program. Your school decides. Ask financial aid whether you qualify.");
    if (state === "MO" && (level === "y3" || level === "y4" || finishing)) steps.push("Missouri has a Finish Line program for students close to graduating. Your school picks the students. Ask financial aid about it.");
    const throughSchool = isUncfMember(low) || ((state === "GA" || state === "MO") && (level === "y3" || level === "y4" || finishing));
    if (steps.length) add({ key: "outside", office: "aid",
      title: "Help outside your school that fits you.",
      why: "Programs outside your school are small, usually $500 to $2,500, and most are decided by your own school. An application isn't an award, so keep the steps above moving.",
      steps, links,
      eff: throughSchool ? "We'll ask financial aid which of these your school takes part in this term." : undefined });
  }

  /* ---- the money picture: what she gets, what she's charged, and the gap ---- */
  const src = arr("m_sources").filter((x) => x !== "none");
  const LINES: [string, string, string][] = [["pell", "m_pell", "Pell Grant"], ["state", "m_state", "State grant"], ["school", "m_school", "Scholarships and grants from your school"],
    ["outside", "m_outside", "Outside scholarships"], ["loans", "m_loans", "Federal loans in your name"], ["plus", "m_plus", "Parent PLUS loan"], ["private", "m_private", "Private loan"],
    ["family", "m_family", "Family, or what you pay yourself"], ["benefits", "m_benefits", "Military, VA, job or other program"]];
  /* A Parent PLUS loan she ticked but told us was denied or never applied for isn't money she has (a common slip). */
  const plusNotReal = src.includes("plus") && ["denied", "not_applied", "wont", "cant", "unknown"].includes(plus);
  const lines: MoneyLine[] = LINES.filter(([k]) => src.includes(k) && !(k === "plus" && plusNotReal)).map(([k, f, label]) => ({ key: k, label, amount: num(a[f]) || null }));
  const total = lines.reduce((n, l) => n + (l.amount || 0), 0);
  const complete = lines.length > 0 && lines.every((l) => l.amount != null);
  if (src.includes("workstudy")) lines.push({ key: "workstudy", label: "Work-study (paid to you as a paycheck, not taken off your bill)", amount: null });
  const period = t("m_period") === "term" ? "term" : t("m_period") === "year" ? "year" : null;
  const typedCharges = num(a.m_charges) || null;
  /* The same number for "what your school charges" and "what you owe" almost always means the balance was typed twice. */
  const sameAsBalance = typedCharges != null && bal > 0 && Math.abs(typedCharges - bal) < 1 && total > 0;
  const charges = sameAsBalance ? null : typedCharges;
  const gap = charges != null && complete ? charges - total : null;
  const per = period === "term" ? "a term" : period === "year" ? "a year" : "";
  const loanLimit = cantFafsa || !yr ? null : onOwnFafsa || (plusDenied && t("plus_unsub") === "yes") ? YEAR.independent[yr] : YEAR.dependent[yr];
  const fedLoans = num(a.m_loans);
  /* No loan room is shown while federal loans can't be paid at all, or when she told us she's at her limit. */
  const loansBlocked = (sap && t("t_sap") !== "approved") || stop.includes("loan_limit") || stop.includes("half_time") || stop.includes("default");
  const loanRoom = !loansBlocked && loanLimit != null && period === "year" && src.includes("loans") && fedLoans > 0 && fedLoans < loanLimit ? loanLimit - fedLoans : null;
  const magic = t("t_magic") === "yes" ? num(a.magic_amount) : 0;
  const away = magic && bal > magic ? bal - magic : null;
  const waitingMoney = pending ? num(a.m_pending) : 0;
  const notes: string[] = [];
  if (gap != null && gap > 0) {
    notes.push(`Your school charges about ${usd(charges!)} ${per}. The money you listed adds up to about ${usd(total)}. That leaves about ${usd(gap)} ${per}.`);
    notes.push(`That gap comes back every ${period === "year" ? "year" : "term"} unless something changes, so the steps below matter more than a one-time payment.`);
  } else if (gap != null) notes.push(`The money you listed covers what your school charges ${per}. So this balance is probably from something specific: an earlier term, a fee, or aid that hasn't posted yet.`);
  else if (sameAsBalance) notes.push("You gave the same number for what your school charges and for what you owe. To see your gap we need the full charge before any aid. It's on your account statement or your aid offer.");
  else if (lines.length && !complete) notes.push("You ticked money we don't have an amount for yet. A screenshot of your aid offer in your documents fills that in.");
  if (plusNotReal) notes.push("You ticked a Parent PLUS loan, but told us it wasn't approved. We left it out of the total.");
  if (waitingMoney > 0) notes.push(`About ${usd(waitingMoney)} of your aid shows as pending or anticipated. That money hasn't been paid in yet.${bal > 0 && waitingMoney >= bal && (gap == null || gap <= 0) ? " If all of it pays in, it would about cover what you owe now." : ""} Ask financial aid what it's waiting on.`);
  if (away != null) notes.push(`Your school lets you register at ${usd(magic)} or less. You're about ${usd(away)} away.`);
  const roomCaveat = "It can be less if you aren't full time all year, if you're near the lifetime limit, or if your aid already reaches your school's cost of attendance.";
  if (loanRoom != null && loanRoom >= 200) notes.push(`The federal loan limit for your year is ${usd(loanLimit!)}. You listed ${usd(fedLoans)}, so you may have up to about ${usd(loanRoom)} left this year. ${roomCaveat}`);
  else if (!loansBlocked && loanLimit != null && period === "term" && src.includes("loans")) notes.push(`The federal loan limit for your year is ${usd(loanLimit)} for the whole school year. If your loans for the year add up to less, ask financial aid about the rest.`);

  if (loanRoom != null && loanRoom >= 200 && !loansOffered) {
    const at = routes.findIndex((r) => ["override", "override_wait", "pj", "pj_wait", "r2t4", "old_same_year", "old_prior_year", "old_term", "big", "magic", "plan", "plan_lower", "plan_on", "deferral", "latefee", "efund", "efund_wait", "transcript", "collections", "stopped", "outside"].includes(r.key));
    const room: ScreenRoute = { key: "loan_room", office: "aid",
      title: `You may have up to about ${usd(loanRoom)} of federal loan left this year.`,
      why: `The federal limit for your year in school is ${usd(loanLimit!)}. You told us you have ${usd(fedLoans)} so far. ${roomCaveat} Your school has the exact number.`,
      steps: ["Ask financial aid for the exact amount you can still borrow this year, and when it would pay in."],
      eff: "We'll ask financial aid how much federal loan you have left this year." };
    if (at < 0) routes.push(room); else routes.splice(at, 0, room);
  }

  /* ---- 8. what else is open ----
     Shayna, 31 Dec 2026: "if students doesnt allow us to contact the school we can give them the plan but theres nothing else i
     can do ... from that point u can also rec the trasnfer fee and we will pay"; "whenver they havent tried anything tell them to
     try even if theiir paretns wont apply"; "also direct them to sallie mae and also patner orgs like last mile fund".
     Private loans: the CFPB says most need a co-signer, federal loans come first, and the school signs off on the amount
     (other_money_and_protections.md, 10). Whether an old balance can be paid that way is up to the lender and the school, so she
     asks before she applies. The transfer fee is EFF Transfer Fee Assistance, the published program: up to $100. */
  const doors: Door[] = [];
  if (!noLoans && dependentUndergrad && parentsInPicture && ["not_applied", "wont", "unknown"].includes(plus)) doors.push({ key: "parent", onlyNo: true,
    title: "Ask a parent to apply, even if they expect a no.",
    text: `${stop.includes("default") ? "Do this once your default is fixed. " : ""}Applying for the federal Parent PLUS loan is free, and it includes a credit check. If they're denied because of credit, your school may be able to lend you up to ${usd(yr ? extra : YEAR.extraEarly)} more in your own name. If they're approved, they still choose whether to take it.`,
    link: { label: "What a denial can open", href: `${REACH}/aid-moves#plus-denied` } });
  if (!cantFafsa && !noLoans && !["approved", "denied", "dont_want"].includes(t("t_private"))) doors.push({ key: "private",
    title: "A private loan, if you need something faster.",
    text: `Use your federal loans first. Sallie Mae is one private lender, and it helps to compare it with one or two others. Most students need a cosigner, and EFF can't cosign.${t("t_private") === "no_cosigner" ? " You told us you don't have one yet, so here is how to ask." : ""}`,
    steps: ["Before you apply, ask financial aid if your school would approve a private loan for this balance.",
      "Ask someone with steady income and good credit: a parent, grandparent, aunt, uncle or mentor.",
      "Show them your plan and how close you are to finishing. A cosigner owes the loan too, so be open about that."],
    link: { label: "Sallie Mae", href: "https://www.salliemae.com" } });
  doors.push({ key: "partners",
    title: "Groups that help college students.",
    text: `Some help with unpaid tuition. Last Mile Education Fund does, for juniors and seniors in computing, engineering, math and a few other majors.${todayYmd && todayYmd < "2027-01-04" ? " It reopens January 4, 2027." : ""} Others help with coaching, jobs, food or housing.`,
    link: { label: "See every group", href: `${REACH}/organizations` } });
  doors.push({ key: "scholarships",
    title: "Scholarships that fit you.",
    text: "Answer a few questions and REACH shows the ones you match. Most pay for a coming term, so keep working your steps too.",
    link: { label: "Find my matches", href: `${REACH}/scholarships/match` } });
  if (undergrad) doors.push({ key: "transfer", onlyNo: !(big || stopped),
    title: "A school that costs less, if this one stays too expensive.",
    text: "EFF can pay your transfer application fee, up to $100.",
    steps: ["Ask the new school for a fee waiver first. Many give one to transfer students.", "Ask your school now if it will send your transcript while you owe.", "No waiver? Ask EFF for the fee."],
    link: { label: "EFF Transfer Fee Assistance", href: `${REACH}/apply/transfer-fee` } });

  const money: Money = { asked: arr("m_sources").length > 0, period, charges, lines, total, complete, gap, balance: bal || null, loanLimit, loanRoom, away, notes };
  return { routes, money, safety, needs, soon, big, keys: routes.map((r) => r.key), doors };
}

/* The automatic answer as plain text, for her email and for National. The page shows the same routes as cards. */
export function routesText(r: Screened, opts: { max?: number } = {}): string[] {
  const max = opts.max ?? 3;
  const out: string[] = [];
  r.money.notes.slice(0, 2).forEach((n) => out.push(n));
  r.routes.slice(0, max).forEach((x, i) => out.push(`${i + 1}. ${x.title}\n${x.steps[0] || ""}`.trim()));
  if (r.routes.length > max) out.push(`There ${r.routes.length - max === 1 ? "is 1 more step" : `are ${r.routes.length - max} more steps`} for you in your screening.`);
  return out;
}

/* The doors as plain text. A student who told EFF not to contact her school gets all of them. */
export function doorsText(r: Screened, saidNo: boolean): string[] {
  return r.doors.filter((d) => saidNo || !d.onlyNo).map((d, i) => `${i + 1}. ${d.title} ${d.text}${d.steps?.length ? ` ${d.steps.join(" ")}` : ""} ${d.link.href}`);
}
