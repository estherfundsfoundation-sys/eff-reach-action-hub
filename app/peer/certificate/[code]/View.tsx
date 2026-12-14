"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SiteTop, SiteFoot } from "../../../myreach/ui";
import { rpc } from "../../../scholarships/lib";
import { day, type Cert } from "../../cert";
import { CertImage, CertActions } from "../../CertParts";
import { MOVES, PROMISES } from "../../content";

/* The page a certificate's QR code and link open. Anyone can read it: it says whether the certificate is real and
   still current, shows the certificate, and says plainly what a REACH Peer is and is not. Only the name, the dates
   and the number are shown; no email. */
type Found = Cert & { found: boolean };

export default function View({ code }: { code: string }) {
  const [c, setC] = useState<Found | null | undefined>(undefined);
  const [src, setSrc] = useState("");
  useEffect(() => {
    let on = true;
    rpc<Found>("eff_reach_peer_verify", { p_code: code }).then((r) => { if (on) setC(r && r.found ? r : null); }).catch(() => { if (on) setC(null); });
    return () => { on = false; };
  }, [code]);
  return (
    <main className="sc ft pe">
      <SiteTop />
      <section className="ft-stage">
        <div className="ft-wrap">
          <div className="ft-top pe-noprint"><p className="ft-kick">REACH Peer</p><p className="ft-count">Certificate check</p></div>
          <div className="ft-card">
            {c === undefined ? <p className="ft-p" role="status">Checking…</p> : null}
            {c === null ? (<>
              <p className="pe-status none"><i aria-hidden="true">?</i><span>We couldn&rsquo;t find a certificate with this code.</span></p>
              <h1 className="ft-h pe-h">Check the link.</h1>
              <p className="ft-p">The code is 12 letters and numbers. If someone gave you this link, ask them to send it again from their certificate.</p>
            </>) : null}
            {c ? (<>
              <p className={`pe-status ${c.status} pe-noprint`}><i aria-hidden="true">{c.status === "valid" ? "✓" : "!"}</i>
                <span>{c.status === "valid" ? `This certificate is real and current. Valid through ${day(c.expires_at)}.` : c.status === "expired" ? `This certificate is real, and it ended on ${day(c.expires_at)}. It can be renewed by taking the final check again.` : "This certificate was withdrawn by Esther Funds Foundation and is no longer valid."}</span></p>
              <h1 className="ft-h pe-h pe-noprint">{c.name}</h1>
              <p className="ft-p pe-noprint">REACH Peer · earned {day(c.issued_at)} · certificate {c.number}</p>
              <CertImage cert={c} onReady={setSrc} />
              {c.status === "valid" ? <CertActions cert={c} src={src} /> : null}
            </>) : null}
            <div className="pe-noprint">
              <h2 className="pe-sub">What a REACH Peer is</h2>
              <p className="ft-p">Someone who finished REACH Peer Training from Esther Funds Foundation and got every answer right on its final check. It teaches five moves for when a friend is close to leaving college.</p>
              <ol className="pe-moves">{MOVES.map((m, i) => <li key={m}><em>{i + 1}</em>{m}</li>)}</ol>
              <ul className="ft-rows light pe-promise">{PROMISES.map((p) => <li key={p}><span>{p}</span></li>)}</ul>
              <p className="ft-fine">It is not a counseling, advising or financial aid credential. The certificate is good for one year and is renewed by passing the final check again.</p>
              <div className="ft-acts"><Link className="ft-btn pe-go" href="/peer">Take the training →</Link></div>
            </div>
          </div>
          <p className="ft-skip pe-noprint"><Link href="/">Go to REACH</Link></p>
        </div>
      </section>
      <SiteFoot />
    </main>
  );
}
