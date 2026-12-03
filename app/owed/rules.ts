/* What You May Be Owed: the questions, the rules and the words.
   Everything here is general information for the 2026-27 award year, from Federal Student Aid's public rules
   (studentaid.gov; the FSA Handbook; 34 CFR 668 and 685). EFF teaches and navigates; the school's financial
   aid office decides. Amounts are "up to": the school sets the real number. Re-check each fall.

   Loan limits (Direct Subsidized + Unsubsidized, per year):
     dependent undergraduate        year 1 $5,500 · year 2 $6,500 · year 3+ $7,500
     independent, or dependent whose parent was DENIED a Parent PLUS loan for credit
                                    year 1 $9,500 · year 2 $10,500 · year 3+ $12,500
     so a denial opens up to $4,000 more in years 1 and 2 and $5,000 more after that.
   A parent who will not apply, or who has only reached the Parent PLUS cap ($20,000 a year, $65,000 per
   student since 1 July 2026), does not open the extra loan. Since 1 July 2026 yearly loan limits are reduced
   for less-than-full-time enrollment. Current-year federal aid may pay at most $200 of a prior-year balance. */

export type Ans = {
  level?: "y1" | "y2" | "y3" | "y4" | "grad";
  enrolled?: "full" | "part" | "out";
  fafsa?: "yes" | "no" | "unsure";
  dep?: "dep" | "ind" | "unsure";
  verify?: "open" | "done" | "no" | "unsure";
  sap?: "ok" | "warning" | "suspended" | "unsure";
  pending?: "yes" | "no" | "unsure";
  loans?: "all" | "some" | "none" | "unsure";
  plus?: "denied" | "approved" | "notyet" | "wont" | "unsure";
  changed?: string[];
  parents?: "yes" | "no";
  term?: "this" | "old" | "both";
  balance?: string;
  line?: string;
  due?: string;
  late?: "yes" | "no";
};

export type Q = {
  key: keyof Ans; q: string; help?: string; multi?: boolean; kind?: "money";
  options?: [string, string][]; show?: (a: Ans) => boolean; optional?: boolean;
};

export const QUESTIONS: Q[] = [
  { key: "level", q: "What year are you in?", options: [["y1", "First year"], ["y2", "Sophomore"], ["y3", "Junior"], ["y4", "Senior"], ["grad", "Graduate school"]] },
  { key: "enrolled", q: "Are you enrolled right now?", options: [["full", "Yes, full time"], ["part", "Yes, part time"], ["out", "No, I had to stop"]] },
  { key: "fafsa", q: "Did you file the FAFSA for this school year?", help: "The Free Application for Federal Student Aid, at studentaid.gov.", options: [["yes", "Yes"], ["no", "No"], ["unsure", "I'm not sure"]] },
  { key: "dep", q: "Did the FAFSA ask for your parents' information?", help: "If it did, the government counts you as a dependent student. Most students under 24 are.", options: [["dep", "Yes, it asked about my parents"], ["ind", "No, only about me"], ["unsure", "I'm not sure"]], show: (a) => a.fafsa !== "no" },
  { key: "verify", q: "Has your school asked you for more documents to finish your aid?", help: "Schools call this verification. It often shows as a to-do item in your portal.", options: [["open", "Yes, and I haven't finished"], ["done", "Yes, and I turned everything in"], ["no", "No"], ["unsure", "I'm not sure"]], show: (a) => a.fafsa !== "no" },
  { key: "sap", q: "Has your school said your grades or credits put your aid at risk?", help: "This is called Satisfactory Academic Progress, or SAP.", options: [["ok", "No"], ["warning", "I got a warning"], ["suspended", "Yes, my aid was suspended"], ["unsure", "I'm not sure"]] },
  { key: "pending", q: "Is any scholarship, grant or loan still pending or missing from your account?", help: "For example, an outside scholarship that hasn't paid the school yet.", options: [["yes", "Yes"], ["no", "No"], ["unsure", "I'm not sure"]] },
  { key: "loans", q: "Have you accepted all the federal loans your school offered you?", options: [["all", "Yes, all of them"], ["some", "Only some"], ["none", "None"], ["unsure", "I don't know"]], show: (a) => a.fafsa !== "no" },
  { key: "plus", q: "Did a parent apply for a Parent PLUS loan this year?", help: "A federal loan a parent takes out for a student. A denial can open more aid in your own name.", options: [["denied", "Yes, and it was denied"], ["approved", "Yes, and it was approved"], ["notyet", "No, they haven't applied"], ["wont", "They won't or can't apply"], ["unsure", "I'm not sure"]], show: (a) => a.dep !== "ind" && a.level !== "grad" },
  { key: "changed", q: "Has anything changed for your family since you filed?", help: "Pick everything that's true.", multi: true, options: [["job", "A job was lost or pay went down"], ["medical", "Big medical or dental bills"], ["death", "A parent or spouse died"], ["split", "A divorce or separation"], ["disaster", "A fire, flood or other disaster"], ["none", "None of these"]] },
  { key: "parents", q: "Are you unable to get your parents' information, or is it unsafe to contact them?", help: "For example abandonment, abuse, or a parent in prison. A parent who simply won't help does not count.", options: [["yes", "Yes"], ["no", "No"]], show: (a) => a.dep !== "ind" && a.level !== "grad" },
  { key: "term", q: "Which term is the balance from?", options: [["this", "This term"], ["old", "An earlier term"], ["both", "Both"]] },
  { key: "balance", q: "About how much do you owe?", kind: "money", help: "A rough number is fine. It stays on this phone." },
  { key: "line", q: "Do you know how much your school lets you owe and still register?", kind: "money", optional: true, help: "Many schools lift a hold once you're under a set amount, not at zero. Leave it blank if you don't know." },
  { key: "late", q: "Is there a late fee on your account?", options: [["yes", "Yes"], ["no", "No, or I don't know"]] },
];

export const usd = (n: number) => "$" + Math.round(n).toLocaleString("en-US");
export const num = (s?: string) => { const n = Number(String(s || "").replace(/[^0-9.]/g, "")); return Number.isFinite(n) ? n : 0; };

const DEP = { y1: 5500, y2: 6500, y3: 7500, y4: 7500, grad: 20500 } as const;
const IND = { y1: 9500, y2: 10500, y3: 12500, y4: 12500, grad: 20500 } as const;
export function yearlyLimit(a: Ans): number { const lv = a.level || "y1"; return a.dep === "ind" ? IND[lv] : DEP[lv]; }
export function plusExtra(a: Ans): number { const lv = a.level || "y1"; return lv === "y1" || lv === "y2" ? 4000 : 5000; }

export type Office = "Financial aid" | "Student accounts (bursar)" | "Both offices" | "You";
export type Move = {
  key: string; title: string; upTo?: number; office: Office; why: string; steps: string[];
  say?: string; words?: string[]; letter?: LetterKey; honest?: string; link?: { href: string; label: string };
};
export type LetterKey = "plus" | "special" | "override" | "pending" | "deferral" | "latefee" | "sap" | "plan";

export function buildMoves(a: Ans): Move[] {
  const m: Move[] = [];
  const bal = num(a.balance), line = num(a.line);
  const undergrad = a.level !== "grad";

  if (a.fafsa === "no" || a.fafsa === "unsure") m.push({
    key: "fafsa", title: a.fafsa === "no" ? "File the FAFSA. It's not too late." : "Check that your FAFSA went through", office: "You",
    why: "Almost every dollar of federal, state and school aid starts with the FAFSA. You can still file for this school year, and aid can pay a balance from a term you already attended.",
    steps: ["File at studentaid.gov. It takes about 30 minutes.", "List your college so it receives your results.", "Then tell financial aid you filed and ask them to build your aid offer."],
    say: "I just filed my FAFSA for this school year. Can you tell me when my aid offer will be ready, and can my balance wait until it is?",
    words: ["FAFSA", "aid offer", "retroactive aid"], link: { href: "https://studentaid.gov/h/apply-for-aid/fafsa", label: "File the FAFSA" },
  });

  if (a.verify === "open") m.push({
    key: "verify", title: "Finish verification so your aid can pay", office: "Financial aid",
    why: "Your school can't release federal aid until verification is done. Aid you already qualify for may just be stuck.",
    steps: ["Open your school portal and find the financial aid to-do list.", "Turn in every document it lists, the same day if you can.", "Ask how long processing takes and ask that your classes be protected while it's processed."],
    say: "I was selected for verification and I'm turning in my documents today. How long will processing take, and can my account be protected from a hold or a drop while it's pending?",
    words: ["verification", "pending aid", "do not drop for non-payment"], letter: "pending",
  });

  if (a.sap === "suspended") m.push({
    key: "sap", title: "Appeal your aid suspension", office: "Financial aid",
    why: "If your aid stopped because of grades or credits, most schools let you appeal when something serious happened: an illness, a death in the family, or another special circumstance. A granted appeal puts you on probation and turns your aid back on.",
    steps: ["Ask for the SAP appeal form and its deadline.", "Explain what happened, what has changed, and your plan to pass your classes.", "Attach proof if you have it, and ask for an academic plan."],
    say: "My financial aid was suspended for Satisfactory Academic Progress. I'd like to file a SAP appeal. What is the deadline, and what documents do you need?",
    words: ["SAP appeal", "special circumstances", "academic plan", "financial aid probation"], letter: "sap",
    link: { href: "https://my.estherfundsfoundation.org/kit#appeal", label: "Write my appeal letter" },
  });
  if (a.sap === "warning") m.push({
    key: "sapwarn", title: "A warning is your signal to act now", office: "Financial aid",
    why: "A warning usually means one more rough term and your aid stops. Ask exactly what you need this term to stay eligible.",
    steps: ["Ask what GPA and how many credits you must finish this term.", "Use tutoring and your advisor now, not at finals."],
    say: "I received a financial aid warning. What GPA and how many completed credits do I need this term to keep my aid?",
    words: ["Satisfactory Academic Progress", "pace", "completion rate"],
  });

  if (a.pending === "yes" || a.pending === "unsure") m.push({
    key: "pending", title: "Make your pending aid count now", office: "Both offices",
    why: "A scholarship or loan that hasn't arrived can often be shown on your account as anticipated aid, so your balance drops and a hold can wait.",
    steps: ["Get proof of the award: a letter or email with the amount and when it will be sent.", "Give it to financial aid and ask them to post it as anticipated aid.", "Ask student accounts to hold your classes until it arrives."],
    say: "I have aid that hasn't posted yet. Here is my award letter. Can you add it to my account as anticipated aid, and place a hold deferral so I'm not dropped while it's on the way?",
    words: ["anticipated aid", "pending aid", "hold deferral"], letter: "pending",
  });

  if (a.fafsa !== "no" && (a.loans === "some" || a.loans === "none" || a.loans === "unsure")) m.push({
    key: "loans", title: "You may have federal loan money you haven't used", office: "Financial aid",
    upTo: a.loans === "none" ? yearlyLimit(a) : undefined,
    why: `Your yearly federal loan limit is up to ${usd(yearlyLimit(a))}${a.enrolled === "part" ? ", lowered for part-time enrollment" : ""}. If you turned some down or never accepted it, you can usually still take it this year.`,
    steps: ["Ask how much Direct Loan eligibility you have left this year.", "Accept only what you need to clear the balance.", "First-time borrowers finish entrance counseling and sign the loan agreement at studentaid.gov."],
    say: "How much Direct Subsidized and Unsubsidized Loan eligibility do I have left for this award year? I'd like to accept enough to cover my balance.",
    words: ["remaining loan eligibility", "Direct Subsidized Loan", "Direct Unsubsidized Loan", "award year"],
    honest: "A loan has to be paid back, so borrow only what keeps you enrolled. But know this: EFF and most emergency funds expect you to use the federal aid you were offered first. Not wanting debt isn't an exception.",
  });

  if (undergrad && a.dep !== "ind") {
    if (a.plus === "denied") m.push({
      key: "plus", title: "Your parent's PLUS denial opens more aid in your name", upTo: plusExtra(a), office: "Financial aid",
      why: `When a parent is denied a Parent PLUS loan because of credit, the student can borrow at the higher independent limit. For you that is up to ${usd(plusExtra(a))} more this year. It isn't automatic. You have to ask.`,
      steps: ["Ask financial aid to confirm the denial is on file. If it isn't, your parent can download the notice at studentaid.gov.", "Ask them to add the additional unsubsidized loan to your award.", "Accept it, then ask student accounts to recalculate your balance."],
      say: "My parent applied for a Parent PLUS Loan and was denied for adverse credit. Please review me for the additional Direct Unsubsidized Loan for dependent students whose parent was denied, and add it to my award.",
      words: ["Parent PLUS denial", "adverse credit", "additional unsubsidized loan", "independent loan limits"], letter: "plus",
      honest: "This is a loan in your name, and interest starts right away. Talk it over with your family first. If your parent appeals or adds an endorser and is approved, this extra amount goes away.",
    });
    else if (a.plus === "notyet" || a.plus === "unsure") m.push({
      key: "plusapply", title: "Ask a parent to apply for a Parent PLUS loan", upTo: plusExtra(a), office: "You",
      why: `Either answer helps. If the loan is approved, it can cover the balance. If it's denied for credit, you can borrow up to ${usd(plusExtra(a))} more in your own name.`,
      steps: ["Your parent applies at studentaid.gov. It takes about 20 minutes and they get an answer right away.", "If it's denied, choose the option for the student to receive additional unsubsidized loans.", "Then tell financial aid and ask them to adjust your award."],
      say: "My parent just applied for a Parent PLUS Loan. If it was denied, can you add the additional unsubsidized loan to my award?",
      words: ["Parent PLUS application", "credit decision", "additional unsubsidized loan"],
      honest: "Applying includes a credit check on your parent. An approved PLUS loan is your parent's debt, not yours.",
      link: { href: "https://studentaid.gov/plus-app/parent/landing", label: "Parent PLUS application" },
    });
    else if (a.plus === "wont") m.push({
      key: "pluswont", title: "A parent who won't apply doesn't open the extra loan", office: "Financial aid",
      why: "The extra loan only comes after a real denial for credit. If your parent can't apply at all, for example they can't be reached, tell financial aid. They can sometimes make an exception with proof.",
      steps: ["Ask your parent once more to apply. A denial helps you.", "If a parent truly can't apply, ask financial aid what proof they accept."],
      say: "My parent is not able to apply for a Parent PLUS Loan. Is there an exceptional circumstance review that would let me receive the additional unsubsidized loan?",
      words: ["exceptional circumstances", "additional unsubsidized loan"],
    });
  }

  const ch = (a.changed || []).filter((c) => c !== "none");
  if (ch.length) m.push({
    key: "special", title: "Ask for a special circumstances review", office: "Financial aid",
    why: "Your FAFSA uses old tax information. If your family's money changed since then, financial aid can use today's numbers. That can raise your grants, not just your loans.",
    steps: ["Ask for the special circumstances form. Some schools call it a professional judgment or income appeal.", "Attach proof: a layoff letter, pay stubs, medical bills, a death certificate or court papers.", "Ask how long the review takes and whether your balance can wait."],
    say: "My family's financial situation has changed since we filed the FAFSA. I'd like to request a special circumstances review, also called professional judgment. What form and documents do you need?",
    words: ["special circumstances", "professional judgment", "income adjustment", "Student Aid Index"], letter: "special",
    honest: a.enrolled === "out" ? "Schools can only do this review for enrolled students, so ask about it as part of coming back." : undefined,
  });

  if (undergrad && a.dep !== "ind" && a.parents === "yes") m.push({
    key: "override", title: "Ask for a dependency override", office: "Financial aid",
    why: "If you can't get your parents' information because of abandonment, abuse or a similar situation, financial aid can treat you as independent. That raises your loan limits and can raise your grants.",
    steps: ["Ask for the unusual circumstances or dependency override form.", "Write a short statement of your situation.", "Get a letter from an adult who knows it: a counselor, teacher, pastor or social worker."],
    say: "I'm unable to provide my parents' information because of my family situation. I'd like to request a dependency override for unusual circumstances. What documentation do you need?",
    words: ["dependency override", "unusual circumstances", "provisionally independent"], letter: "override",
  });

  if (a.term === "old" || a.term === "both") m.push({
    key: "old", title: "Old balances play by a different rule", office: "Student accounts (bursar)",
    why: "This year's federal aid can pay only up to $200 of a balance from an earlier school year. That's why your aid may not have covered it. Old balances usually need a payment plan, a school grant or an appeal.",
    steps: ["Ask exactly which term the balance is from and what it's for.", "Ask for a payment plan on the old balance so you can still register.", "Ask whether the school has a completion grant or balance forgiveness for returning students."],
    say: "Part of my balance is from a prior term. Can I set up a payment plan for it and still register? And does the school have a completion grant or returning-student balance relief I can apply for?",
    words: ["prior-year charges", "past due balance", "completion grant", "re-enrollment"], letter: "plan",
  });

  if (bal > 0) {
    const need = line > 0 ? Math.max(0, bal - line) : 0;
    m.push({
      key: "line", title: line > 0 ? (need > 0 ? `Pay ${usd(need)} and you can register` : "You may already be under the hold line") : "Find your hold line", office: "Student accounts (bursar)",
      why: line > 0
        ? (need > 0 ? `Your school lets you owe ${usd(line)} and still register. You don't have to reach zero. Getting from ${usd(bal)} down to ${usd(line)} takes ${usd(need)}.` : `You said you owe ${usd(bal)} and your school allows ${usd(line)}. Ask why the hold is still there.`)
        : "Many schools lift a registration hold once your balance is under a set amount, or as soon as you sign a payment plan. It's often not zero. One question gets you the number.",
      steps: line > 0 ? ["Confirm the amount with student accounts.", "Ask if signing a payment plan lifts the hold today."] : ["Ask what balance you can carry and still register.", "Ask if signing a payment plan lifts the hold today.", "Come back and type the number in to see what you'd need to pay."],
      say: "What is the maximum balance I can carry and still register for next term? If I enroll in a payment plan today, will the registration hold be lifted?",
      words: ["registration hold", "hold threshold", "payment plan", "financial clearance"], letter: "deferral",
    });
  }

  m.push({
    key: "plan", title: "Ask for a payment plan and a hold deferral", office: "Student accounts (bursar)",
    why: "While financial aid reviews anything above, you need your classes protected. Schools can spread a balance over months and pause a hold when aid is pending.",
    steps: ["Ask for a payment plan and what the first payment would be.", "Ask for a hold deferral while your aid is reviewed.", "Get the answer by email."],
    say: "I'm working with financial aid on my award. Can I enroll in a payment plan, and can you place a temporary hold deferral so my classes are not dropped while this is reviewed? Please confirm by email.",
    words: ["payment plan", "hold deferral", "promissory note", "drop for non-payment"], letter: "deferral",
  });

  if (a.late === "yes") m.push({
    key: "late", title: "Ask to have the late fee removed", office: "Student accounts (bursar)",
    why: "Schools often waive a late fee once, especially when the delay was waiting on aid.",
    steps: ["Ask for a one-time late fee waiver.", "Say the balance was waiting on financial aid, if that's true."],
    say: "I'd like to request a one-time waiver of the late fee on my account. The balance was delayed while my financial aid was being processed.",
    words: ["late fee waiver", "one-time courtesy"], letter: "latefee",
  });

  m.push({
    key: "school", title: "Ask about your school's own emergency money", office: "Financial aid",
    why: "Most colleges have an emergency fund, a completion grant or a foundation scholarship that never appears on your aid offer. You have to ask for it by name.",
    steps: ["Look up your college's emergency fund on REACH.", "Ask financial aid and the dean of students office."],
    say: "Does the school have an emergency grant, a completion grant or a foundation scholarship for students with a balance? How do I apply?",
    words: ["emergency grant", "completion grant", "retention grant", "institutional aid"], link: { href: "/emergency-aid", label: "Find my college's emergency fund" },
  });

  if (a.enrolled === "out") m.push({
    key: "back", title: "Coming back: ask what clears the way", office: "Both offices",
    why: "Schools want returning students. Some forgive part of an old balance or let you re-enroll on a payment plan.",
    steps: ["Ask the registrar or a re-enrollment advisor what you need to return.", "Ask student accounts about a returning-student payment plan or balance relief.", "File this year's FAFSA so aid is ready for your first term back."],
    say: "I had to stop attending because of my balance and I want to come back. Is there a re-enrollment program, balance relief or payment plan for returning students?",
    words: ["re-enrollment", "readmission", "stranded credits", "balance relief"], link: { href: "https://my.estherfundsfoundation.org/kit/comeback", label: "Build my Come Back Plan" },
  });

  return m;
}

export function totalUpTo(moves: Move[]): number { return moves.filter((m) => m.key === "plus").reduce((s, m) => s + (m.upTo || 0), 0); }

export type Me = { name: string; school: string; sid: string };
const sig = (me: Me) => `\n\nThank you,\n${me.name || "[Your name]"}\nStudent ID: ${me.sid || "[Your student ID]"}`;
const hi = (o: string) => `Hello ${o},\n\nMy name is `;

export function letter(k: LetterKey, me: Me, a: Ans): { to: string; subject: string; body: string } {
  const n = me.name || "[Your name]", sc = me.school || "[Your school]", id = me.sid || "[Your student ID]";
  const who = `${n}, and I am a student at ${sc} (student ID ${id}).`;
  const bal = num(a.balance) ? ` My current balance is about ${usd(num(a.balance))}.` : "";
  switch (k) {
    case "plus": return { to: "Financial Aid Office", subject: `Request for additional unsubsidized loan after Parent PLUS denial (ID ${id})`,
      body: `${hi("Financial Aid Office")}${who}\n\nMy parent applied for a Direct Parent PLUS Loan for this award year and was denied because of adverse credit history. I am writing to request that my award be reviewed for the additional Direct Unsubsidized Loan available to dependent students whose parent was denied a PLUS loan.${bal}\n\nPlease let me know:\n1. Whether the denial is on file, or whether you need a copy of the notice.\n2. How much additional unsubsidized loan I am eligible for this year.\n3. When it will appear on my award so I can accept it.\n\nI would also ask that my account not be placed on hold or my classes dropped while this is reviewed.${sig(me)}` };
    case "special": return { to: "Financial Aid Office", subject: `Request for special circumstances review (ID ${id})`,
      body: `${hi("Financial Aid Office")}${who}\n\nMy family's financial situation has changed since we filed the FAFSA, and the income on my application no longer reflects what we can pay. I am requesting a special circumstances review (professional judgment) of my aid for this award year.\n\nWhat changed: [one or two sentences: job loss, reduced pay, medical bills, a death, a separation]\nWhen it happened: [month and year]\n\nPlease send me the form and the list of documents you need. I can provide [layoff letter / recent pay stubs / medical bills / other proof].${bal} I would also ask that my account not be placed on hold while this is reviewed.${sig(me)}` };
    case "override": return { to: "Financial Aid Office", subject: `Request for dependency override, unusual circumstances (ID ${id})`,
      body: `${hi("Financial Aid Office")}${who}\n\nI am unable to provide my parents' information on the FAFSA because of my family situation, and I am requesting a dependency override for unusual circumstances.\n\nBriefly: [one or two sentences. You do not have to share more than you are comfortable with.]\n\nPlease tell me which form to complete and what documentation you accept. I can provide a personal statement and a letter from [a counselor / teacher / pastor / social worker] who knows my situation.${sig(me)}` };
    case "pending": return { to: "Financial Aid Office and Student Accounts", subject: `Pending aid and request for hold deferral (ID ${id})`,
      body: `${hi("Financial Aid and Student Accounts")}${who}\n\nI have financial aid that has not yet posted to my account: [name of the scholarship, grant or loan] for [amount], expected by [date]. I have attached the award letter.\n\nI am requesting that:\n1. This award be shown on my account as anticipated aid.\n2. A hold deferral be placed so that I can register and my classes are not dropped while the funds are on the way.${bal}\n\nPlease confirm by email.${sig(me)}` };
    case "deferral": return { to: "Student Accounts", subject: `Request for payment plan and hold deferral (ID ${id})`,
      body: `${hi("Student Accounts")}${who}${bal}\n\nI am working with the Financial Aid Office on my award and I want to stay enrolled. I am requesting:\n1. Enrollment in a payment plan for my balance, and the amount of the first payment.\n2. The maximum balance I may carry and still register for next term.\n3. A temporary hold deferral so that my classes are not dropped for non-payment while my aid is reviewed.\n\nPlease confirm by email.${sig(me)}` };
    case "plan": return { to: "Student Accounts", subject: `Payment plan for a prior-term balance (ID ${id})`,
      body: `${hi("Student Accounts")}${who}\n\nPart of my balance is from a prior term.${bal} I would like to keep making progress toward my degree, and I am requesting:\n1. A payment plan for the prior-term balance that allows me to register.\n2. Information on any completion grant, returning-student relief or balance forgiveness I may apply for.\n\nPlease confirm by email.${sig(me)}` };
    case "latefee": return { to: "Student Accounts", subject: `Request for late fee waiver (ID ${id})`,
      body: `${hi("Student Accounts")}${who}\n\nA late fee was added to my account. I am requesting a one-time waiver of this fee. [The balance was delayed while my financial aid was being processed. / This is the first late fee on my account.]\n\nThank you for considering it. Please confirm by email.${sig(me)}` };
    case "sap": return { to: "Financial Aid Office", subject: `Satisfactory Academic Progress appeal (ID ${id})`,
      body: `${hi("Financial Aid Office")}${who}\n\nMy financial aid was suspended for Satisfactory Academic Progress, and I would like to file an appeal.\n\nWhat happened: [the illness, loss or circumstance, and when]\nWhat has changed: [why it will not affect this term]\nMy plan: [tutoring, a lighter load, meetings with my advisor]\n\nPlease send me the appeal form and deadline, and let me know what documentation you need. I am also requesting an academic plan.${sig(me)}` };
  }
}

export const GLOSSARY: [string, string][] = [
  ["Anticipated aid", "Aid you've been awarded that hasn't arrived yet. Ask for it to be shown on your account."],
  ["Additional unsubsidized loan", "Extra loan money in your name after a parent is denied a Parent PLUS loan."],
  ["Special circumstances", "A review of your aid when your family's money changed after the FAFSA. Also called professional judgment."],
  ["Dependency override", "Being treated as independent when you can't get your parents' information for a serious reason."],
  ["Verification", "Extra documents the school must check before federal aid can pay."],
  ["SAP appeal", "A request to get aid back after it was suspended for grades or credits."],
  ["Hold deferral", "A pause on a registration hold, usually while aid is pending."],
  ["Payment plan", "Paying a balance in monthly pieces. Signing one often lifts a hold."],
  ["Completion grant", "School money for students close to finishing who owe a small balance."],
  ["Cost of attendance", "The school's yearly budget for you. It can sometimes be raised for a laptop, childcare or travel, which makes room for more aid."],
];
