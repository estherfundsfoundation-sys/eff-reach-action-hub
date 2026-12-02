"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { call } from "../../myreach/pass";
import { SiteTop, SiteFoot } from "../../myreach/ui";

/* Accepting an Emergency Grant (2 Dec 2026, Shayna: an awarded student has 48 weekday hours to accept).
   The emailed code is the key, so there is no sign-in. eff_reach_accept_public reads the award;
   eff_reach_accept_answer records yes (with who EFF pays and how they take a payment) or "I no longer need it".
   Nothing is taken back automatically when the time passes: National is told and decides. */
type Info = { number: string; program: string; amount: number; by: string | null; accepted_at: string | null; choice: string | null; late: boolean; open: boolean; first_name: string | null; payee: string | null; emergency: string | null; paid: boolean };

const HOW: [string, string][] = [["online", "Online, on their payment page"], ["phone", "By phone, with a card"], ["mail", "A mailed check"], ["zelle", "Zelle"], ["unsure", "I'm not sure yet"]];
const when = (s: string | null) => (s ? new Date(s).toLocaleString("en-US", { timeZone: "America/New_York", weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }) + " Eastern" : "");

export default function Accept({ code }: { code: string }) {
  const [info, setInfo] = useState<Info | null | undefined>(undefined);
  const [choice, setChoice] = useState<"" | "yes" | "no">("");
  const [a, setA] = useState({ payee: "", acct_name: "", account_no: "", pay_how: "", pay_link: "", mail_to: "", zelle: "", note: "", confirm: false });
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [err, setErr] = useState("");
  useEffect(() => {
    call<Info | null>("eff_reach_accept_public", { p_code: code }).then((i) => { setInfo(i); if (i?.payee) setA((x) => ({ ...x, payee: i.payee || "" })); }).catch(() => setInfo(null));
  }, [code]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setState("sending"); setErr("");
    try { await call("eff_reach_accept_answer", { p_code: code, p: { choice, ...a } }); setState("done"); window.scrollTo({ top: 0, behavior: "smooth" }); }
    catch (x) { setErr(x instanceof Error ? x.message : "That didn't send. Try again."); setState("idle"); }
  }
  const set = (k: keyof typeof a, v: string | boolean) => setA({ ...a, [k]: v });
  const field = (k: "payee" | "acct_name" | "account_no" | "pay_link" | "zelle", label: string, ph: string, help?: string) => (
    <label className="sc-field" style={{ color: "var(--i)", fontSize: 16, display: "block", marginTop: 12 }}>
      <span style={{ fontWeight: 700 }}>{label}</span>
      <input value={a[k]} onChange={(e) => set(k, e.target.value)} placeholder={ph} maxLength={k === "pay_link" ? 500 : 160} inputMode={k === "pay_link" ? "url" : undefined} />
      {help ? <span className="sc-small" style={{ display: "block", marginTop: 4 }}>{help}</span> : null}
    </label>
  );
  const done = info && (info.accepted_at || state === "done");
  const said = state === "done" ? choice : info?.choice;
  const money = info ? `$${Number(info.amount).toLocaleString()}` : "";
  const ready = choice === "no" || (choice === "yes" && a.payee.trim().length > 1 && a.pay_how && a.confirm);

  return (
    <main className="sc">
      <SiteTop />
      <div className="sc-wrap">
        <article className="sc-detail" style={{ maxWidth: 680 }}>
          {info === undefined ? <p className="sc-small">Loading…</p> : !info ? (
            <div className="sc-empty"><h2>That link isn&rsquo;t right.</h2><p>Use the button in your email from EFF, or open <Link href="/account">My REACH</Link>.</p></div>
          ) : done ? (
            <div className="sc-empty">
              {said === "no" ? (<>
                <h1 style={{ marginTop: 0 }}>Thank you for telling us{info.first_name ? `, ${info.first_name}` : ""}.</h1>
                <p>We&rsquo;ve noted that you no longer need this grant, so it can help another student. If things change, reply to your email from EFF.</p>
              </>) : (<>
                <h1 style={{ marginTop: 0 }}>It&rsquo;s yours{info.first_name ? `, ${info.first_name}` : ""}.</h1>
                <p>You accepted your {money} {info.program}. EFF now has what it needs to make the payment.</p>
                <p className="sc-note">You&rsquo;ll get an email the moment it&rsquo;s paid. This is a gift, not a loan: you never pay it back.</p>
              </>)}
              <p><Link className="sc-btn" href="/account">Open My REACH</Link></p>
            </div>
          ) : !info.open || info.paid ? (
            <div className="sc-empty"><h2>This grant isn&rsquo;t waiting on you.</h2><p>If you think that&rsquo;s wrong, reply to your email from EFF and we&rsquo;ll look.</p></div>
          ) : (
            <form onSubmit={send}>
              <p className="sc-small" style={{ margin: 0 }}>{info.program} · {info.number}</p>
              <h1 style={{ marginTop: 6 }}>{info.first_name ? `${info.first_name}, your` : "Your"} {money} grant is approved.</h1>
              <p style={{ fontSize: 17, lineHeight: 1.55 }}>One step from you: accept it and tell us who to pay. It takes about two minutes.</p>
              {info.by ? <p className="sc-note" style={info.late ? { color: "#b3123a", fontWeight: 600 } : { fontWeight: 600 }}>
                {info.late ? `The time to accept passed on ${when(info.by)}. You can still answer now, and EFF National will decide.` : `Please accept by ${when(info.by)}.`}</p> : null}
              <section className="sc-step">
                <h2 style={{ fontSize: 18 }}>Do you still need this grant?</h2>
                <div className="sc-pills">
                  <button type="button" className={`sc-pill${choice === "yes" ? " on" : ""}`} aria-pressed={choice === "yes"} onClick={() => setChoice("yes")}>Yes, I accept</button>
                  <button type="button" className={`sc-pill${choice === "no" ? " on" : ""}`} aria-pressed={choice === "no"} onClick={() => setChoice("no")}>I no longer need it</button>
                </div>
                {choice === "no" ? <p className="sc-small">Thank you for being honest. It will go to another student.</p> : null}
              </section>
              {choice === "yes" ? (<>
                <section className="sc-step">
                  <h2 style={{ fontSize: 18 }}>Who should EFF pay?</h2>
                  <p className="sc-small" style={{ marginTop: 0 }}>EFF pays the school, landlord or company directly, so you never have to front the money.</p>
                  {field("payee", "Their name", "Your school, landlord or company")}
                  {field("acct_name", "Name on the account", "Exactly as it appears on the bill or student account")}
                  {field("account_no", "Account or student ID number", "So the payment lands on your account", "No Social Security number, passwords or card numbers.")}
                </section>
                <section className="sc-step">
                  <h2 style={{ fontSize: 18 }}>How do they take a payment from someone else?</h2>
                  <div className="sc-pills">{HOW.map(([k, l]) => <button type="button" key={k} className={`sc-pill${a.pay_how === k ? " on" : ""}`} aria-pressed={a.pay_how === k} onClick={() => set("pay_how", k)}>{l}</button>)}</div>
                  {a.pay_how === "online" ? field("pay_link", "Their payment page", "https://", "Paste the link where a bill can be paid.") : null}
                  {a.pay_how === "mail" ? (
                    <label className="sc-field" style={{ color: "var(--i)", fontSize: 16, display: "block", marginTop: 12 }}><span style={{ fontWeight: 700 }}>Where the check goes</span>
                      <textarea rows={3} maxLength={400} value={a.mail_to} onChange={(e) => set("mail_to", e.target.value)} placeholder="Office name, street, city, state, ZIP" /></label>
                  ) : null}
                  {a.pay_how === "zelle" ? field("zelle", "Zelle phone number or email", "The one their Zelle is under") : null}
                  {a.pay_how === "unsure" ? <p className="sc-small">That&rsquo;s okay. Ask them &ldquo;How can an outside organization pay toward my account?&rdquo; and reply to your EFF email with what they say.</p> : null}
                  <label className="sc-field" style={{ color: "var(--i)", fontSize: 16, display: "block", marginTop: 12 }}><span style={{ fontWeight: 700 }}>Anything else we should know? (optional)</span>
                    <textarea rows={3} maxLength={1000} value={a.note} onChange={(e) => set("note", e.target.value)} placeholder="A due date, a person to ask for, anything that helps the payment go through." /></label>
                </section>
                <section className="sc-step">
                  <label style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 15 }}>
                    <input type="checkbox" checked={a.confirm} onChange={(e) => set("confirm", e.target.checked)} style={{ marginTop: 4 }} />
                    <span>I accept this grant, I still need it for what I applied for, and what I wrote here is true.</span>
                  </label>
                </section>
              </>) : null}
              {err ? <p className="sc-note" style={{ color: "#b3123a", fontWeight: 600 }}>{err}</p> : null}
              <div className="sc-acts" style={{ margin: "18px 0 40px" }}>
                <button className="sc-btn coral" style={{ minHeight: 56, fontSize: 18 }} disabled={state === "sending" || !ready}>{state === "sending" ? "Sending…" : choice === "no" ? "Send my answer" : "Accept my grant"}</button>
              </div>
            </form>
          )}
        </article>
      </div>
      <SiteFoot />
    </main>
  );
}
