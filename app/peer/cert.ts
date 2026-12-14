/* The REACH Peer certificate, drawn on a canvas (2200 x 1700, Letter landscape at 200 dpi) so the preview, the
   download and the printed page are the same picture. The EFF logo is the real file (public/eff-logo.png), never
   drawn. The signature is typed, never an image of a signature. Dates print in Eastern Time. */
import { qrMatrix } from "../campus/qr";

export type Cert = { name: string; number: string; code: string; issued_at: string; expires_at: string; status: "valid" | "expired" | "revoked"; days_left?: number; renewal?: boolean; can_renew?: boolean; renames_left?: number };

export const SITE = "https://reach.estherfundsfoundation.org";
export const verifyUrl = (code: string) => `${SITE}/peer/certificate/${code}`;
export const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/New_York" });

/* LinkedIn's "Add to profile" link for a certification. */
export function linkedinUrl(c: Cert) {
  const part = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleDateString("en-US", { ...o, timeZone: "America/New_York" });
  const p = new URLSearchParams({
    startTask: "CERTIFICATION_NAME", name: "REACH Peer", organizationName: "Esther Funds Foundation",
    issueYear: part(c.issued_at, { year: "numeric" }), issueMonth: part(c.issued_at, { month: "numeric" }),
    expirationYear: part(c.expires_at, { year: "numeric" }), expirationMonth: part(c.expires_at, { month: "numeric" }),
    certUrl: verifyUrl(c.code), certId: c.number,
  });
  return `https://www.linkedin.com/profile/add?${p.toString()}`;
}

const W = 2200, H = 1700, SIDE = 600;
const C = { deep: "#2a0a55", purple: "#42127f", violet: "#6a2bc9", night: "#140720", gold: "#c9a227", goldLit: "#e8c65a", lilac: "#d9c8f6", ink: "#1a1226", ink2: "#5e5672", line: "#e6dcf6" };
const HEAD = '"Bricolage Grotesque", "Plus Jakarta Sans", system-ui, sans-serif';
const BODY = '"Plus Jakarta Sans", system-ui, -apple-system, "Segoe UI", sans-serif';
const SERIF = '"Fraunces", Georgia, "Times New Roman", serif';

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
}
/* letter-spaced caps, drawn one letter at a time so every browser spaces them the same */
function spaced(x: CanvasRenderingContext2D, t: string, px: number, py: number, gap: number) {
  let at = px;
  for (const ch of t) { x.fillText(ch, at, py); at += x.measureText(ch).width + gap; }
  return at - px;
}
function wrap(x: CanvasRenderingContext2D, t: string, px: number, py: number, max: number, lh: number) {
  let line = ""; let y = py;
  for (const w of t.split(" ")) {
    const test = line ? `${line} ${w}` : w;
    if (x.measureText(test).width > max && line) { x.fillText(line, px, y); line = w; y += lh; } else line = test;
  }
  if (line) x.fillText(line, px, y);
  return y;
}
function round(x: CanvasRenderingContext2D, px: number, py: number, w: number, h: number, r: number) {
  x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath();
}

export async function drawCert(cv: HTMLCanvasElement, c: Cert) {
  cv.width = W; cv.height = H;
  const x = cv.getContext("2d");
  if (!x) return;
  try {
    await Promise.all([`800 120px ${HEAD}`, `700 40px ${HEAD}`, `500 36px ${BODY}`, `700 36px ${BODY}`, `italic 400 64px ${SERIF}`].map((f) => document.fonts.load(f).catch(() => [])));
  } catch { /* the fallbacks still read well */ }
  const logo = await loadImg("/eff-logo.png");

  /* paper */
  x.fillStyle = "#ffffff"; x.fillRect(0, 0, W, H);
  const wash = x.createRadialGradient(W - 200, 120, 60, W - 200, 120, 1100);
  wash.addColorStop(0, "rgba(106,43,201,.10)"); wash.addColorStop(1, "rgba(106,43,201,0)");
  x.fillStyle = wash; x.fillRect(SIDE, 0, W - SIDE, H);

  /* the purple side */
  const g = x.createLinearGradient(0, 0, SIDE, H);
  g.addColorStop(0, C.violet); g.addColorStop(.42, C.purple); g.addColorStop(.8, C.deep); g.addColorStop(1, C.night);
  x.fillStyle = g; x.fillRect(0, 0, SIDE, H);
  x.fillStyle = C.goldLit; x.fillRect(SIDE - 10, 0, 10, H);

  x.textBaseline = "alphabetic"; x.textAlign = "left";
  x.fillStyle = "#fff"; x.font = `800 150px ${HEAD}`; x.fillText("REACH", 78, 250);
  x.fillStyle = C.lilac; x.font = `500 30px ${BODY}`; x.fillText("by Esther Funds Foundation", 84, 304);
  x.fillStyle = C.goldLit; x.fillRect(84, 356, 120, 6);
  x.fillStyle = C.goldLit; x.font = `700 24px ${BODY}`; spaced(x, "THE FIVE MOVES", 84, 440, 6);
  ["Notice", "Ask", "Listen", "Connect", "Follow up"].forEach((m, i) => {
    const y = 540 + i * 104;
    x.fillStyle = C.goldLit; x.font = `800 34px ${HEAD}`; x.fillText(String(i + 1), 86, y);
    x.fillStyle = "#fff"; x.font = `700 64px ${HEAD}`; x.fillText(m, 140, y + 6);
  });
  x.fillStyle = C.lilac; x.font = `italic 400 34px ${SERIF}`; x.fillText("Before you drop out, REACH.", 84, 1120);

  /* the QR on a white tile */
  const url = verifyUrl(c.code);
  const m = qrMatrix(url); const n = m.length; const tile = 300; const tx = 84, ty = 1190;
  round(x, tx, ty, tile, tile, 26); x.fillStyle = "#fff"; x.fill();
  const cell = Math.floor((tile - 44) / n); const off = Math.round((tile - cell * n) / 2);
  x.fillStyle = C.deep;
  for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) if (m[r][q]) x.fillRect(tx + off + q * cell, ty + off + r * cell, cell, cell);
  x.fillStyle = "#fff"; x.font = `700 28px ${BODY}`; x.fillText("Scan to verify", tx, ty + tile + 54);
  x.fillStyle = C.lilac; x.font = `500 26px ${BODY}`; x.fillText(c.code.replace(/(.{4})(.{4})(.{4})/, "$1 $2 $3"), tx, ty + tile + 92);

  /* the page */
  const L = SIDE + 110, R = W - 110, CW = R - L;
  /* the logo file has a white ground; multiply lets the page show through it */
  if (logo) { x.save(); x.globalCompositeOperation = "multiply"; x.drawImage(logo, R - 230, 70, 230, 230); x.restore(); }
  x.fillStyle = C.gold; x.font = `700 28px ${BODY}`; spaced(x, "CERTIFICATE OF COMPLETION", L, 210, 8);
  x.fillStyle = C.purple; x.font = `800 190px ${HEAD}`; x.fillText("REACH Peer", L - 8, 420);
  x.fillStyle = C.ink2; x.font = `500 42px ${BODY}`; x.fillText("Peer-to-peer college dropout prevention", L, 496);

  x.fillStyle = C.ink2; x.font = `italic 400 44px ${SERIF}`; x.fillText("This certifies that", L, 660);
  let size = 132; x.font = `800 ${size}px ${HEAD}`;
  while (x.measureText(c.name).width > CW && size > 56) { size -= 4; x.font = `800 ${size}px ${HEAD}`; }
  x.fillStyle = C.ink; x.fillText(c.name, L - 4, 812);
  x.fillStyle = C.goldLit; x.fillRect(L, 852, Math.min(CW, Math.max(420, x.measureText(c.name).width)), 8);

  x.fillStyle = C.ink; x.font = `500 38px ${BODY}`;
  wrap(x, "completed REACH Peer Training from Esther Funds Foundation and passed its final check: how to notice when a friend is close to leaving college, ask, listen, connect them to help, and follow up.", L, 950, CW, 58);

  const cols: [string, string][] = [["EARNED", day(c.issued_at)], ["VALID THROUGH", day(c.expires_at)], ["CERTIFICATE", c.number]];
  cols.forEach(([k, v], i) => {
    const cx = L + i * (CW / 3);
    x.fillStyle = C.gold; x.font = `700 24px ${BODY}`; spaced(x, k, cx, 1206, 5);
    x.fillStyle = C.ink; x.font = `700 40px ${HEAD}`; x.fillText(v, cx, 1262);
  });
  x.fillStyle = C.line; x.fillRect(L, 1312, CW, 3);

  x.fillStyle = C.purple; x.font = `italic 400 70px ${SERIF}`; x.fillText("Shayna Vincent", L, 1440);
  x.fillStyle = C.ink2; x.fillRect(L, 1466, 560, 2);
  x.fillStyle = C.ink2; x.font = `500 30px ${BODY}`; x.fillText("Founder & Executive Director", L, 1512);
  x.fillText("Esther Funds Foundation", L, 1552);

  const NX = L + 660, NW = CW - 660;
  x.fillStyle = C.ink2; x.font = `500 25px ${BODY}`;
  const ny = wrap(x, "A REACH Peer is a trained friend, not a counselor or a financial aid officer. Check this certificate at:", NX, 1458, NW, 38);
  const shown = url.replace("https://", ""); let us = 25; x.font = `700 ${us}px ${BODY}`;
  while (x.measureText(shown).width > NW && us > 16) { us -= 1; x.font = `700 ${us}px ${BODY}`; }
  x.fillStyle = C.purple; x.fillText(shown, NX, ny + 40);

  if (c.status !== "valid") {
    x.save(); x.translate(SIDE + (W - SIDE) / 2, H / 2 + 40); x.rotate(-0.2);
    x.textAlign = "center"; x.font = `800 250px ${HEAD}`; x.fillStyle = "rgba(179,18,58,.16)";
    x.fillText(c.status === "expired" ? "EXPIRED" : "WITHDRAWN", 0, 0); x.restore();
  }
}
