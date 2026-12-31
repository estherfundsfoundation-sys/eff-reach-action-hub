"use client";

/* The REACH Night toolkit (14 Dec 2026, Shayna: "prepare the reach website for them so they have resources as we
   navigate the site tomorrow"). One page to keep open during REACH Night: find your college first, then every REACH and
   Survival Kit tool, in the order registrants asked for them (228 registrations: scholarships 174, careers 140,
   emergency help 140, getting involved 112, balances and holds 107; struggles led by stress and mental health 113,
   balances 90, financial aid 84). Every link is a page that exists. Nothing is saved. EFF's financial assistance is
   closed until January 2027: the Emergency Grant line points to the alert list, never to an application. */

import { useEffect, useState } from "react";
import Link from "next/link";
import { SiteFoot, SiteTop } from "../../myreach/ui";
import { rpc } from "../../scholarships/lib";

const MYEFF = "https://my.estherfundsfoundation.org";
type Hit = { unitid: number; name: string; city: string | null; state: string | null };
type Tool = { href: string; t: string; s: string };
type Topic = { id: string; icon: string; t: string; why: string; tools: Tool[] };

const TOPICS: Topic[] = [
  { id: "balance", icon: "🧾", t: "Paying a balance or clearing a hold", why: "Most balances have something that can come off, or aid that hasn't paid in yet.", tools: [
    { href: "/balance", t: "Balance Review", s: "Tick what's on your bill. See what can come off, money you may be owed, and three emails to send. Every state." },
    { href: "/owed", t: "What You May Be Owed", s: "Fifteen questions, then the federal aid moves you may be missing and the words to use." },
    { href: "/holdup", t: "HOLD UP", s: "Paste your student account. See your real balance and your school's deadlines." },
    { href: "/screening", t: "Balance Screening", s: "Free mentoring: EFF reads your case and sends you a plan. It's not a request for money." },
  ] },
  { id: "scholarships", icon: "🎓", t: "Scholarships and how to apply", why: "Only what you qualify for, and help writing the application.", tools: [
    { href: "/scholarships/match", t: "Scholarship Match", s: "Answer a few questions. See checked scholarships you qualify for, with the reason why." },
    { href: "/scholarships", t: "All scholarships", s: "Search by level, state, deadline and amount." },
    { href: "/apply-with-me", t: "Apply With Me", s: "Build your profile and essays once, then a ready kit for each scholarship. You press submit." },
  ] },
  { id: "emergency", icon: "🚨", t: "Emergency help: bills, rent, a car", why: "Your own college is where emergency money usually is. Start there.", tools: [
    { href: "/emergency", t: "REACH Emergency", s: "Five private questions, then a step-by-step plan with what to say." },
    { href: "/emergency-aid", t: "Does my college have emergency money?", s: "Your college's emergency fund and the words to ask." },
    { href: "/apply/emergency-grant", t: "EFF Emergency Grant", s: "Books, groceries, gas or a ride to class. See if it's open, or get an email the day it is." },
  ] },
  { id: "mind", icon: "💜", t: "Stress, anxiety and mental health", why: "The number one thing REACH Night students said they're carrying. You don't have to carry it alone.", tools: [
    { href: `${MYEFF}/lighthouse`, t: "The Lighthouse", s: "Ask EFF privately. A real person answers." },
    { href: "https://selah.estherfundsfoundation.org", t: "Selah", s: "A quiet space: calming sound, grounding, a timer. Nothing is recorded." },
    { href: `${MYEFF}/kit/health`, t: "Health insurance & care", s: "Coverage and care you can afford, and where to go." },
    { href: `${MYEFF}/journey`, t: "Journey", s: "For survivors of sexual assault. Private, with a Leave quickly button." },
  ] },
  { id: "careers", icon: "💼", t: "Careers and internships", why: "Practice before it counts.", tools: [
    { href: "/eff-interview-coach", t: "Mock Interview Coach", s: "56 professions. Practice out loud and get scored." },
    { href: "/resume", t: "Résumé Builder", s: "Tap through your experience. Leave with one clean page." },
    { href: "/practice", t: "Practice the Conversation", s: "Rehearse talking to financial aid, a professor or a boss." },
    { href: `${MYEFF}/kit/jobs`, t: "Internship & job tracker", s: "Keep every application, deadline and follow-up in one place." },
  ] },
  { id: "aid", icon: "📄", t: "Financial aid and the FAFSA", why: "The rules in plain words, and the moves students miss.", tools: [
    { href: "/aid-explained", t: "Aid, explained", s: "Your aid offer, verification, SAP and more, in plain words." },
    { href: "/aid-moves", t: "Aid moves", s: "Special circumstances, Parent PLUS denied, appeals: what to ask for." },
    { href: `${MYEFF}/kit/pell`, t: "Pell Protector", s: "Make sure other awards don't push your Pell Grant away." },
    { href: `${MYEFF}/kit/withdraw`, t: "Before You Withdraw", s: "What leaving mid-term would cost you, on your own numbers." },
  ] },
  { id: "basic", icon: "🍎", t: "Food, housing and other basic needs", why: "Help near your campus and near you.", tools: [
    { href: "/get-help", t: "Get Help", s: "Food, housing, bills and more near your college or ZIP." },
    { href: `${MYEFF}/kit/food`, t: "Eat well on a little", s: "Food help, SNAP for students and stretching a small budget." },
    { href: `${MYEFF}/kit/housing`, t: "Housing help", s: "If you could lose your place to stay, start here." },
    { href: "/freebies", t: "Freebies", s: "Free software, student prices and money you're owed." },
  ] },
  { id: "staying", icon: "📚", t: "Staying enrolled and academic help", why: "Small moves now keep spring on track.", tools: [
    { href: `${MYEFF}/kit/professor`, t: "Talk to My Professor", s: "A respectful email built from your words." },
    { href: `${MYEFF}/kit/grades`, t: "What grade do I need?", s: "Work out the grade you need to pass or keep your aid." },
    { href: `${MYEFF}/kit/semester`, t: "Semester planner", s: "Your spring, week by week." },
    { href: `${MYEFF}/kit/belong`, t: "Feeling alone on campus", s: "You belong here. Ways to find your people." },
  ] },
  { id: "involved", icon: "🌟", t: "Getting involved with EFF in 2027", why: "Lead on your campus with EFF.", tools: [
    { href: `${MYEFF}/represent/ambassador`, t: "Become an EFF Campus Ambassador", s: "Volunteer on your campus. Free, with training." },
    { href: `${MYEFF}/chapters/join`, t: "Join an EFF chapter", s: "If your school has a chapter recruiting, apply here." },
    { href: "/workshops", t: "REACH Workshops", s: "Host one on your campus or join one." },
  ] },
];

const SHORT: Record<string, string> = { balance: "Balances & holds", scholarships: "Scholarships", emergency: "Emergency help", mind: "Mental health", careers: "Careers", aid: "Financial aid", basic: "Food & housing", staying: "Staying enrolled", involved: "Get involved" };

export default function Toolkit() {
  const [q, setQ] = useState(""); const [hits, setHits] = useState<Hit[]>([]);
  useEffect(() => {
    const t = q.trim(); if (t.length < 2) { setHits([]); return; }
    const h = setTimeout(async () => { try { setHits(((await rpc("eff_campus_search", { p_q: t })) as Hit[] || []).slice(0, 6)); } catch { setHits([]); } }, 250);
    return () => clearTimeout(h);
  }, [q]);

  return (
    <div className="sc rn tk">
      <SiteTop />
      <main>
        <section className="rn-hero"><div className="sc-wrap rn-heroin">
          <span className="rn-kick">REACH Night · Everything Within Reach</span>
          <h1 className="tk-title">Your toolkit for tonight</h1>
          <p className="rn-lead">Keep this page open. As we walk through REACH, every tool is here, sorted by what you told us you wanted to learn. Everything is free.</p>
          <nav className="tk-jump" aria-label="Topics">{TOPICS.map((x) => <a key={x.id} href={`#${x.id}`}>{x.icon} {SHORT[x.id]}</a>)}</nav>
        </div></section>

        <section className="sc-wrap tk-college" id="college">
          <h2>Start with your own college</h2>
          <p>We read every college&rsquo;s own pages for you: emergency money, holds, food, housing, aid appeals and who to ask.</p>
          <label className="sc-field">Your college<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Start typing your college" autoComplete="off" /></label>
          {hits.length ? <ul className="rn-hits">{hits.map((h) => <li key={h.unitid}><Link href={`/my-college/${h.unitid}`}><b>{h.name}</b><span>{[h.city, h.state].filter(Boolean).join(", ")}</span></Link></li>)}</ul> : null}
        </section>

        {TOPICS.map((x) => (
          <section key={x.id} className="sc-wrap tk-topic" id={x.id}>
            <h2><i aria-hidden>{x.icon}</i> {x.t}</h2>
            <p className="tk-why">{x.why}</p>
            <div className="tk-grid">{x.tools.map((tl) => {
              const ext = tl.href.startsWith("http");
              const body = <><b>{tl.t}</b><span>{tl.s}</span><em>Open →</em></>;
              return ext ? <a key={tl.href} className="tk-card" href={tl.href} target="_blank" rel="noopener noreferrer">{body}</a> : <Link key={tl.href} className="tk-card" href={tl.href}>{body}</Link>;
            })}</div>
          </section>
        ))}

        <section className="sc-wrap tk-more">
          <p>Looking for something else? <Link href="/start">Answer 3 questions</Link> or <Link href="/resources">see every resource</Link>.</p>
          <p className="tk-crisis">In crisis? Call or text <a href="tel:988">988</a>, any time. In danger, call <a href="tel:911">911</a>.</p>
        </section>
      </main>
      <SiteFoot />
    </div>
  );
}
