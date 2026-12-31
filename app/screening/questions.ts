/* REACH Balance Screening: every question, in one place. The same file lives in the REACH repo
   (app/screening/questions.ts); keep them identical. Keys are stored in eff_bal_cases (pre / full_answers),
   so never rename a key once students have answered. From reports/Student balance screening playbook.md.

   29 Dec 2026 (Shayna: "we need to ask them as many questions as possible ... what resources have you tried? And if
   you haven't tried these resources, we'll reach out"; "we do not have the time to read everybody's story"): the full
   screening is tick boxes. The long story boxes are gone (one optional box is left), and "What you've tried" asks
   about each door one by one, so MyEFF can write her answer and EFF's email to her school from the ticks alone.
   The questions we stopped asking are in RETIRED, so older screenings still read properly in National.

   Same evening (Shayna: "they need to include all the money they currently get so we can see the deficiency"): "Your aid"
   became "Your money". She ticks every source of money and types the amounts she knows, and the routes file
   (screening-routes.ts) works out the gap from them. */

export type Opt = { v: string; l: string };
export type Q = { key: string; label: string; help?: string; kind: "one" | "many" | "text" | "long" | "money" | "date" | "number" | "school"; opts?: Opt[]; show?: (a: Record<string, unknown>) => boolean };

const has = (a: Record<string, unknown>, k: string, ...vals: string[]) => (Array.isArray(a[k]) ? (a[k] as string[]) : []).some((x) => vals.includes(x));
const SKIP = "Skip it if you don't know.";
/* True once she has ticked any real source of money (so the amount boxes have something to ask about). */
const gets = (a: Record<string, unknown>) => (Array.isArray(a.m_sources) ? (a.m_sources as string[]) : []).some((x) => x !== "none" && x !== "workstudy");

export const PRE: Q[] = [
  { key: "school", label: "Your college", kind: "school" },
  { key: "where", label: "Where are you right now?", kind: "one", opts: [
    { v: "enrolled", l: "Enrolled this term" }, { v: "blocked_next", l: "Registered for next term, but blocked" },
    { v: "cant_register", l: "I can't register for next term" }, { v: "stopped_out", l: "Not enrolled right now (stopped out)" },
    { v: "finishing", l: "Finishing in my last 1–2 terms" }] },
  { key: "level", label: "Your year", kind: "one", opts: [
    { v: "y1", l: "First year" }, { v: "y2", l: "Second year" }, { v: "y3", l: "Third year" }, { v: "y4", l: "Fourth year or more" }, { v: "grad", l: "Graduate school" }] },
  { key: "balance", label: "How much do you owe? (your best number)", help: "Leave it blank if you don't know. That's okay.", kind: "money" },
  { key: "term", label: "Which term is the balance from?", kind: "one", opts: [
    { v: "this", l: "This term" }, { v: "earlier", l: "An earlier term" }, { v: "both", l: "Both" }, { v: "unknown", l: "I don't know" }] },
  { key: "for", label: "What is the balance for? (pick all)", kind: "many", opts: [
    { v: "tuition", l: "Tuition and fees" }, { v: "housing", l: "Housing or meal plan" }, { v: "fines", l: "Fines or late fees" },
    { v: "aid_back", l: "Aid taken back after I withdrew or dropped a class" }, { v: "books", l: "Books or other charges" }, { v: "unknown", l: "I don't know" }] },
  { key: "hold", label: "Do you have a hold?", kind: "one", opts: [
    { v: "registration", l: "Yes, it stops me registering" }, { v: "transcript", l: "Yes, it stops my transcript or diploma" },
    { v: "both", l: "Both" }, { v: "none", l: "No hold" }, { v: "unknown", l: "I don't know" }] },
  { key: "deadline", label: "When is your payment, drop or purge deadline?", kind: "one", opts: [
    { v: "gone", l: "I've already been dropped from my classes" }, { v: "7", l: "7 days or less" }, { v: "21", l: "8 to 21 days" },
    { v: "later", l: "More than 21 days" }, { v: "none", l: "No deadline, or I don't know" }] },
  { key: "fafsa", label: "Did you file the FAFSA for this school year?", kind: "one", opts: [
    { v: "yes", l: "Yes" }, { v: "no", l: "No" }, { v: "not_eligible", l: "I can't file it" }, { v: "unknown", l: "I don't know" }] },
  /* Kept light on purpose: we never ask for or store an immigration status, a document or a number. "Another reason"
     is enough to give the right answer (research_notes/Screening routes 2026-12/international_undocumented.md, D14). */
  { key: "fafsa_why", label: "What's the reason? (pick the closest)", help: "We only ask so the answer fits you. We don't ask for papers or numbers.", kind: "one", show: (a) => a.fafsa === "not_eligible", opts: [
    { v: "intl", l: "I'm an international student on a visa" }, { v: "parent", l: "My parent doesn't have a Social Security number" },
    { v: "other", l: "Another reason" }, { v: "unsure", l: "I'm not sure whether I can" }] },
  { key: "fafsa_who", label: "Who is on your FAFSA?", kind: "one", show: (a) => a.fafsa === "yes", opts: [
    { v: "parents", l: "My parents" }, { v: "me", l: "Just me (independent)" }, { v: "cant", l: "I can't reach my parents, or it isn't safe to involve them" },
    { v: "refuse", l: "My parents won't give their information" }] },
  { key: "aid", label: "What does your financial aid look like?", kind: "one", opts: [
    { v: "all_paid", l: "It's all paid in" }, { v: "pending", l: "Some shows as pending or anticipated" },
    { v: "docs_asked", l: "The school asked me for documents" }, { v: "suspended", l: "My aid was suspended (grades or pace)" },
    { v: "none", l: "I don't get aid" }, { v: "unknown", l: "I don't know" }] },
  { key: "loans", label: "Federal student loans", kind: "one", opts: [
    { v: "all", l: "I accepted everything offered" }, { v: "some_declined", l: "I declined or didn't accept some" },
    { v: "none_offered", l: "None were offered" }, { v: "no_loans", l: "I don't want loans" }] },
  { key: "plan", label: "Payment plan", kind: "one", opts: [
    { v: "on", l: "I'm on one" }, { v: "tried", l: "I tried, but couldn't afford it" }, { v: "not_offered", l: "My school doesn't offer one" }, { v: "didnt_know", l: "I didn't know about it" }] },
  { key: "changed", label: "Did anything change this year? (pick all)", kind: "many", opts: [
    { v: "job", l: "I lost my job or hours" }, { v: "income", l: "My family's income dropped" }, { v: "divorce", l: "Divorce or separation" },
    { v: "death", l: "A death in the family" }, { v: "medical", l: "Medical bills" }, { v: "housing", l: "I lost my housing" },
    { v: "plus_denied", l: "A Parent PLUS loan was denied" }, { v: "surprise", l: "A surprise charge on my bill" },
    { v: "aid_down", l: "My aid went down" }, { v: "nothing", l: "Nothing changed" }] },
  { key: "today", label: "Is anything else going on today? (pick all)", help: "A screening works on your school balance. For food, housing or a shutoff, we'll point you to help right away.", kind: "many", opts: [
    { v: "housing", l: "I'm losing my housing" }, { v: "food", l: "I don't have food" }, { v: "utilities", l: "My utilities are being shut off" },
    { v: "safety", l: "I don't feel safe" }, { v: "none", l: "None of these" }] },
];

/* The five answers most "have you tried it" questions share. */
const ASKED: Opt[] = [
  { v: "no", l: "No, I haven't asked" }, { v: "waiting", l: "Yes, and I'm waiting to hear" },
  { v: "approved", l: "Yes, and they said yes" }, { v: "denied", l: "Yes, and they said no" }, { v: "didnt_know", l: "I didn't know I could" }];

export const FULL: { title: string; qs: Q[] }[] = [
  { title: "About you", qs: [
    { key: "name", label: "Your full legal name", kind: "text" },
    { key: "preferred", label: "What should we call you?", kind: "text" },
    { key: "phone", label: "Phone number", kind: "text" },
    { key: "id_last4", label: "Last 4 of your student ID (optional)", help: "Only the last 4. Never your Social Security number.", kind: "text" },
  ] },
  { title: "Your school", qs: [
    { key: "credits_done", label: "Credits you've finished (about)", kind: "number" },
    { key: "credits_needed", label: "Credits you need to graduate (about)", kind: "number" },
    { key: "grad_term", label: "When do you expect to graduate?", kind: "text", help: "For example: Spring 2028" },
    { key: "enroll_next", label: "How many classes next term?", kind: "one", opts: [
      { v: "full", l: "Full time" }, { v: "three_quarter", l: "Three-quarter time" }, { v: "half", l: "Half time" }, { v: "less", l: "Less than half time" }, { v: "none", l: "I'm not registered" }] },
    { key: "housing_now", label: "Where do you live?", kind: "one", opts: [
      { v: "on", l: "On campus" }, { v: "off", l: "Off campus" }, { v: "parents", l: "With my parents or family" }, { v: "unstable", l: "I don't have stable housing" }] },
    { key: "major", label: "Your major (or what you're studying)", kind: "text" },
    { key: "visa", label: "Which student visa?", kind: "one", show: (a) => a.fafsa_why === "intl", opts: [
      { v: "f1", l: "F-1" }, { v: "j1", l: "J-1" }, { v: "unknown", l: "Another one, or I'm not sure" }] },
    { key: "intl_year", label: "Have you finished one full school year in the U.S. as a student?", kind: "one", show: (a) => a.fafsa_why === "intl", opts: [
      { v: "yes", l: "Yes" }, { v: "no", l: "Not yet" }] },
    { key: "hs_here", label: "Did you go to high school in the same state as your college?", help: "Some states have their own aid for students who finished high school there.", kind: "one", show: (a) => a.fafsa_why === "other", opts: [
      { v: "yes", l: "Yes, for about three years or more" }, { v: "some", l: "Yes, but for less time" }, { v: "no", l: "No" }] },
    { key: "residency", label: "What tuition rate do you pay?", kind: "one", opts: [
      { v: "in", l: "In-state" }, { v: "out", l: "Out-of-state" }, { v: "private", l: "My school is private (one rate)" }, { v: "unknown", l: "I don't know" }] },
    { key: "also", label: "Is any of this true for you? (pick all)", help: "Each one can open a different kind of help.", kind: "many", opts: [
      { v: "va", l: "I use military or VA education benefits" }, { v: "foster", l: "I was in foster care at 13 or older" },
      { v: "homeless", l: "I'm on my own, without stable housing" }, { v: "parent", l: "I'm raising a child" },
      { v: "disability", l: "I have a disability" }, { v: "employer", l: "My job offers tuition help" }, { v: "none", l: "None of these" }] },
  ] },
  { title: "Your balance", qs: [
    { key: "deadline_on", label: "The exact deadline date (if you know it)", kind: "date" },
    { key: "old_when", label: "The older part of your balance: when is it from?", kind: "one", show: (a) => a.term === "earlier" || a.term === "both", opts: [
      { v: "this_year", l: "Earlier this school year (like fall)" }, { v: "before", l: "A school year before this one" }, { v: "unknown", l: "I don't know" }] },
    { key: "t_magic", label: "Do you know the exact balance that lets you register?", help: "Many schools let you register while you still owe a small amount.", kind: "one", opts: [
      { v: "yes", l: "Yes, they told me" }, { v: "no", l: "No" }] },
    { key: "magic_amount", label: "What balance did they say you need to get down to?", kind: "money", show: (a) => a.t_magic === "yes" },
    { key: "collections", label: "Has the balance gone to a collection agency or the state?", kind: "one", opts: [{ v: "yes", l: "Yes" }, { v: "no", l: "No" }, { v: "unknown", l: "I don't know" }] },
    { key: "aid_paid_term", label: "Did federal aid (Pell or loans) pay any of the term that has the hold?", kind: "one", opts: [{ v: "yes", l: "Yes" }, { v: "no", l: "No" }, { v: "unknown", l: "I don't know" }] },
    { key: "charges", label: "What's on your account? (optional)", help: "Paste it from your student account, or skip this and add a screenshot in the documents step.", kind: "long" },
  ] },
  { title: "Your money", qs: [
    { key: "m_sources", label: "What money do you get for school this year? (pick all)", help: "Tick everything, even small amounts. This is how we see what's missing.", kind: "many", opts: [
      { v: "pell", l: "Pell Grant" }, { v: "state", l: "State grant" }, { v: "school", l: "Scholarship or grant from my school" },
      { v: "outside", l: "Outside scholarship" }, { v: "loans", l: "Federal student loans in my name" }, { v: "plus", l: "Parent PLUS loan" },
      { v: "private", l: "Private loan" }, { v: "workstudy", l: "Work-study" }, { v: "family", l: "Family help, or what I pay myself" },
      { v: "benefits", l: "Military or VA benefits, my job, or another program" }, { v: "none", l: "Nothing right now" }] },
    { key: "m_period", label: "The amounts you type next are for:", help: "Your award letter shows a whole year. Your account statement shows one term. Either works.", kind: "one", show: (a) => gets(a), opts: [
      { v: "term", l: "One term" }, { v: "year", l: "The whole school year" }] },
    { key: "m_pell", label: "Pell Grant: how much?", help: SKIP, kind: "money", show: (a) => has(a, "m_sources", "pell") },
    { key: "m_state", label: "State grant: how much?", help: SKIP, kind: "money", show: (a) => has(a, "m_sources", "state") },
    { key: "m_school", label: "Scholarships or grants from your school: how much?", help: SKIP, kind: "money", show: (a) => has(a, "m_sources", "school") },
    { key: "m_outside", label: "Outside scholarships: how much?", help: SKIP, kind: "money", show: (a) => has(a, "m_sources", "outside") },
    { key: "m_loans", label: "Federal student loans in your name: how much?", help: SKIP, kind: "money", show: (a) => has(a, "m_sources", "loans") },
    { key: "m_plus", label: "Parent PLUS loan: how much?", help: SKIP, kind: "money", show: (a) => has(a, "m_sources", "plus") },
    { key: "m_private", label: "Private loan: how much?", help: SKIP, kind: "money", show: (a) => has(a, "m_sources", "private") },
    { key: "m_family", label: "Family help, or what you pay yourself: how much?", help: SKIP, kind: "money", show: (a) => has(a, "m_sources", "family") },
    { key: "m_benefits", label: "Military, VA, job or other program: how much?", help: SKIP, kind: "money", show: (a) => has(a, "m_sources", "benefits") },
    { key: "m_charges", label: "About how much does your school charge you for that same time?", help: "The full charge before any aid: tuition and fees, plus housing and meals only if they're on your school bill. Not what you owe now. A guess is okay.", kind: "money" },
    { key: "m_pending", label: "How much of that money still shows as pending, anticipated or estimated? (about)", help: SKIP, kind: "money", show: (a) => a.aid === "pending" && gets(a) },
    { key: "plus", label: "Parent PLUS loan", help: "A federal loan a parent takes out for you.", kind: "one", opts: [
      { v: "not_applied", l: "My parent didn't apply" }, { v: "approved", l: "Approved" }, { v: "denied", l: "Denied because of credit" },
      { v: "wont", l: "My parent won't apply" }, { v: "cant", l: "My parent can't apply" }, { v: "capped", l: "Approved, but for less than I need" },
      { v: "unknown", l: "I've never heard of it" }, { v: "na", l: "Doesn't apply to me" }] },
    { key: "plus_unsub", label: "After the Parent PLUS denial, did you get more loan in your own name?", help: "A denial can open extra unsubsidized loan for the student.", kind: "one",
      show: (a) => a.plus === "denied" || has(a, "changed", "plus_denied"), opts: [
      { v: "yes", l: "Yes, I got it" }, { v: "no", l: "No" }, { v: "didnt_know", l: "I didn't know I could" }] },
    { key: "aid_requests", label: "Is your aid office waiting on anything from you? (pick all)", kind: "many", opts: [
      { v: "verification", l: "Documents (verification)" }, { v: "sap", l: "A grades/pace (SAP) appeal" }, { v: "other", l: "Something else" }, { v: "none", l: "No" }] },
    { key: "aid_stop", label: "Has your school or StudentAid.gov told you any of these? (pick all)", help: "Each one has its own way back.", kind: "many", show: (a) => a.fafsa !== "not_eligible", opts: [
      { v: "pell_used", l: "I've used up my Pell Grant, or I'm close" }, { v: "loan_limit", l: "I've reached my federal loan limit" },
      { v: "default", l: "I have a federal student loan in default, or I owe a grant back" }, { v: "half_time", l: "I'm enrolled less than half time" },
      { v: "loan_steps", l: "I still need to sign my loan papers or do loan counseling" }, { v: "credits_down", l: "I dropped classes this year and my aid went down" },
      { v: "none", l: "None of these" }] },
    { key: "sai", label: "Your Student Aid Index (SAI), if you know it (optional)", help: "It's on your FAFSA Submission Summary. Skip it if you don't know.", kind: "text", show: (a) => a.fafsa === "yes" },
  ] },
  { title: "What you've tried", qs: [
    { key: "talked", label: "Who at your school have you talked to about this? (pick all)", kind: "many", opts: [
      { v: "aid", l: "Financial aid" }, { v: "bursar", l: "Bursar or student accounts" }, { v: "dean", l: "Dean of students" },
      { v: "advisor", l: "My academic advisor" }, { v: "nobody", l: "Nobody yet" }] },
    { key: "t_pj", label: "Have you asked financial aid to look at your aid again because your money changed?", help: "Schools call it a special circumstances review, or professional judgment.", kind: "one",
      show: (a) => has(a, "changed", "job", "income", "divorce", "death", "medical"), opts: ASKED },
    { key: "t_sap", label: "Have you filed a SAP appeal?", help: "That's the appeal to get aid back after grades or pace.", kind: "one",
      show: (a) => a.aid === "suspended" || has(a, "aid_requests", "sap"), opts: ASKED.filter((o) => o.v !== "didnt_know") },
    { key: "t_override", label: "Have you asked financial aid for a dependency override?", help: "It lets you file the FAFSA without a parent when you can't safely involve them.", kind: "one",
      show: (a) => a.fafsa_who === "cant", opts: ASKED },
    { key: "t_efund", label: "Have you asked for your school's emergency fund or a completion grant?", kind: "one", opts: [
      { v: "no", l: "No, I haven't asked" }, { v: "waiting", l: "Yes, and I'm waiting to hear" }, { v: "got", l: "Yes, and I got some help" },
      { v: "denied", l: "Yes, and they said no" }, { v: "didnt_know", l: "I didn't know my school had one" }] },
    { key: "t_deferral", label: "Have you asked for more time on your hold or due date?", kind: "one", opts: [
      { v: "no", l: "No, I haven't asked" }, { v: "got", l: "Yes, and they gave me more time" }, { v: "denied", l: "Yes, and they said no" }, { v: "didnt_know", l: "I didn't know I could" }] },
    { key: "t_latefee", label: "Do you have late fees on your account?", kind: "one", opts: [
      { v: "none", l: "No late fees" }, { v: "no", l: "Yes, and I haven't asked about them" },
      { v: "waived", l: "Yes, and they took them off" }, { v: "denied", l: "Yes, and they wouldn't take them off" }] },
    { key: "t_private", label: "Have you applied for a private student loan?", help: "A loan from a bank or credit union, usually with a cosigner.", kind: "one", opts: [
      { v: "no", l: "No" }, { v: "approved", l: "Yes, approved" }, { v: "denied", l: "Yes, denied" },
      { v: "no_cosigner", l: "I don't have anyone to cosign" }, { v: "dont_want", l: "I don't want one" }] },
  ] },
  { title: "Anything else", qs: [
    { key: "story", label: "Anything else you want us to know? (optional)", help: "You don't have to write anything. Your answers above are enough.", kind: "long" },
  ] },
];

/* Questions the screening no longer asks (29 Dec 2026). National still shows the answers on older screenings. */
export const RETIRED: { title: string; qs: Q[] }[] = [
  { title: "From the older screening", qs: [
    { key: "pell", label: "Do you get the Pell Grant?", kind: "one", opts: [{ v: "yes", l: "Yes" }, { v: "no", l: "No" }, { v: "unknown", l: "I don't know" }] },
    { key: "scholarships", label: "Outside or school scholarships this year (total, if any)", kind: "money" },
    { key: "aid_lines", label: "Your aid this year (optional)", kind: "long" },
    { key: "family_note", label: "Anything about your family situation we should know? (optional)", kind: "long" },
    { key: "hardship", label: "What changed, and when? What proof do you have?", kind: "long" },
    { key: "tried", label: "What have you already done? (pick all)", kind: "many", opts: [
      { v: "aid_office", l: "Talked to financial aid" }, { v: "bursar", l: "Talked to the bursar / business office" },
      { v: "emergency_fund", l: "Applied to my campus emergency fund" }, { v: "payment_plan", l: "Asked about a payment plan" },
      { v: "appeal", l: "Filed an appeal" }, { v: "loans", l: "Asked about more loans" }, { v: "scholarships", l: "Applied for scholarships" }, { v: "nothing", l: "Nothing yet" }] },
    { key: "tried_note", label: "What happened when you tried? (who you talked to, what they said, dates)", kind: "long" },
    { key: "help_type", label: "What kind of help do you want? (pick all)", kind: "many", opts: [
      { v: "understand", l: "Help understanding my bill and aid" }, { v: "appeal", l: "Help writing an appeal or email" },
      { v: "mentor", l: "Someone to walk me through it" }, { v: "money", l: "Help finding aid I may be missing at my school" }, { v: "unknown", l: "I'm not sure" }] },
    { key: "needs", label: "Do you need help with anything else? (pick all)", kind: "many", opts: [
      { v: "housing", l: "Housing" }, { v: "food", l: "Food" }, { v: "childcare", l: "Child care" }, { v: "transport", l: "Transportation" },
      { v: "health", l: "Health" }, { v: "mental", l: "Stress or mental health" }] },
    { key: "release", label: "Have you signed your school's release so EFF can talk to them about your account?", kind: "one", opts: [
      { v: "signed", l: "Yes" }, { v: "not_yet", l: "Not yet" }, { v: "no_form", l: "I don't know how / my school doesn't have one" }] },
  ] },
];

export const DOCS: Opt[] = [
  { v: "statement", l: "Your balance or account statement (a screenshot works)" },
  { v: "hold", l: "The hold screen" },
  { v: "aid_offer", l: "Your financial aid offer (accepted, pending, declined)" },
  { v: "verification", l: "A verification or document request" },
  { v: "sap", l: "A SAP (grades/pace) letter or appeal decision" },
  { v: "plus_denial", l: "A Parent PLUS denial" },
  { v: "plan_terms", l: "Payment plan terms" },
  { v: "hardship", l: "Proof of what happened (job letter, bills, notices)" },
  { v: "enrollment", l: "Your schedule or enrollment for next term" },
  { v: "other", l: "Anything else" },
];

export type Route = "urgent" | "review" | "self" | "campus";
export const ROUTE_LABEL: Record<Route, string> = { urgent: "Urgent today", review: "Full screening", self: "Try these first", campus: "Ask your campus first" };

/* The routes from the playbook: the most urgent one wins. Since 29 Dec 2026 a screening is about the school balance
   only (Shayna: "we only screen balances not rent"), so food, housing and a shutoff get REACH Emergency links by
   themselves and no longer make a screening urgent. A deadline does, and so does "I don't feel safe". */
export function routeFor(a: Record<string, unknown>): Route {
  const arr = (k: string) => (Array.isArray(a[k]) ? (a[k] as string[]) : []);
  const today = arr("today"), changed = arr("changed");
  if (a.deadline === "gone" || a.deadline === "7" || today.includes("safety")) return "urgent";
  if (a.where === "blocked_next" || a.where === "cant_register" || a.deadline === "21" || a.aid === "suspended" || a.term === "earlier" || a.term === "both"
    || changed.some((x) => ["job", "income", "divorce", "death", "medical", "housing", "plus_denied"].includes(x))) return "review";
  const bal = Number(a.balance || 0);
  if (a.where === "finishing" && arr("for").includes("tuition") && (!bal || bal <= 2500)) return "campus";
  return a.aid === "pending" || a.loans === "some_declined" || a.loans === "no_loans" || a.fafsa === "no" || a.plan === "didnt_know" || a.deadline === "none" || a.deadline === "later" ? "self" : "review";
}

/* Moves to try, worked out from the answers. Shown to the student after the pre-screen and to National as flags. */
export function movesFor(a: Record<string, unknown>): string[] {
  const arr = (k: string) => (Array.isArray(a[k]) ? (a[k] as string[]) : []);
  const m: string[] = [];
  if (a.fafsa === "no") m.push("File the FAFSA for this school year at StudentAid.gov. It's free, and most aid (and most emergency funds) need it.");
  if (a.aid === "pending") m.push("Ask the financial aid office why your aid is still pending and what's needed to release it. Ask the bursar to hold off on dropping you while it's pending.");
  if (a.aid === "docs_asked") m.push("Send the financial aid office the documents they asked for. Your aid can't pay out until verification is done.");
  if (a.aid === "suspended") m.push("Ask about a SAP appeal and an academic plan. Write what got in the way of your grades and what's different now.");
  if (a.loans === "no_loans") m.push("You don't want loans, so scholarships are your way to pay this. Ask your school which ones are open to you now, and use Match me on REACH to find more. EFF only funds students who have tried every other option first.");
  else if (a.loans === "some_declined") m.push("Accept the federal student loans you were offered first. Ask financial aid to accept them now for this term. If you don't want loans, apply for scholarships. EFF only funds students who have tried every other option first.");
  if (a.plan === "didnt_know" || a.plan === "not_offered") m.push("Ask the bursar or business office for a payment plan, and whether the first payment stops the drop.");
  if (arr("changed").some((x) => ["job", "income", "divorce", "death", "medical"].includes(x)))
    m.push("Ask financial aid for a special circumstances review (professional judgment). Bring proof of what changed. They can recalculate your aid.");
  if (arr("changed").includes("plus_denied")) m.push("A Parent PLUS denial for credit can unlock extra federal unsubsidized loan for you. Bring the denial letter to financial aid and ask.");
  if (a.fafsa_who === "cant") m.push("If you can't safely involve your parents, ask financial aid about a dependency override. A counselor, pastor or social worker letter helps.");
  if (arr("for").includes("aid_back")) m.push("If aid was taken back after you withdrew, ask for a copy of your Return of Title IV calculation and check the dates.");
  if (a.hold === "transcript" || a.hold === "both") m.push("If federal aid paid for that term, ask about the federal rule on releasing transcripts for terms paid with federal aid, or a payment plan that releases it.");
  if (a.where === "finishing") m.push("Ask your school about a completion or retention grant. Many colleges cover small balances for students close to graduating.");
  m.push("Ask the dean of students or basic needs office about the campus emergency fund.");
  return m;
}
