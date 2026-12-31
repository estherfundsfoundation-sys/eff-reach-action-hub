"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { readPass } from "./pass";
import "./skin.css";

/* The REACH site bar: Emergency always first, three main tabs, and everything else
   under Menu so the bar never runs off the screen (Shayna, 9 Oct 2026). On a phone only
   Emergency, Sign in and Menu show; the menu then lists every tab. */
export const NAV = [
  { href: "/emergency", label: "Emergency" },
  { href: "/#help", label: "Get help" },
  { href: "/#workshops", label: "Workshops" },
  { href: "/scholarships", label: "Pay for school" },
  { href: "/#schools", label: "For schools & partners" },
  { href: "/apply", label: "Apply to EFF" },
];
/* The revamp (14 Dec 2026): one header on every page. REACH pill, the areas on a wide screen, Menu, and SOS always in
   reach. The menu is grouped into the same seven areas as the home page, then REACH's programs. Every page that was in
   the old menu is still here; nothing was taken out. */
const MYEFF = "https://my.estherfundsfoundation.org";
const GROUPS = [
  { t: "Help right now", items: [
    { href: "/emergency", label: "Emergency plan" }, { href: "/get-help", label: "Food, housing & help near me" }, { href: "/emergency-aid", label: "Campus emergency aid lookup" }, { href: `${MYEFF}/lighthouse`, label: "Talk to a person" } ] },
  { t: "Balances & holds", items: [
    { href: "/balance", label: "Balance Review" }, { href: "/owed", label: "What you may be owed" }, { href: "/holdup", label: "HOLD UP: clear a hold" }, { href: "/screening", label: "Balance Screening" } ] },
  { t: "Scholarships & aid", items: [
    { href: "/scholarships", label: "Scholarships" }, { href: "/scholarships/match", label: "Match me" }, { href: "/apply-with-me", label: "Apply With Me" },
    { href: "/aid-explained", label: "Financial aid, explained" }, { href: "/aid-moves", label: "Financial aid moves" }, { href: "/freebies", label: "Freebies" }, { href: "/apply", label: "Apply to EFF" } ] },
  { t: "My college", items: [
    { href: "/my-college", label: "My college's guide" }, { href: "/apply-with-me/college", label: "Apply to college" } ] },
  { t: "Stay enrolled", items: [
    { href: "/remind", label: "Remind me (never forget it)" }, { href: "/my-way", label: "My Way: ADHD & autism tools" }, { href: `${MYEFF}/kit`, label: "The Survival Kit" }, { href: "/start", label: "Start here" }, { href: "/resources", label: "All resources" } ] },
  { t: "Mind & heart", items: [
    { href: "/experience#ch-c", label: "One minute to breathe" }, { href: "https://selah.estherfundsfoundation.org", label: "Selah" }, { href: `${MYEFF}/kit/belong`, label: "You Belong Here" }, { href: `${MYEFF}/journey`, label: "Journey" } ] },
  { t: "Career & income", items: [
    { href: "/eff-interview-coach", label: "Mock Interview Coach" }, { href: "/practice", label: "Practice the Conversation" }, { href: "/resume", label: "Résumé Builder" } ] },
  { t: "REACH programs", items: [
    { href: "/first-time", label: "First time here? Take the tour" }, { href: "/peer", label: "REACH Peer training (certificate)" }, { href: "/experience", label: "Walk through REACH with Nia" }, { href: "/workshops", label: "REACH Workshops" }, { href: "/workshop-request", label: "Book REACH on Tour" }, { href: "/campus", label: "REACH for Campuses" },
    { href: "/for/families", label: "For families" }, { href: "/for/schools", label: "For schools & colleges" }, { href: "/organizations", label: "Organizations" },
    { href: "/sponsor", label: "Sponsor REACH" }, { href: "https://represent.estherfundsfoundation.org", label: "Campus Ambassadors" }, { href: `${MYEFF}/tiktok`, label: "TikTok team" } ] },
];
const BAR = [
  { href: "/balance", label: "Balances & holds" }, { href: "/scholarships", label: "Scholarships & aid" }, { href: "/my-college", label: "My college" }, { href: "/workshops", label: "Workshops" },
];
const SOS = [
  { href: "tel:988", t: "Call 988", s: "Suicide & Crisis Lifeline, any time" },
  { href: "sms:988", t: "Text 988", s: "If talking is too much right now" },
  { href: "sms:741741?&body=HOME", t: "Text HOME to 741741", s: "Crisis Text Line" },
  { href: "tel:911", t: "Call 911", s: "If you're in danger" },
  { href: "/emergency", t: "Make an emergency plan", s: "Rent, a bill, a car, food. Step by step." },
  { href: `${MYEFF}/lighthouse`, t: "Ask a person at EFF", s: "Private. A real person answers." },
];
const A = ({ href, children, ...rest }: { href: string; children: React.ReactNode } & Record<string, unknown>) =>
  /^(https?:|tel:|sms:)/.test(href) ? <a href={href} {...rest}>{children}</a> : <Link href={href} {...rest}>{children}</Link>;

export function SiteTop({ on }: { on?: string }) {
  const [signed, setSigned] = useState(false);
  const [open, setOpen] = useState(false);
  const [sos, setSos] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const up = () => setSigned(Boolean(readPass()));
    up(); window.addEventListener("reach-pass", up);
    return () => window.removeEventListener("reach-pass", up);
  }, []);
  useEffect(() => {
    if (!open && !sos) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); setSos(false); } };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open, sos]);
  const cur = (h: string) => (on === h ? "on" : "");
  return (
    <>
    <header className="rk-top">
      <div className="rk-bar" ref={box}>
        <Link className="rk-brand" href="/" aria-label="REACH home">REACH<small>by Esther Funds Foundation</small></Link>
        <nav className="rk-links" aria-label="REACH">{BAR.map((n) => <Link key={n.href} href={n.href} className={cur(n.href)} aria-current={on === n.href ? "page" : undefined}>{n.label}</Link>)}</nav>
        <span className="rk-right">
          <Link href="/account" className="rk-acct">{signed ? "My REACH" : "Sign in"}</Link>
          <Link href="/apply/emergency-grant" className={`rk-fund ${cur("/apply/emergency-grant")}`}><span className="l">Apply for funding</span><span className="s">Apply</span></Link>
          <button type="button" className="rk-menu" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(!open)}><i aria-hidden="true" /><i aria-hidden="true" />Menu</button>
          <button type="button" className="rk-sos" onClick={() => setSos(true)}>SOS</button>
        </span>
      </div>
    </header>
      {/* The sheets sit outside the header: its backdrop-filter would trap a fixed panel inside the bar. */}
      {open ? (
        <div className="rk-sheet" role="dialog" aria-modal="true" aria-label="Menu" onClick={() => setOpen(false)}>
          <div className="rk-panel" onClick={(e) => e.stopPropagation()}>
            <div className="rk-phead"><b>Where do you want to go?</b><button type="button" onClick={() => setOpen(false)} aria-label="Close menu">✕</button></div>
            <div className="rk-groups">{GROUPS.map((g) => (
              <div key={g.t} className="rk-group"><p>{g.t}</p>{g.items.map((n) => <A key={n.href + n.label} href={n.href} className={cur(n.href)} onClick={() => setOpen(false)}>{n.label}</A>)}</div>
            ))}</div>
            <div className="rk-pfoot"><Link href="/account" onClick={() => setOpen(false)}>{signed ? "My REACH" : "Sign in"}</Link><span>In crisis? Call or text <a href="tel:988">988</a></span></div>
          </div>
        </div>
      ) : null}
      {sos ? (
        <div className="rk-sheet sos" role="dialog" aria-modal="true" aria-label="Help right now" onClick={() => setSos(false)}>
          <div className="rk-sospanel" onClick={(e) => e.stopPropagation()}>
            <h2>You&rsquo;re not alone right now.</h2>
            {SOS.map((x) => <A key={x.t} href={x.href}><b>{x.t}</b><span>{x.s}</span></A>)}
            <button type="button" onClick={() => setSos(false)}>Close</button>
          </div>
        </div>
      ) : null}
    </>
  );
}

export function SiteFoot() {
  return (
    <footer className="rk-foot">
      <div className="rk-footin">
        <div className="rk-fbrand"><b>REACH</b><p>Reach out. Engage your community. Access resources. Care for your mental health. Hold on.</p><p className="rk-fline">Before you drop out, REACH.</p></div>
        <div className="rk-fcols">{GROUPS.map((g) => <div key={g.t}><p>{g.t}</p>{g.items.map((n) => <A key={n.href + n.label} href={n.href}>{n.label}</A>)}</div>)}</div>
        <p className="rk-fcrisis">In immediate danger, call <a href="tel:911">911</a>. In crisis, call or text <a href="tel:988">988</a>, any time.</p>
        <p className="rk-ffine">REACH is free, from <a href="https://www.estherfundsfoundation.org">Esther Funds Foundation</a>, the world&rsquo;s first faith-based college dropout prevention movement. We teach and navigate. Your school makes the decisions. · <Link href="/account">My REACH</Link> · <Link href="/holdup">HOLD UP</Link> · <Link href="/for/colleges">For colleges</Link> · <Link href="/for/community">For churches &amp; nonprofits</Link></p>
      </div>
    </footer>
  );
}
