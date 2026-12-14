/* REACH Peer Training: the words (14 Dec 2026, Shayna: "a reach interactive training that trains others like peer to
   peer prevention good for one year and it comes with a certifcate when finished").

   The spine is EFF's own practice from the REACH Workshop ("Five moves when a friend says they're done": Notice, Ask,
   Listen, Connect, Follow up). It is practice, not policy, and the training says a REACH Peer is a friend, never a
   counselor or a financial aid officer. Facts and where they come from (the same sources the REACH Workshop and Mind
   Matters use in MyEFF, app/workshop/steps.ts and tracks/mind.ts):
   - 76% of young adults reach out to a friend first when they're in crisis: Seize the Awkward (The Jed Foundation).
   - Warning signs of suicide, that asking directly does not increase suicidal thoughts or behaviour, and the five
     action steps (Ask, Be there, Help keep them safe, Help them connect, Follow up): National Institute of Mental Health.
   - 988 (call or text), Crisis Text Line (HOME to 741741), 911 in immediate danger.
   - Who keeps a disclosure private, RAINN's line (800-656-4673): Journey's rights page (app/journey/content/rights.ts).
   - Aid: most schools let students appeal aid lost over grades; leaving partway through a term can mean owing back
     part of federal aid. Kept general on purpose. REACH teaches and navigates; the school decides.
   Nothing here offers EFF money. Practice pieces are not graded. The final check IS graded, in Postgres
   (eff_reach_peer_grade); its answer key is not in this file or anywhere a browser can read. The question keys
   (q01..q12) and option letters are what is graded, so never reorder options or rename a key without changing the key
   table (eff_reach_peer_keys) and the version (eff_reach_peer_version). */

const MYEFF = "https://my.estherfundsfoundation.org";

export type Opt = { x: string; ok?: boolean; r?: string[]; why: string };
export type Beat =
  | { t: "say"; h: string; p?: string[]; nia?: string; stat?: { v: string; cap: string; src: string }; list?: { b: string; s: string }[]; lines?: string[]; fine?: string; warn?: string; src?: string }
  | { t: "sort"; k: string; h: string; p: string; buckets: string[]; cards: { x: string; is: number; why: string }[] }
  | { t: "spot"; k: string; h: string; p: string; items: { x: string; v: "yes" | "no" | "maybe"; why: string }[]; after: string }
  | { t: "build"; k: string; h: string; p: string; cols: { label: string; opts: string[] }[]; after: string }
  | { t: "chat"; k: string; h: string; p?: string; from: string; turns: { them: string[]; opts: Opt[] }[]; end: string }
  | { t: "match"; k: string; h: string; p: string; items: { x: string; opts: { x: string; ok?: boolean }[]; why: string; tool?: string; href?: string }[] }
  | { t: "write"; k: string; h: string; p: string; starters: string[] }
  | { t: "myth"; k: string; h: string; myth: string; truth: string; src: string; after: string };
export type Part = { key: string; word: string; line: string; mins: number; beats: Beat[] };

export const MOVES = ["Notice", "Ask", "Listen", "Connect", "Follow up"];

export const PARTS: Part[] = [
  { key: "why", word: "Why you", line: "A friend usually hears it first.", mins: 3, beats: [
    { t: "say", h: "A friend usually hears it first.",
      stat: { v: "76%", cap: "of young adults reach out to a friend first when they’re in crisis. Not a counselor. A friend.", src: "Seize the Awkward (The Jed Foundation)" },
      nia: "That friend is you. So let’s practise." },
    { t: "say", h: "It almost never happens all at once.",
      p: ["A student rarely leaves college over one thing. It’s a bill, then a hold, then a missed class, then silence. Each one is small enough to hide.",
        "An office usually finds out at the end, when a form gets filed. A friend sees it while it’s still piling up."] },
    { t: "say", h: "What a REACH Peer is, and isn’t.",
      list: [
        { b: "A REACH Peer is", s: "A friend who notices, asks, listens, connects and follows up." },
        { b: "A REACH Peer is not", s: "A counselor, a financial aid officer, a bank, or a keeper of secrets when someone’s life is at risk." },
      ],
      fine: "You don’t need the answers. You need five moves, and to know where the doors are." },
    { t: "sort", k: "why-sort", h: "Yours, or not yours?", p: "Eight things a friend might do. Tap whose job each one is.", buckets: ["A REACH Peer does this", "Not a peer’s job"], cards: [
      { x: "Text a friend you haven’t seen in class all week.", is: 0, why: "That’s Notice and Ask. It costs one text." },
      { x: "Tell her she definitely qualifies for more financial aid.", is: 1, why: "Only her school can decide that. Your job is helping her ask." },
      { x: "Sit with him while he emails the financial aid office.", is: 0, why: "Going together is what makes the next step actually happen." },
      { x: "Pay her balance with your own refund.", is: 1, why: "You’re a friend, not a bank, and your refund has a job too. Help her find the money that’s meant for this." },
      { x: "Log in to his student portal for him with his password.", is: 1, why: "Never take a password or an FSA ID. Sit next to him while he does it himself." },
      { x: "Check back in two days to ask how it went.", is: 0, why: "Follow up is the move people skip. It’s also the one that keeps people in school." },
      { x: "Promise to keep it secret that she’s thinking about ending her life.", is: 1, why: "Her life comes before the secret. You stay with her and get help together." },
      { x: "Listen for five whole minutes without fixing anything.", is: 0, why: "Most people rarely get that. It may be the most useful thing you do all week." },
    ] },
  ] },

  { key: "notice", word: "Notice", line: "Trust the feeling that something’s off.", mins: 3, beats: [
    { t: "say", h: "Trust the feeling that something’s off.",
      p: ["People rarely announce that they’re about to leave school. They go quiet. You’ll often see it before anyone who works there does."],
      list: [
        { b: "Class", s: "Missing class, sitting in the back, leaving first." },
        { b: "Money", s: "Talk about a balance or a hold. Picking up more and more shifts. Selling things." },
        { b: "Plans", s: "Hasn’t registered for next term. “We’ll see.”" },
        { b: "Words", s: "“What’s the point.” “I’m just tired.” “I might go home.”" },
        { b: "Basics", s: "Skipping meals. Sleeping in the car or the library." },
        { b: "Silence", s: "Stops answering the group chat. Stops showing up." },
      ] },
    { t: "spot", k: "notice-spot", h: "Would you check in?", p: "Tap every one that would make you send a text. Then check.", items: [
      { x: "Dre hasn’t been to your 10 a.m. class in two weeks.", v: "yes", why: "Missing class is the loudest quiet sign there is." },
      { x: "Maya says she’s switching her major to nursing.", v: "no", why: "A change of plans isn’t a warning sign. She’s planning to stay." },
      { x: "Jordan laughs and says, “if I’m even here next semester.”", v: "yes", why: "Jokes are how people test whether it’s safe to say the real thing." },
      { x: "Kayla is selling her textbooks in week six.", v: "yes", why: "Selling what you need for class is a money signal." },
      { x: "Marcus complains that the dining hall ran out of fries.", v: "no", why: "Everybody complains about the dining hall." },
      { x: "Tasha picked up a third job and hasn’t registered for spring.", v: "yes", why: "Two signs together is a pattern. Ask today." },
      { x: "Chris posts that he’s exhausted during finals week.", v: "maybe", why: "Finals tired is normal. Tired plus quiet plus missing class is a pattern. Asking never hurts." },
    ], after: "One sign is a reason to ask. You don’t need proof. You need one text." },
  ] },

  { key: "ask", word: "Ask", line: "Ask straight, and ask twice.", mins: 4, beats: [
    { t: "say", h: "Ask straight, and ask twice.",
      list: [
        { b: "Keep it private", s: "Not in the group chat. Not in front of people." },
        { b: "Say what you noticed", s: "“I noticed you haven’t been in class.” A fact, not a verdict." },
        { b: "Ask an open question", s: "“What’s going on?” works better than “Are you okay?”, because “I’m fine” is too easy." },
      ],
      fine: "Asking can feel awkward. Awkward is survivable, and it’s over in about ten seconds." },
    { t: "build", k: "ask-build", h: "Build your opening line.", p: "Pick one from each row. This is the line you’ll actually send.", cols: [
      { label: "What you noticed", opts: ["I noticed you haven’t been in class this week.", "You’ve been quiet in the chat lately.", "You said you might not come back next semester."] },
      { label: "Your question", opts: ["What’s going on?", "What’s been the hardest part?", "Talk to me. What happened?"] },
    ], after: "Say it out loud once. Then you’ll be able to send it." },
    { t: "chat", k: "ask-chat", h: "He says he’s fine.", p: "You sent your line to Dre. Pick your reply.", from: "Dre", turns: [
      { them: ["i’m fine lol"], opts: [
        { x: "Okay cool, just checking.", r: ["👍"], why: "That’s where most check-ins end. “I’m fine” is usually the first answer, not the true one." },
        { x: "You need to stop skipping or you’ll fail.", r: ["ok mom"], why: "Maybe true. But it’s a verdict, and people hide from verdicts." },
        { x: "You don’t seem fine. I’m not going anywhere. What’s really going on?", ok: true, r: ["…honestly?", "i owe 2k and i can’t register for spring"], why: "That’s asking twice. The second ask is the one that opens the door." },
        { x: "If something was wrong you’d tell me, right?", r: ["yeah"], why: "That asks him to reassure you. Make it easy for him to tell the truth instead." },
      ] },
    ], end: "He told you. Now comes the hard part: saying almost nothing." },
  ] },

  { key: "listen", word: "Listen", line: "Don’t fix it yet.", mins: 4, beats: [
    { t: "say", h: "Don’t fix it yet.",
      p: ["When a friend finally says it, your job for the next few minutes is small: let them finish."],
      list: [
        { b: "Don’t fix", s: "Advice in the first minute sounds like “hurry up and be okay.”" },
        { b: "Don’t compare", s: "“My cousin had it worse” makes it about your cousin." },
        { b: "Don’t judge", s: "“Why didn’t you say something?” is a verdict wearing a question mark." },
      ] },
    { t: "say", h: "Three ways to show you heard.",
      lines: ["Say it back: “So the aid changed, and now there’s a hold.”", "Name the weight: “That’s a lot to carry by yourself.”", "Ask for the heaviest part: “What’s the part that scares you most?”"],
      fine: "You’re not agreeing or disagreeing. You’re proving you were listening." },
    { t: "chat", k: "listen-chat", h: "Jordan finally says it.", p: "Three replies. Find the one a good listener would send.", from: "Jordan", turns: [
      { them: ["ngl i think i’m done with school", "i can’t pay the balance and they dropped my classes"], opts: [
        { x: "Same, college is a scam lol", r: ["lol fr"], why: "It feels like solidarity. But it agrees with the part of him that wants to quit." },
        { x: "You’ll be fine, don’t stress.", r: ["yeah"], why: "Kind, but it closes the conversation. He just told you he isn’t fine." },
        { x: "That’s a lot. What happened?", ok: true, r: ["my aid got cut", "i owe 2400 and there’s a hold. my mom doesn’t know"], why: "Short, warm, and it hands the conversation back to him." },
        { x: "Just take a year off.", r: ["maybe"], why: "That’s a fix, and a big one. You don’t know enough yet to offer it." },
      ] },
      { them: [], opts: [
        { x: "Okay, here’s what you need to do. First…", r: ["…"], why: "Too soon. He hasn’t finished, and you don’t know the heaviest part yet." },
        { x: "So your aid got cut, there’s a hold, and you’re carrying it alone. What’s the heaviest part?", ok: true, r: ["honestly? telling my mom", "and i don’t even know who to ask"], why: "You said it back, named the weight, and asked for the heaviest part." },
        { x: "My cousin had that and she just paid it off.", r: ["cool"], why: "Now it’s about your cousin. Keep it about him." },
        { x: "Why didn’t you say something earlier?", r: ["idk"], why: "That’s a judgment dressed up as a question." },
      ] },
      { them: [], opts: [
        { x: "You should have gone to financial aid weeks ago.", r: ["i know."], why: "He knows. It doesn’t help him now." },
        { x: "It’ll work out. It always does.", r: ["sure"], why: "You can’t promise that, and he knows you can’t." },
        { x: "Let me ask the group, somebody will know what to do.", r: ["please don’t"], why: "His story is his. Ask before you share any of it." },
        { x: "Thank you for telling me. You don’t have to figure out who to ask alone. Want to look at it together right now?", ok: true, r: ["yeah", "okay. yeah."], why: "You listened first, so now he’ll let you help. That’s Connect, and it’s next." },
      ] },
    ], end: "Nothing about his balance changed. He still went from “I’m done” to “okay.” Being heard did that." },
  ] },

  { key: "connect", word: "Connect", line: "One next step, together, today.", mins: 5, beats: [
    { t: "say", h: "One next step, together, today.",
      p: ["You don’t need the answer. You need to know which door, and to walk through it with them."],
      list: [
        { b: "Don’t send a link and leave", s: "Open it with them. “Want to do it right now? I’ll sit with you.”" },
        { b: "One step, not ten", s: "A whole plan is too heavy today. One email is not." },
        { b: "REACH shows what to ask for", s: "Their school makes the decisions. Never promise a result." },
      ] },
    { t: "match", k: "connect-match", h: "Which door first?", p: "Six friends, six situations. Tap the door you’d open with them.", items: [
      { x: "“I owe $2,400 and there’s a hold on my account.”", opts: [{ x: "Scholarship Match" }, { x: "Balance Review", ok: true }, { x: "Résumé Builder" }],
        why: "Balance Review shows what can come off the bill, aid she may be missing, and writes the emails. Scholarships matter, but they rarely beat a registration deadline.", tool: "Balance Review", href: "/balance" },
      { x: "“I failed two classes and they took my financial aid.”", opts: [{ x: "Her school’s appeal, with the Survival Kit’s appeal letter", ok: true }, { x: "A withdrawal form" }, { x: "An emergency plan" }],
        why: "Most schools let students appeal when aid is lost over grades. The Survival Kit writes the letter with her.", tool: "The Survival Kit", href: `${MYEFF}/kit` },
      { x: "“I haven’t eaten since yesterday.”", opts: [{ x: "Balance Screening" }, { x: "Scholarship Match" }, { x: "Get Help", ok: true }],
        why: "Get Help shows food at her college and near it, tonight, with words she can read when she calls.", tool: "Get Help", href: "/get-help" },
      { x: "“I’m just going to withdraw this week.”", opts: [{ x: "Help her pack" }, { x: "Before You Withdraw, then her advisor and financial aid", ok: true }, { x: "Résumé Builder" }],
        why: "Leaving partway through a term can mean owing back part of her aid. She should know her number and her options before she signs anything.", tool: "Before You Withdraw", href: `${MYEFF}/kit/withdraw` },
      { x: "“My car died. I can’t get to class or work.”", opts: [{ x: "An emergency plan", ok: true }, { x: "Scholarship Match" }, { x: "Mock Interview Coach" }],
        why: "Five questions, then a plan: who to call, what her campus has, and the words to say.", tool: "Emergency plan", href: "/emergency" },
      { x: "“Nobody at this school even knows my name.”", opts: [{ x: "Balance Review" }, { x: "Tell him to transfer" }, { x: "You Belong Here, and an invitation from you", ok: true }],
        why: "Feeling alone is heavy by itself. The best door here might be your own table: invite him to one thing this week.", tool: "You Belong Here", href: `${MYEFF}/kit/belong` },
    ] },
    { t: "say", h: "Then offer to go.",
      lines: ["“Want to do it right now? I’ll sit with you.”", "“I’ll walk over with you after class.”", "“Send it while I’m here.”"],
      p: ["If they say not today: “Okay. Can I check on you Thursday?” Then do it."],
      fine: "Don’t know the door? “I don’t know, but let’s find out” is a great answer. Open REACH’s menu together, or ask a person at EFF through the Lighthouse." },
  ] },

  { key: "follow", word: "Follow up", line: "The text that keeps people in school.", mins: 4, beats: [
    { t: "say", h: "The text that keeps people in school.",
      p: ["Two days later: “Did you hear back?”", "Most people skip this move. It’s the one that tells your friend they weren’t a one-time project."] },
    { t: "write", k: "follow-write", h: "Write your follow-up.", p: "Pick a starter or write your own. It stays on this phone and is never sent to REACH.", starters: ["Did you hear back from financial aid?", "How did the meeting go? I’m free after 3 if you want company.", "Thinking about you. What’s the next step, and can I help with it?"] },
    { t: "say", h: "Their story is theirs.",
      list: [
        { b: "Don’t share it", s: "Not in the group chat, not as a screenshot, not as a prayer request with their initials. Ask first." },
        { b: "The one exception is safety", s: "If their life is at risk, you get help, even if they asked you not to." },
        { b: "Never", s: "Take a password or an FSA ID, log in as them, or promise money or a result you don’t control." },
      ] },
    { t: "sort", k: "follow-sort", h: "Okay, or not okay?", p: "Five moments. Tap your call.", buckets: ["Okay", "Not okay"], cards: [
      { x: "Tell your roommate what Jordan owes, so she can pray for him.", is: 1, why: "Kind sharing is still sharing. Ask Jordan first." },
      { x: "Ask Maya, “Can I tell our RA, so she can help?”", is: 0, why: "Asking first keeps her in charge of her own story." },
      { x: "Post “pray for my friend who’s about to drop out” with his initials.", is: 1, why: "People will work out who it is. It was his to tell." },
      { x: "Call 988 with a friend who doesn’t want to live, though she asked you to tell no one.", is: 0, why: "Safety is the exception. Her life comes first." },
      { x: "Tell him, “Don’t worry, EFF will pay your balance.”", is: 1, why: "Never promise money or an outcome. REACH helps him ask. His school decides." },
    ] },
    { t: "say", h: "And you.",
      p: ["You can care about someone and still have limits. You are not on call, and their choices are not your grade.", "If helping a friend is weighing on you, tell someone. The Lighthouse is for you too."] },
  ] },

  { key: "bigger", word: "Bigger than you", line: "When a friend needs more than a friend.", mins: 5, beats: [
    { t: "say", h: "Some things are bigger than a friend.",
      warn: "This part talks about suicide and sexual assault. Take it at your own pace. If you need someone right now, call or text 988.",
      p: ["Most of what you’ll hear is money, classes and stress. Sometimes it’s more. Knowing the difference is part of being a REACH Peer."] },
    { t: "say", h: "Warning signs.",
      list: [
        { b: "Talking about", s: "Wanting to die. Great guilt or shame. Being a burden to others." },
        { b: "Feeling", s: "Empty, hopeless, trapped, or no reason to live. Unbearable pain." },
        { b: "Changing", s: "Pulling away from friends, giving things away, sleeping or eating much more or less, drinking or using more, big mood swings." },
      ],
      fine: "All talk of suicide deserves attention. If someone is in danger right now, call 911.", src: "National Institute of Mental Health" },
    { t: "myth", k: "bigger-myth", h: "True or false?", myth: "Asking someone directly if they’re thinking about suicide puts the idea in their head.",
      truth: "False. Studies show asking does not increase suicidal thoughts or behaviour. It opens the door.", src: "National Institute of Mental Health",
      after: "So say the words: “Are you thinking about suicide?”" },
    { t: "say", h: "Five steps anyone can take.",
      list: [
        { b: "1 · Ask", s: "“Are you thinking about suicide?” Say the words." },
        { b: "2 · Be there", s: "Listen without judging. You don’t need the perfect thing to say." },
        { b: "3 · Help keep them safe", s: "Ask if they have a plan. Help put distance between them and anything they could use." },
        { b: "4 · Help them connect", s: "Call or text 988 together. A counselor, a pastor, family." },
        { b: "5 · Follow up", s: "Check in the next day, and the day after. Ongoing contact matters." },
      ], src: "The 5 action steps, National Institute of Mental Health" },
    { t: "chat", k: "bigger-chat", h: "Kayla, 1:12 a.m.", p: "Pick what you do first.", from: "Kayla", turns: [
      { them: ["i’m so tired of everything", "honestly everyone would be better off without me"], opts: [
        { x: "Send a funny meme to lighten it.", r: ["lol"], why: "“Better off without me” is a warning sign. This is not the moment to lighten it." },
        { x: "Wait until tomorrow and see how she seems.", why: "Tonight is when she told you. Tonight is when you answer." },
        { x: "“You have so much to live for!” and change the subject.", r: ["yeah i know"], why: "It argues with her instead of hearing her, and it leaves the real question unasked." },
        { x: "“Are you thinking about suicide? I’m here. I’m calling you right now.”", ok: true, r: ["…yeah. sometimes", "please don’t tell anyone"], why: "You asked directly and you stayed. That’s steps one and two." },
      ] },
      { them: [], opts: [
        { x: "“Okay. I promise I won’t tell.”", r: ["thank you"], why: "You can’t keep this one. Her life comes before the secret." },
        { x: "“You’re scaring me. I have to go.”", why: "Being scared is honest. Leaving is the one thing not to do. Stay, and get help together." },
        { x: "“I care about you too much to carry this alone. Let’s call 988 together. I’m staying right here.”", ok: true, r: ["okay", "will you stay on the phone"], why: "Stay with her and call or text 988 together. If she’s in danger right now, call 911." },
        { x: "“I’ll check on you this weekend.”", r: ["ok"], why: "The weekend is too far away. Connect her to help tonight." },
      ] },
    ], end: "You didn’t fix it, and you weren’t supposed to. You stayed, you asked, and you got her to someone trained. Tomorrow, text her again." },
    { t: "say", h: "If a friend tells you they were sexually assaulted.",
      lines: ["“I believe you.”", "“It’s not your fault.”", "“What happens next is your choice.”"],
      list: [
        { b: "Don’t push them to report, and don’t report for them", s: "They choose what happens next, and when." },
        { b: "Know who keeps it private", s: "At many schools, professors, coaches and RAs have to tell the Title IX office. A confidential advocate or counselor does not." },
        { b: "Doors", s: "RAINN answers any hour at 800-656-4673. Journey, on REACH, writes letters to professors that never say what happened." },
      ],
      fine: "If you’re an RA or student staff, your school’s reporting rules apply to you. Say so before a friend shares, so the choice stays theirs." },
    { t: "sort", k: "bigger-sort", h: "How big is it?", p: "Five situations. Tap what it calls for.", buckets: ["The five moves", "Help on campus this week", "988 or 911 right now"], cards: [
      { x: "She owes $900 and is embarrassed about it.", is: 0, why: "Notice, ask, listen, connect. Open Balance Review together." },
      { x: "He hasn’t left his room in three days and has stopped eating.", is: 1, why: "Show up today with food, keep it low-pressure, and help him reach the counseling center this week." },
      { x: "She says she has pills saved up and tonight is the night.", is: 2, why: "A plan and a time means now. Call 911 and stay with her. If you can, put distance between her and the pills." },
      { x: "He lost his aid over grades and says it’s over.", is: 0, why: "That’s Connect. Most schools have an appeal, and the Survival Kit writes it with him." },
      { x: "They keep saying “what’s the point” and they’ve been giving their things away.", is: 2, why: "Two warning signs together. Ask directly, stay, and call or text 988 together." },
    ] },
    { t: "say", h: "You’re a peer, not a counselor.",
      p: ["Getting someone to the right help is not giving up on them. It’s the job.", "And after a night like that, look after yourself too. Tell someone what you carried."],
      nia: "You’ve got all five moves now. One last thing: show what you know." },
  ] },
];

/* The final check. Twelve situations; every one right earns the certificate. The answers are graded by MyEFF and are
   not in this file. `part` is only where to look again. */
export type Q = { k: string; part: string; q: string; a: string; b: string; c: string; d: string };
export const FINAL: Q[] = [
  { k: "q01", part: "why", q: "A friend owes her school $1,900 and asks you, “Do I qualify for more financial aid?” What does a REACH Peer do?",
    a: "Tell her yes, she probably does, so she doesn’t lose hope.", b: "Tell her no, so she doesn’t get her hopes up for nothing.", c: "Say you can’t decide that, then help her write the question to her financial aid office.", d: "Tell her to wait until the school contacts her about it." },
  { k: "q02", part: "ask", q: "Dre has missed four classes. You text to check in and he answers, “I’m fine lol.” What’s your best next move?",
    a: "Ask again, privately: “You don’t seem fine. I’m not going anywhere. What’s really going on?”", b: "Take him at his word and let it go. He’s an adult.", c: "Ask the group chat whether anyone knows what’s wrong with him.", d: "Warn him that he’s going to fail if he keeps skipping class." },
  { k: "q03", part: "listen", q: "Jordan finally tells you: his aid was cut, he owes $2,400, and his classes were dropped. What do you do first?",
    a: "Tell him exactly what to do, step by step, starting today.", b: "Tell him about someone you know who had it even worse.", c: "Tell him it will all work out, because it always does.", d: "Let him finish, say back what you heard, and ask what the heaviest part is." },
  { k: "q04", part: "connect", q: "Maya failed two classes and got a notice that her financial aid is suspended. Which door do you open with her first?",
    a: "A transfer application to a different school.", b: "Her school’s appeal for aid lost over grades, using the Survival Kit’s appeal letter.", c: "A withdrawal form, before things get any worse.", d: "None yet. She should wait and see what next semester brings." },
  { k: "q05", part: "connect", q: "A friend says she’s withdrawing from school this week. What should happen before she signs anything?",
    a: "Nothing. It’s her decision, so a good friend stays out of it.", b: "She should stop going to class, so the school can tell she’s serious.", c: "She should use up the rest of her meal plan while she still can.", d: "She should talk to her advisor and financial aid, because leaving partway through a term can mean owing back part of her aid." },
  { k: "q06", part: "connect", q: "You found the right office for your friend. What makes it most likely that he actually goes?",
    a: "Offering to go with him, or sitting with him while he sends the email today.", b: "Texting him the link and the office hours, so he has everything.", c: "Telling him he really should go sometime soon.", d: "Reminding him that it’s his responsibility, not yours." },
  { k: "q07", part: "follow", q: "You helped a friend email financial aid on Monday. When do you check back?",
    a: "Only if she brings it up again herself.", b: "At the end of the semester, once things settle.", c: "In about two days, with something like “Did you hear back?”", d: "You don’t. You already did your part on Monday." },
  { k: "q08", part: "follow", q: "A friend tells you he can’t pay his balance. Who else can you tell?",
    a: "The group chat, so more people can pitch in and help.", b: "Nobody without his okay, unless his safety is at risk.", c: "His professors, so they go a little easier on him.", d: "His family. They deserve to know what’s going on." },
  { k: "q09", part: "why", q: "A friend is overwhelmed by the FAFSA and says, “Just log in as me. Here’s my FSA ID and password.” What do you do?",
    a: "Log in and finish it for her, since she asked you to.", b: "Write the password down, in case she needs help again later.", c: "Ask for her Social Security number too, so you can do all of it.", d: "Don’t take the password. Sit next to her while she does it herself." },
  { k: "q10", part: "bigger", q: "A friend texts, “Honestly, everyone would be better off without me.” What do you do first?",
    a: "Send something funny to lift the mood.", b: "Ask directly, “Are you thinking about suicide?”, stay with them, and call or text 988 together.", c: "Wait until tomorrow and see how they seem then.", d: "Tell them they have so much to live for, then change the subject." },
  { k: "q11", part: "bigger", q: "He says yes, he has been thinking about suicide, and he begs you not to tell anyone. What do you do?",
    a: "Stay with him and get help anyway: 988 together, or 911 if he’s in danger right now.", b: "Promise to keep it secret, so that he keeps trusting you.", c: "Give him some space and check on him next week.", d: "Post a prayer request for him without using his name." },
  { k: "q12", part: "bigger", q: "A friend tells you she was sexually assaulted last month and hasn’t been to class since. What’s the best response?",
    a: "“Are you sure that’s what happened?”", b: "“You have to report it to the school right now.”", c: "“I believe you. It’s not your fault. What happens next is your choice.” Then share RAINN and Journey.", d: "Tell your RA for her, so that the school can step in." },
];

export const PART_WORD: Record<string, string> = Object.fromEntries(PARTS.map((p) => [p.key, p.word]));

/* What a REACH Peer agrees to, shown before the final check and printed on the verify page. */
export const PROMISES = [
  "I’m a friend, not a counselor or a financial aid officer.",
  "I keep what a friend tells me private, unless their safety is at risk.",
  "I never take a password or an FSA ID, and I never promise money or a result.",
  "When it’s bigger than me, I get help: 988, 911, or someone trained.",
];

export const SOS = [
  { href: "tel:988", t: "Call 988" }, { href: "sms:988", t: "Text 988" }, { href: "sms:741741?&body=HOME", t: "Text HOME to 741741" }, { href: "tel:911", t: "Call 911" },
];
