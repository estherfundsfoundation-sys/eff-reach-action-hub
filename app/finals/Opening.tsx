"use client";

/* Finals Fuel's opening (29 Nov 2026, Shayna: "i want the website to open up beautifully presented by reach by esther
   funds foundation"). Lights down on the coffeehouse green, "REACH · by Esther Funds Foundation", "presents", "the 2nd
   Annual", then FINALS FUEL with steam and a gold bloom, and the curtain lifts onto the page. About 6.5 seconds, once per
   visit (sessionStorage ff-open), never for reduced motion; a tap, Esc, Enter or Skip ends it, and a safety timer always
   removes it. */
import { useEffect, useState } from "react";

export default function Opening() {
  const [on, setOn] = useState(false);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    let seen = false;
    try { seen = sessionStorage.getItem("ff-open") === "1"; sessionStorage.setItem("ff-open", "1"); } catch { /* private mode */ }
    if (seen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setOn(true);
    document.documentElement.classList.add("ffo-on");
    const t1 = setTimeout(() => setLeaving(true), 6000);
    const t2 = setTimeout(() => close(), 7200);
    const key = (e: KeyboardEvent) => { if (["Escape", "Enter", " "].includes(e.key)) close(); };
    window.addEventListener("keydown", key);
    return () => { clearTimeout(t1); clearTimeout(t2); window.removeEventListener("keydown", key); document.documentElement.classList.remove("ffo-on"); };
  }, []);
  function close() { setOn(false); document.documentElement.classList.remove("ffo-on"); }
  if (!on) return null;
  return (
    <div className={`ffo${leaving ? " out" : ""}`} onClick={close} role="dialog" aria-label="Finals Fuel, presented by REACH by Esther Funds Foundation">
      <div className="ffo-glow" aria-hidden="true" />
      <div className="ffo-beans" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ left: `${(i * 8.3 + 4) % 96}%`, animationDelay: `${(i % 6) * 0.35}s` }} />)}</div>
      <div className="ffo-in">
        <div className="ffo-brand"><b>REACH</b><span>by Esther Funds Foundation</span></div>
        <div className="ffo-pres">presents</div>
        <div className="ffo-annual">the 2nd Annual</div>
        <div className="ffo-title">
          <span className="ffo-steam" aria-hidden="true"><i /><i /><i /></span>
          FINALS <em>FUEL</em>
        </div>
        <div className="ffo-tag">Starbucks mass giveaway · college students around the country</div>
      </div>
      <button className="ffo-skip" onClick={(e) => { e.stopPropagation(); close(); }}>Skip intro</button>
    </div>
  );
}
