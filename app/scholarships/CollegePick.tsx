"use client";

import { useEffect, useState } from "react";
import { rpc, readCollege, writeCollege, type College } from "./lib";

/* One college picker for Scholarships: type a few letters, tap your school. It searches every US college
   (MyEFF eff_campus_search, 6,072 of them) and remembers the pick on this phone ("reach-my-college"), so
   Match me and the directory both know which college's own scholarships to show. Nothing is sent to EFF. */
type Hit = { unitid: number; name: string; city: string | null; state: string | null };

export function CollegePick({ value, onChange, label = "Your college", hint, placeholder = "Start typing your school" }: {
  value: College | null; onChange: (c: College | null) => void; label?: string; hint?: string; placeholder?: string;
}) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [none, setNone] = useState(false);

  useEffect(() => {
    const v = q.trim();
    if (v.length < 3) { setHits([]); setNone(false); return; }
    const t = setTimeout(() => {
      rpc<Hit[]>("eff_campus_search", { p_q: v }, 0)
        .then((h) => { setHits((h || []).slice(0, 7)); setNone(!(h || []).length); })
        .catch(() => { setHits([]); setNone(false); });
    }, 220);
    return () => clearTimeout(t);
  }, [q]);

  if (value) {
    return (
      <div className="sc-col on">
        <span className="sc-col-l">{label}</span>
        <div className="sc-col-row">
          <b>{value.name}</b>{value.state ? <span>{value.state}</span> : null}
          <button type="button" className="sc-col-x" onClick={() => { writeCollege(null); onChange(null); }}>Change</button>
        </div>
      </div>
    );
  }
  return (
    <div className="sc-col">
      <label className="sc-field">{label}
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} autoComplete="off" aria-describedby={hint ? "sc-col-hint" : undefined} />
      </label>
      {hint ? <p className="sc-small" id="sc-col-hint" style={{ margin: "6px 0 0" }}>{hint}</p> : null}
      {hits.length ? (
        <ul className="sc-col-hits">
          {hits.map((h) => (
            <li key={h.unitid}>
              <button type="button" onClick={() => { const c = { unitid: h.unitid, name: h.name, state: h.state }; writeCollege(c); onChange(c); setQ(""); setHits([]); }}>
                <b>{h.name}</b><span>{[h.city, h.state].filter(Boolean).join(", ")}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : none ? <p className="sc-small" style={{ margin: "6px 0 0" }}>No college by that name. Try fewer letters, or the name without &ldquo;The&rdquo;.</p> : null}
    </div>
  );
}

/* For pages that only need to know the remembered college once they are in the browser. */
export function useCollege(): [College | null, (c: College | null) => void, boolean] {
  const [c, setC] = useState<College | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => { setC(readCollege()); setReady(true); }, []);
  return [c, setC, ready];
}
