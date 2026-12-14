import Link from "next/link";
import { SiteTop, SiteFoot } from "./myreach/ui";
import { HomeSearch, CollegeFind } from "./Front";
import { RealReachHome } from "./RealReach";
import "./scholarships/scholarships.css";
import "./reach-home.css";
import "./reach-face.css";
import "./home.css";

/* REACH home, rebuilt as the face of the whole program (18 Nov 2026, Shayna: "IT IS CONFUSING ... our reach website
   is the face of reach ... reach is more than just help we offer workshops all kinds of things"). One page, in order:
   what REACH is, help for students, EFF's own financial assistance, REACH Workshops and REACH on Tour, schools and
   partners, leading with REACH, REACH in real life. The menu is the first thing on the page. Every tool and page that
   existed before is still reachable from here or the menu. The old home (scroll film, walkers, REACH Box, extra door
   sections) is in git history before this commit. */

const MYEFF = "https://my.estherfundsfoundation.org";
/* Shayna's REACH photos in the media library (same files as PHOTOS in RealReach.tsx, which is a client module). */
const MEDIA = "https://voljlrqyruluuqrfqwww.supabase.co/storage/v1/object/public/eff-media/2026/";
const HERO = MEDIA + "d6373041-d376-46bc-9701-6a986c796dc8.jpg";
const WS_PHOTO = MEDIA + "eb625356-5cf6-443d-ab38-2d4cc9a1e47e.jpg";

const LETTERS = [
  { l: "R", t: "Reach out", x: "Ask early. Help exists, and it's okay to reach for it before a hard week becomes a crisis." },
  { l: "E", t: "Engage your community", x: "College is people too: classmates, campus offices, ambassadors, your church." },
  { l: "A", t: "Access resources", x: "Aid, food, housing, tutoring and emergency money are there to be used." },
  { l: "C", t: "Care for your mental health", x: "You deserve support before you hit your limit. In a crisis, call or text 988." },
  { l: "H", t: "Hold on", x: "Every finished semester is a win. You're not behind. You're building." },
];

/* The revamp home (14 Dec 2026): Nia asks one question, and every answer is one tap from the right tool. Then the
   college search, the seven areas, and the five-minute walk. Everything that was on the home page before is still
   below it. */
const NEEDS = [
  { href: "/balance", g: "🧾", t: "I owe my school money", s: "A balance or a hold" },
  { href: "/emergency", g: "🚨", t: "Something happened", s: "Rent, a bill, a car" },
  { href: "/get-help", g: "🍎", t: "I need food or a place to stay", s: "Help near your campus" },
  { href: "/scholarships/match", g: "🎓", t: "I need money for school", s: "Scholarships you qualify for" },
  { href: "/experience#ch-c", g: "💜", t: "I'm overwhelmed", s: "One minute to breathe, then a real person" },
  { href: `${MYEFF}/kit`, g: "📚", t: "I'm falling behind", s: "Grades, classes, a plan" },
];
const AREAS = [
  { href: "/emergency", t: "Help right now", s: "Food, rent and bills tonight" },
  { href: "/balance", t: "Balances & holds", s: "See what can come off your bill" },
  { href: "/scholarships", t: "Scholarships & aid", s: "Money you qualify for" },
  { href: "/my-college", t: "My college", s: "6,072 schools, read for you" },
  { href: `${MYEFF}/kit`, t: "Stay enrolled", s: "Grades, classes and plans" },
  { href: `${MYEFF}/lighthouse`, t: "Mind & heart", s: "Stress, belonging, a real person" },
  { href: "/eff-interview-coach", t: "Career & income", s: "Interviews, résumé and work" },
];

const EFF_HELP = [
  { href: "/notify", k: "Reopens January 2027", t: "EFF Emergency Grant", s: "EFF's financial assistance is closed right now. Get an email the day it opens." },
  { href: "/apply/transfer-fee", k: "Financial assistance · 2027", t: "EFF Transfer Fee Assistance", s: "Left with a balance? Don't drop out completely. Transfer somewhere affordable, and EFF covers up to $100 of the application fee." },
  { href: "/screening", k: "Free", t: "Balance Screening", s: "Send us your balance. EFF reviews it like an aid advisor and tells you exactly what to ask your school." },
];

const WORKSHOPS = [
  { href: "/workshop-request", t: "Book REACH on Tour", s: "EFF brings a live, interactive REACH workshop to your school, campus or church." },
  { href: `${MYEFF}/workshop`, t: "Host a REACH workshop", s: "Ambassadors and chapter leaders run a ready-made workshop with phones, games and a big screen." },
  { href: "/workshops", t: "Join a workshop", s: "In the room? Type the code on the screen and play along on your phone." },
];

const PARTNERS = [
  { href: "/campus", t: "REACH for Campuses", s: "Colleges, departments and professors partner with REACH for free." },
  { href: "/for/schools", t: "High schools", s: "Get seniors ready for college, money and the first semester." },
  { href: "/for/colleges", t: "Colleges", s: "Keep students enrolled with REACH tools and workshops." },
  { href: "/for/families", t: "Families", s: "Help your student pay for school and stay in it." },
  { href: "/for/community", t: "Churches & nonprofits", s: "Bring REACH to the students you already serve." },
  { href: "/sponsor", t: "Sponsor REACH", s: "Put your name behind students staying in school." },
];

const LEAD = [
  { href: "/peer", t: "Become a REACH Peer", s: "Learn five moves for when a friend says they're done with school. About half an hour, with a certificate good for one year." },
  { href: "https://represent.estherfundsfoundation.org", t: "Become a Campus Ambassador", s: "Bring REACH to your campus: drives, workshops and care." },
  { href: `${MYEFF}/tiktok`, t: "Join the TikTok team", s: "Make videos that tell students help is out there." },
  { href: "/apply", t: "Apply to EFF", s: "Everything EFF has open right now, in one place." },
];

const ext = (h: string) => /^https?:/.test(h);
function Card({ href, t, s, k }: { href: string; t: string; s: string; k?: string }) {
  const body = <>{k ? <em>{k}</em> : null}<b>{t}</b><span>{s}</span><i aria-hidden="true">→</i></>;
  return ext(href) ? <a className="rx-card" href={href}>{body}</a> : <Link className="rx-card" href={href}>{body}</Link>;
}

export default function Home() {
  return (
    <main className="sc rh rx">
      <SiteTop />

      <section className="hm-hero">
        <div className="sc-wrap hm-heroin">
          <div className="hm-copy">
            <p className="hm-kick">REACH · by Esther Funds Foundation</p>
            <h1>Before you drop out, <span>REACH.</span></h1>
            <p className="hm-lede">Free help for the night college gets hard: what to do next, what to say, and who to ask at your own school.</p>
            <p className="hm-free">Free · no sign-in · stays on your phone</p>
            <p className="hm-firstp"><Link href="/first-time" className="hm-first">First time here? Take the 2-minute tour <i aria-hidden="true">→</i></Link></p>
          </div>
          <div className="hm-nia" aria-hidden="true">
            <p className="hm-bub">Hey, I&rsquo;m Nia. Tell me what&rsquo;s going on.</p>
            <img src="/xp-nia.webp" alt="" width={720} height={1080} />
          </div>
        </div>
      </section>

      <section id="help" className="hm-ask">
        <div className="sc-wrap">
          <div className="hm-askcard">
            <h2>What&rsquo;s going on?</h2>
            <div className="hm-needs">{NEEDS.map((n) => ext(n.href)
              ? <a key={n.t} href={n.href}><i aria-hidden="true">{n.g}</i><span><b>{n.t}</b><small>{n.s}</small></span></a>
              : <Link key={n.t} href={n.href}><i aria-hidden="true">{n.g}</i><span><b>{n.t}</b><small>{n.s}</small></span></Link>)}</div>
          </div>
          <Link href="/experience" className="hm-walk"><span><small>What REACH means</small><b>Take the 5-minute walk through REACH with Nia</b></span><i aria-hidden="true">→</i></Link>
          <Link href="/remind" className="hm-walk remind"><span><small>Never forget it</small><b>Remind me: tell REACH once, get it in your calendar and inbox</b></span><i aria-hidden="true">→</i></Link>
          <Link href="/peer" className="hm-walk peer"><span><small>Worried about a friend?</small><b>Become a REACH Peer: learn how to help them stay</b></span><i aria-hidden="true">→</i></Link>
        </div>
      </section>

      <section className="rx-sec hm-college">
        <div className="sc-wrap">
          <p className="rh-kick">Your college, read for you</p>
          <h2>Start with your own school.</h2>
          <p className="rx-sub">Emergency money, holds, food, housing, aid appeals and who to ask. We read every college&rsquo;s own pages so you don&rsquo;t have to go hunting.</p>
          <CollegeFind />
        </div>
      </section>

      <section className="rx-sec hm-areas">
        <div className="sc-wrap">
          <p className="rh-kick">Everything in REACH</p>
          <h2>Seven places to go.</h2>
          <div className="hm-areagrid">{AREAS.map((n, i) => ext(n.href)
            ? <a key={n.t} href={n.href}><em>{String(i + 1).padStart(2, "0")}</em><b>{n.t}</b><span>{n.s}</span></a>
            : <Link key={n.t} href={n.href}><em>{String(i + 1).padStart(2, "0")}</em><b>{n.t}</b><span>{n.s}</span></Link>)}</div>
          <HomeSearch />
          <p className="rx-more">Not sure where to start? <Link href="/start">Answer 3 questions</Link> · <Link href="/resources">See every resource</Link> · <a href={`${MYEFF}/kit`}>The Survival Kit</a></p>
        </div>
      </section>

      <section id="about" className="rx-sec rx-letters">
        <div className="sc-wrap">
          <p className="rh-kick">What REACH means</p>
          <h2>Five letters for the moment you want to quit.</h2>
          <ol>{LETTERS.map((x) => <li key={x.l}><span aria-hidden="true">{x.l}</span><b>{x.t}</b><p>{x.x}</p></li>)}</ol>
        </div>
      </section>

      <section className="rx-sec rx-eff">
        <div className="sc-wrap">
          <p className="rh-kick">From Esther Funds Foundation</p>
          <h2>EFF&rsquo;s own help.</h2>
          <p className="rx-sub">One free My REACH account for all of it. EFF&rsquo;s financial assistance reopens in January 2027; Balance Screening is open now.</p>
          <div className="rx-grid three">{EFF_HELP.map((n) => <Card key={n.href} {...n} />)}</div>
        </div>
      </section>

      <section id="workshops" className="rx-sec rx-ws">
        <div className="sc-wrap rx-split">
          <div>
            <p className="rh-kick">REACH Workshops</p>
            <h2>Students out of their seats.</h2>
            <p className="rx-sub">REACH Workshops are live, game-show style sessions on money, mental health, staying enrolled and what comes next. Everyone plays on their phone, and every student leaves with a kit of real resources.</p>
            <div className="rx-list">{WORKSHOPS.map((n) => <Card key={n.href} {...n} />)}</div>
          </div>
          <div className="rx-ws-photo" style={{ backgroundImage: `url(${WS_PHOTO})` }} role="img" aria-label="A REACH workshop on campus" />
        </div>
      </section>

      <section id="schools" className="rx-sec">
        <div className="sc-wrap">
          <p className="rh-kick">For schools, families &amp; partners</p>
          <h2>Bring REACH to your students.</h2>
          <div className="rx-grid three">{PARTNERS.map((n) => <Card key={n.href} {...n} />)}</div>
        </div>
      </section>

      <section className="rx-sec rx-lead">
        <div className="sc-wrap">
          <p className="rh-kick">Lead with REACH</p>
          <h2>Be the reason someone stays.</h2>
          <div className="rx-grid three">{LEAD.map((n) => <Card key={n.href} {...n} />)}</div>
        </div>
      </section>

      <RealReachHome />
      <SiteFoot />
    </main>
  );
}
