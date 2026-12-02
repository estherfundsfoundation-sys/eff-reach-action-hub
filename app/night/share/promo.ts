/* Personal REACH Night graphics (Shayna, 2 Dec 2026): each ambassador's story (1080x1920) and post (1080x1350), drawn in
   the browser with their first name and a QR code to their own link. Nothing is uploaded. */
import { qrMatrix } from "../../campus/qr";

export type Kind = "story" | "post";
const SIZE: Record<Kind, [number, number]> = { story: [1080, 1920], post: [1080, 1350] };
const P = { deep: "#1C0838", purple: "#42127F", lit: "#6B2BD1", lilac: "#C9B2F0", coral: "#FF6B5B", cream: "#FFF7EE", white: "#FFFFFF" };
const FONT = "'Plus Jakarta Sans', system-ui, sans-serif";

function img(src: string) {
  return new Promise<HTMLImageElement | null>((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
}

function fit(ctx: CanvasRenderingContext2D, text: string, weight: number, max: number, start: number) {
  let s = start;
  while (s > 20) { ctx.font = `${weight} ${s}px ${FONT}`; if (ctx.measureText(text).width <= max) break; s -= 2; }
  return s;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

export async function drawNight(kind: Kind, first: string, link: string): Promise<HTMLCanvasElement> {
  try { await document.fonts?.ready; } catch { /* none */ }
  const [W, H] = SIZE[kind]; const story = kind === "story";
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const ctx = c.getContext("2d")!;

  // night sky
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, P.deep); g.addColorStop(0.55, P.purple); g.addColorStop(1, "#2A0A55");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const glow = (x: number, y: number, r: number, col: string) => { const rg = ctx.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, col); rg.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H); };
  glow(W * 0.85, H * 0.12, W * 0.7, "rgba(255,107,91,0.28)");
  glow(W * 0.1, H * 0.75, W * 0.8, "rgba(107,43,209,0.55)");
  // stars, same every time for the same name
  let seed = 7; for (const ch of first) seed = (seed * 31 + ch.charCodeAt(0)) % 100003;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < (story ? 140 : 100); i++) { ctx.globalAlpha = 0.25 + rnd() * 0.6; ctx.fillStyle = P.white; ctx.beginPath(); ctx.arc(rnd() * W, rnd() * H, rnd() * 2.4 + 0.6, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = 1;

  ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  const cx = W / 2; const pad = 90; let y = story ? 250 : 120;

  // invited by
  const inv = `${first} invited you`;
  ctx.fillStyle = P.coral; ctx.font = `800 ${fit(ctx, inv.toUpperCase(), 800, W - pad * 2, story ? 46 : 40)}px ${FONT}`;
  ctx.fillText(inv.toUpperCase(), cx, y);
  y += story ? 160 : 135;

  // title
  ctx.fillStyle = P.white; ctx.font = `800 ${story ? 150 : 140}px ${FONT}`; ctx.fillText("REACH", cx, y);
  y += story ? 135 : 125;
  ctx.fillStyle = P.lilac; ctx.font = `800 ${story ? 150 : 140}px ${FONT}`; ctx.fillText("NIGHT", cx, y);
  y += story ? 80 : 64;
  ctx.fillStyle = P.cream; ctx.font = `600 ${story ? 46 : 40}px ${FONT}`; ctx.fillText("Everything Within Reach", cx, y);
  y += story ? 70 : 58;
  ctx.fillStyle = P.white; ctx.font = `500 ${story ? 36 : 31}px ${FONT}`;
  ctx.fillText("A free virtual workshop for college students", cx, y);

  // date pill
  y += story ? 60 : 44;
  const date = "MON, DEC 14 · 7 PM ET · ONLINE";
  ctx.font = `800 ${story ? 38 : 33}px ${FONT}`; const dw = ctx.measureText(date).width + 80; const dh = story ? 84 : 72;
  ctx.fillStyle = P.coral; roundRect(ctx, cx - dw / 2, y, dw, dh, dh / 2); ctx.fill();
  ctx.fillStyle = P.white; ctx.fillText(date, cx, y + dh / 2 + (story ? 13 : 11));
  y += dh + (story ? 70 : 44);

  // what they get (story only has room)
  if (story) {
    ctx.font = `600 36px ${FONT}`; ctx.fillStyle = P.cream;
    for (const line of ["✦ Every free resource for college students", "✦ Help made for your own college", "✦ Giveaways for students who attend live"]) { ctx.fillText(line, cx, y); y += 52; }
    y += 16;
  }

  // QR card
  const qs = story ? 360 : 320; const cardW = qs + 80; const cardH = qs + (story ? 150 : 130);
  const cardX = cx - cardW / 2;
  ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 40; ctx.fillStyle = P.white; roundRect(ctx, cardX, y, cardW, cardH, 36); ctx.fill(); ctx.shadowBlur = 0;
  const m = qrMatrix(link); const n = m.length; const cell = Math.floor(qs / n); const qx = cx - (cell * n) / 2; const qy = y + 40;
  ctx.fillStyle = P.deep; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (m[r][k]) ctx.fillRect(qx + k * cell, qy + r * cell, cell, cell);
  ctx.fillStyle = P.purple; ctx.font = `800 ${story ? 38 : 33}px ${FONT}`; ctx.fillText("Scan to register free", cx, y + cardH - (story ? 48 : 40));
  y += cardH + (story ? 60 : 44);

  // short link
  const short = link.replace(/^https?:\/\//, "");
  ctx.fillStyle = P.white; ctx.font = `700 ${fit(ctx, short, 700, W - pad * 2, story ? 34 : 30)}px ${FONT}`; ctx.fillText(short, cx, y);

  // footer: the EFF seal on a white badge, then the name, under the link
  const logo = await img("/eff-logo.png");
  const s = story ? 88 : 80; const by = y + (story ? 34 : 26);
  ctx.fillStyle = P.white; ctx.beginPath(); ctx.arc(cx, by + s / 2, s / 2 + 8, 0, Math.PI * 2); ctx.fill();
  if (logo) { ctx.save(); ctx.beginPath(); ctx.arc(cx, by + s / 2, s / 2, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(logo, cx - s / 2, by, s, s); ctx.restore(); }
  ctx.fillStyle = P.lilac; ctx.font = `600 ${story ? 30 : 25}px ${FONT}`; ctx.fillText("REACH by Esther Funds Foundation", cx, by + s + (story ? 54 : 44));
  return c;
}

export async function saveNight(kind: Kind, first: string, link: string) {
  const c = await drawNight(kind, first, link);
  const blob: Blob | null = await new Promise((r) => c.toBlob(r, "image/png"));
  if (!blob) return;
  const name = `reach-night-${kind}-${first.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
  const file = new File([blob], name, { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
  if (nav.canShare?.({ files: [file] })) { try { await nav.share({ files: [file] }); return; } catch { /* fall back to download */ } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
