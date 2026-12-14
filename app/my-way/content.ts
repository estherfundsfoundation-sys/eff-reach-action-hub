/* My Way: the words. Study steps and scripts are everyday practice, written by EFF as a starting point a student
   changes to fit; none of it is medical advice and none of it needs a diagnosis.
   Sources for the facts on the Accommodations screen (the same ones MyEFF's Accommodations Request Builder uses,
   my.estherfundsfoundation.org/kit/access): the Americans with Disabilities Act (ada.gov) and Section 504 of the
   Rehabilitation Act, enforced in schools by the Education Department's Office for Civil Rights; and the PNPI fact
   sheet of January 2026 (about 21% of undergraduates reported a disability in 2019-20, about 8% registered with
   their college). Crisis lines: 988 Suicide & Crisis Lifeline; Crisis Text Line (text HOME to 741741). */
import type { Kind } from "../remind/parse";

export const TOOLS: { k: string; href?: string; t: string; s: string; mark: string }[] = [
  { k: "remind", href: "/remind", t: "Remind me", s: "Say it once. It lands on your list, in your calendar and in your inbox.", mark: "1" },
  { k: "break", t: "Break it down", s: "A big assignment, cut into small steps with a day for each one.", mark: "2" },
  { k: "start", t: "Just start", s: "Two minutes. A timer you can watch shrink.", mark: "3" },
  { k: "leave", t: "Leave on time", s: "Work backward from when you need to be there.", mark: "4" },
  { k: "overload", t: "Too much right now", s: "Cards to show when you can’t talk, and your own plan for overload.", mark: "5" },
  { k: "words", t: "Words for hard moments", s: "Emails and texts you can copy, change and send.", mark: "6" },
  { k: "rights", t: "Accommodations", s: "Extra time, a quiet room, notes. How to get them at your school.", mark: "7" },
];

export type PlanType = { k: string; label: string; kind: Kind; steps: [string, number][] };
export const PLANS: PlanType[] = [
  { k: "paper", label: "Paper or essay", kind: "homework", steps: [
    ["Read the prompt. Write what it’s asking in one sentence.", 10], ["Pick your topic and the three points you’ll make.", 20], ["Find your sources and pull the quotes you’ll use.", 45],
    ["Ugly first draft, first half. It’s allowed to be bad.", 45], ["Ugly first draft: finish it.", 45], ["Read it out loud once. Fix what sounds wrong.", 30], ["Citations, formatting, the title.", 20], ["Turn it in. Screenshot the confirmation.", 5] ] },
  { k: "pset", label: "Problem set or worksheet", kind: "homework", steps: [
    ["Open it and count the problems.", 5], ["Do the first two.", 30], ["Do the middle ones. Star any you’re stuck on.", 45], ["Take the starred ones to office hours or tutoring.", 30], ["Finish the rest.", 45], ["Check it over and turn it in.", 15] ] },
  { k: "exam", label: "Studying for a test", kind: "exam", steps: [
    ["List what’s on the test: syllabus, study guide, slides.", 15], ["Put your notes and old homework in one place.", 20], ["Practice round 1, no notes. Mark what you missed.", 45], ["Fix what you missed. Ask about what you still don’t get.", 45], ["Practice round 2.", 45], ["Light review. Pack your bag. Sleep.", 20] ] },
  { k: "project", label: "Project or presentation", kind: "homework", steps: [
    ["Read the rubric. Write the three things it’s graded on.", 10], ["Outline it: sections or slides, one line each.", 25], ["Build the first half.", 45], ["Build the second half.", 45], ["Run through it once out loud, or have someone look.", 20], ["Fix it and turn it in.", 20] ] },
  { k: "reading", label: "Reading", kind: "homework", steps: [
    ["Skim the headings, the first paragraph and the last.", 10], ["Read the first half. Mark one thing per page.", 30], ["Read the second half.", 30], ["Write three things you could say about it in class.", 10] ] },
  { k: "lab", label: "Lab report", kind: "homework", steps: [
    ["Put your data, figures and notes in one place.", 20], ["Write the methods and the results.", 40], ["Write the intro and the discussion.", 40], ["Check the format against the rubric. Turn it in.", 20] ] },
  { k: "form", label: "Form or application", kind: "form", steps: [
    ["Find out exactly what it asks for. Make a list.", 10], ["Gather the documents on your list.", 30], ["Fill it in. Save as you go.", 30], ["Check it, send it, screenshot the confirmation.", 10] ] },
  { k: "other", label: "Something else", kind: "other", steps: [
    ["Open it. Look at it for two minutes. That’s the whole step.", 2], ["Do the first real piece.", 30], ["Do the next piece.", 30], ["Finish it and send it.", 15] ] },
];
export const BEST = [{ k: 9, label: "Morning" }, { k: 14, label: "Afternoon" }, { k: 19, label: "Evening" }, { k: 21, label: "Late night" }];

export const SHOW_CARDS = [
  "I need a minute. I’m okay.", "I can’t talk right now. I can type or text.", "It’s too loud for me. I’m stepping out and I’ll be back.",
  "Please write that down for me.", "I’m overloaded. I’m not in danger. I need quiet.", "Can you tell me one step at a time?",
];
export const SIGNS = ["Sounds get sharp", "Lights hurt", "I can’t find words", "I go blank", "I need to move", "My chest gets tight", "I get snappy", "I can’t make a choice", "I want to cry or leave"];
export const HELPS = ["Headphones or earplugs", "Leaving the room", "A dim, quiet place", "Water", "Moving or pacing", "Stimming", "Pressure: a hoodie, a heavy blanket", "Being alone", "One person I trust", "Texting instead of talking", "Counting my breaths"];
export const PLEASE = ["Give me space", "Stay nearby, quietly", "Don’t touch me", "Ask yes-or-no questions", "Text me instead of talking", "Wait. I’ll come back"];

export type Script = { k: string; t: string; to: string; body: string; more?: { label: string; href: string } };
export const SCRIPTS: Script[] = [
  { k: "writing", t: "Ask for the instructions in writing", to: "A professor", body: "Hi Professor [name],\n\nI’m in your [class, day and time]. I want to do [the assignment] the way you want it. Could you send the instructions in writing, or point me to where they’re posted? I do my best work when I can reread the steps.\n\nThank you,\n[your name]" },
  { k: "done", t: "Ask what “done” looks like", to: "A professor", body: "Hi Professor [name],\n\nFor [the assignment], could you tell me what a finished one looks like? For example: about how long, how many sources, and what matters most in the grade. If there’s an example of a strong one, that would help me a lot.\n\nThank you,\n[your name]" },
  { k: "back", t: "I went quiet. I’m back.", to: "A professor", body: "Hi Professor [name],\n\nI fell behind in [class] and I stopped answering. I’m sorry for going quiet. I want to finish the course.\n\nHere is what I can have done by [date]:\n[list]\n\nIs that workable? And is there anything I’ve missed that I should do first?\n\nThank you for your patience,\n[your name]" },
  { k: "time", t: "Ask for more time, before it’s due", to: "A professor", body: "Hi Professor [name],\n\nI’m working on [the assignment], due [date]. I won’t be able to turn in work I’m proud of by then. Could I have until [new date]? I can send you what I have so far.\n\nThank you,\n[your name]", more: { label: "More ways to ask: Talk to My Professor", href: "https://my.estherfundsfoundation.org/kit/professor" } },
  { k: "stepout", t: "Tell a professor you sometimes step out", to: "A professor", body: "Hi Professor [name],\n\nSometimes I need to step out of class for a few minutes and come back. It isn’t about your class. It helps me stay focused for the rest of it. I wanted you to know ahead of time so it isn’t a distraction.\n\nThank you,\n[your name]" },
  { k: "group", t: "Tell a group how you work best", to: "A group project", body: "Hey, quick thing so I can pull my weight: I do best with a written list of who’s doing what and by when. Can we put the tasks in [the doc / the group chat]? I’ll take [task]. If plans change, text me instead of telling me in passing." },
  { k: "advisor", t: "Tell an advisor you’re overwhelmed", to: "An advisor", body: "Hi [advisor’s name],\n\nI’m overwhelmed and I’m not sure what to deal with first. Could we meet for 15 minutes to put my classes and deadlines in order?\n\nHere is everything on my plate:\n[list]\n\nThank you,\n[your name]" },
  { k: "roommate", t: "Ask a roommate for what you need", to: "A roommate", body: "Hey, can we talk about [noise after 11 / the lights / people coming over]? I’m not mad. I need [the specific thing] to be able to sleep and study. Could we try [your ask] for a week and see how it goes?" },
];

export const ACCOMS = ["Extended time on tests", "Testing in a reduced-distraction room", "Note-taking help or permission to record lectures", "Flexible attendance", "Flexible deadlines", "Breaks during class or exams", "Accessible or digital course materials", "Priority registration", "Assistive technology"];
export const ACCESS_URL = "https://my.estherfundsfoundation.org/kit/access";
