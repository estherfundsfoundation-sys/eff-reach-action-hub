"use client";

import { useEffect, useRef, useState } from "react";
import { drawCert, verifyUrl, linkedinUrl, day, type Cert } from "./cert";

/* The certificate as a picture, with the things people do with one: save it, print it, share it, add it to LinkedIn.
   The same drawing is used on /peer and on the public page a QR code opens. */
export function CertImage({ cert, onReady }: { cert: Cert; onReady?: (url: string) => void }) {
  const [src, setSrc] = useState("");
  const cb = useRef(onReady); cb.current = onReady;
  useEffect(() => {
    let on = true;
    const cv = document.createElement("canvas");
    drawCert(cv, cert).then(() => { if (!on) return; const u = cv.toDataURL("image/png"); setSrc(u); cb.current?.(u); }).catch(() => { /* the facts are still on the page in words */ });
    return () => { on = false; };
  }, [cert]);
  return src
    ? <img className="pe-certimg pe-print" src={src} width={2200} height={1700} alt={`REACH Peer certificate for ${cert.name}. Earned ${day(cert.issued_at)}, valid through ${day(cert.expires_at)}. Certificate ${cert.number}.`} />
    : <div className="pe-certimg wait" role="status">Drawing your certificate…</div>;
}

export function CertActions({ cert, src }: { cert: Cert; src: string }) {
  const [msg, setMsg] = useState("");
  const file = async () => new File([await (await fetch(src)).blob()], `REACH-Peer-${cert.number}.png`, { type: "image/png" });
  async function save() {
    const a = document.createElement("a"); a.href = src; a.download = `REACH-Peer-${cert.number}.png`; a.click();
  }
  async function share() {
    const url = verifyUrl(cert.code);
    try {
      const f = await file();
      if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], title: "REACH Peer", text: "I’m a certified REACH Peer. I learned how to help a friend stay in school.", url }); return; }
      if (navigator.share) { await navigator.share({ title: "REACH Peer", text: "I’m a certified REACH Peer. I learned how to help a friend stay in school.", url }); return; }
      await navigator.clipboard.writeText(url); setMsg("Link copied.");
    } catch { /* she closed the share sheet */ }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(verifyUrl(cert.code)); setMsg("Link copied."); } catch { setMsg(verifyUrl(cert.code)); }
  }
  return (
    <>
      <div className="ft-acts pe-noprint">
        <button type="button" className="ft-btn" onClick={save} disabled={!src}>Save the picture</button>
        <button type="button" className="ft-btn ghost" onClick={() => window.print()} disabled={!src}>Print or save as PDF</button>
        <button type="button" className="ft-btn ghost" onClick={share} disabled={!src}>Share</button>
        <a className="ft-btn ghost" href={linkedinUrl(cert)} target="_blank" rel="noopener noreferrer">Add to LinkedIn</a>
        <button type="button" className="ft-btn ghost" onClick={copy}>Copy the link</button>
      </div>
      {msg ? <p className="ft-fine pe-noprint" role="status">{msg}</p> : null}
    </>
  );
}
