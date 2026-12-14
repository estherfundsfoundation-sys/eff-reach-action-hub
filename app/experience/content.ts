/* Words for the REACH experience. Nia and Jordan are REACH's own characters (public/reach-nia.png, reach-jordan.png).
   R.E.A.C.H. keeps EFF's meaning: Reach out, Engage your community, Access resources, Care for your mental health,
   Hold on. Every link is a page that exists. EFF's financial assistance is closed until January 2027, so nothing
   here offers money. */

const MYEFF = "https://my.estherfundsfoundation.org";

export const JORDAN = [
  "My aid changed. Now I owe $2,400.",
  "There's a hold. I can't register for spring.",
  "I think I'm just going to leave.",
];
export const NIA = [
  "Hey. I'm Nia.",
  "I know that night. I almost left too.",
  "You don't have to figure it all out. You just have to…",
];

export type Chapter = { key: string; letter: string; n: string; word: string; line: string; body: string };
export const CHAPTERS: Chapter[] = [
  { key: "r", letter: "R", n: "Chapter one", word: "Reach out", line: "Say it out loud to one person who can change it.",
    body: "Most students leave without ever asking. The office that can fix it is usually one email away. You don't need the perfect words. You need the first sentence." },
  { key: "e", letter: "E", n: "Chapter two", word: "Engage", line: "Your college has more help than it tells you.",
    body: "Emergency money, a food pantry, people whose whole job is keeping you enrolled. We read every college's own pages so you don't have to go hunting." },
  { key: "a", letter: "A", n: "Chapter three", word: "Access", line: "Use what's already yours.",
    body: "Aid you never accepted. Charges that can come off. Scholarships you qualify for tonight. Tell us what's on your plate and we'll hand you the right tool." },
  { key: "c", letter: "C", n: "Chapter four", word: "Care", line: "You are not a problem to solve. You're a person.",
    body: "Stress was the number one thing students told us they're carrying. Before the next email, take one minute for you." },
  { key: "h", letter: "H", n: "Chapter five", word: "Hold on", line: "One small step in the next 48 hours.",
    body: "You don't have to fix the semester tonight. Pick one step. We'll put it on your phone so tomorrow you know exactly where to start." },
];

/* Chapter one: a short practice. Jordan writes to financial aid; the student picks what he sends. */
export type Choice = { text: string; ok: boolean; note: string };
export const PRACTICE: { nia: string; choices: Choice[] }[] = [
  { nia: "Jordan's about to email financial aid. Which first line would you send?", choices: [
    { text: "My aid changed and I have a balance of $2,400. Can someone review my account with me this week?", ok: true, note: "Yes. It names the problem, the number, and asks for one thing. That's all a first email needs." },
    { text: "You people messed up my aid and now I can't register.", ok: false, note: "The anger makes sense. But the person reading it can help you, and this makes it harder for them to say yes." },
    { text: "Sorry to bother you, I know you're busy, it's probably my fault…", ok: false, note: "You're not a bother. Asking is what this office is for. Skip the apology and say what you need." },
  ] },
  { nia: "They wrote back: \"Your file is under review.\" What now?", choices: [
    { text: "Thank you. While it's reviewed, can a hold deferral keep my spring classes from being dropped?", ok: true, note: "That's the move. You protected your classes while they work. Ask them to confirm it by email." },
    { text: "Okay.", ok: false, note: "Don't stop there. A review can take weeks, and your classes could be dropped while you wait." },
    { text: "Never mind, I'll figure it out.", ok: false, note: "This is the moment most students walk away. Stay in it one more sentence." },
  ] },
];

export type Tool = { href: string; t: string; s: string };
export const PLATES: { key: string; label: string; tools: Tool[]; step: string }[] = [
  { key: "balance", label: "A balance or a hold", step: "Run Balance Review and send the first email it writes for me.", tools: [
    { href: "/balance", t: "Balance Review", s: "Tick what's on your bill. See what can come off, and the emails to send." },
    { href: "/owed", t: "What You May Be Owed", s: "The aid moves students miss, with the words to use." } ] },
  { key: "tonight", label: "Rent, a bill, a car", step: "Make my REACH Emergency plan and call the first number on it.", tools: [
    { href: "/emergency", t: "REACH Emergency", s: "Five private questions, then a step-by-step plan." },
    { href: "/emergency-aid", t: "My college's emergency money", s: "Whether your school has a fund, and how to ask." } ] },
  { key: "food", label: "Food or a place to stay", step: "Open Get Help and visit one place near my campus.", tools: [
    { href: "/get-help", t: "Get Help near you", s: "Food, housing and bills help, nearest first." } ] },
  { key: "money", label: "Money for school", step: "Do Scholarship Match and start one application.", tools: [
    { href: "/scholarships/match", t: "Scholarship Match", s: "Only what you qualify for, with the reason why." },
    { href: "/apply-with-me", t: "Apply With Me", s: "We build the application with you. You press submit." } ] },
  { key: "grades", label: "Grades or falling behind", step: "Send one email to one professor.", tools: [
    { href: `${MYEFF}/kit/professor`, t: "Talk to My Professor", s: "A respectful email built from your words." },
    { href: `${MYEFF}/kit/grades`, t: "What grade do I need?", s: "The grade you need to pass or keep your aid." } ] },
  { key: "work", label: "A job or an interview", step: "Practice one interview out loud.", tools: [
    { href: "/eff-interview-coach", t: "Mock Interview Coach", s: "56 professions. Practice out loud and get scored." },
    { href: "/resume", t: "Résumé Builder", s: "Tap through your experience. Leave with one clean page." } ] },
  { key: "alone", label: "Feeling alone", step: "Tell one person at EFF what's going on.", tools: [
    { href: `${MYEFF}/lighthouse`, t: "The Lighthouse", s: "Ask EFF privately. A real person answers." },
    { href: `${MYEFF}/kit/belong`, t: "You Belong Here", s: "Ways to find your people on campus." } ] },
];

export const AREAS: { href: string; t: string; s: string }[] = [
  { href: "/emergency", t: "Help right now", s: "Food, rent, bills tonight" },
  { href: "/balance", t: "Balances & holds", s: "See what can come off" },
  { href: "/scholarships", t: "Scholarships & aid", s: "Money you qualify for" },
  { href: "/my-college", t: "My college", s: "6,072 schools, read for you" },
  { href: `${MYEFF}/kit`, t: "Stay enrolled", s: "Grades, classes, plans" },
  { href: `${MYEFF}/lighthouse`, t: "Mind & heart", s: "Stress, belonging, a real person" },
  { href: "/eff-interview-coach", t: "Career & income", s: "Interviews, résumé, work" },
];

export const SOS = [
  { href: "tel:988", t: "Call 988", s: "Suicide & Crisis Lifeline, any time" },
  { href: "sms:988", t: "Text 988", s: "If talking is too much right now" },
  { href: "sms:741741?&body=HOME", t: "Text HOME to 741741", s: "Crisis Text Line" },
  { href: "tel:911", t: "Call 911", s: "If you're in danger" },
  { href: `${MYEFF}/lighthouse`, t: "Ask a person at EFF", s: "Private. A real person answers." },
];
