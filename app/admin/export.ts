/* Export from the Send invites page, made in the browser:
   - a printable QR card: site logo, a QR code with the logo in its middle, the guest's name and the sender's name;
   - the guest's card image (the /og preview in their template, drawn at 2x = 2400 × 1260);
   - a compact 9:16 invitation (1080 × 1920) with the date, venue and a QR code to their link: the template's poster
     (/og/poster, real HTML in a hidden iframe), or, when the owner's own HTML design is on, the first screen of that
     design with a card holding the guest's name and QR code;
   as PNG, JPG or PDF, one guest at a time or many at once (PNG/JPG in a ZIP, PDF with one page per file).
   pdf-lib and fflate are loaded only when an export starts. */
import QRCode from "qrcode";

export type Format = "png" | "jpg" | "pdf";
export type Kind = "story" | "card" | "qr" | "full";
export type Item = { name: string; blob: Blob; w: number; h: number };

export const BRAND = "KilligGrad";
const PRINT_DPI = 300; // PDF page size: the image printed at 300 dpi

/** "chị Ngọc Ánh" -> "chi-ngoc-anh" for file names */
export function slug(text: string) {
  return (
    text
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "guest"
  );
}

const toBlob = (c: HTMLCanvasElement, type: string, q?: number) =>
  new Promise<Blob>((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error("toBlob"))), type, q));

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => fail(new Error("image"));
    img.src = src;
  });
}

let logo: Promise<HTMLImageElement> | null = null;
const siteLogo = () => (logo ??= loadImage("/icon.png"));

function fontFamily() {
  const root = document.querySelector<HTMLElement>("[data-admin-root]") ?? document.body;
  return `${getComputedStyle(root).getPropertyValue("--font-sans").trim() || "system-ui"}, system-ui, sans-serif`;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Biggest font size (down to min) at which text fits in maxW */
function fit(ctx: CanvasRenderingContext2D, text: string, weight: number, start: number, min: number, maxW: number, fam: string) {
  let size = start;
  do {
    ctx.font = `${weight} ${size}px ${fam}`;
    if (ctx.measureText(text).width <= maxW) break;
    size -= 2;
  } while (size > min);
  return size;
}

export type QrText = { to: string; from: string; toLabel: string; fromLabel: string; scan: string };

/** Printable QR card, 1200 × 1500 */
export async function qrCard(link: string, text: QrText): Promise<HTMLCanvasElement> {
  const W = 1200;
  const H = 1500;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  await document.fonts?.ready;
  const fam = fontFamily();
  const ink = "#1a1512";
  const soft = "#6b5b4d";

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#e6ddd0";
  ctx.lineWidth = 4;
  roundRect(ctx, 24, 24, W - 48, H - 48, 36);
  ctx.stroke();

  // Brand row: logo + site name
  const img = await siteLogo().catch(() => null);
  ctx.font = `700 46px ${fam}`;
  const brandW = ctx.measureText(BRAND).width;
  const rowW = (img ? 72 + 20 : 0) + brandW;
  let x = (W - rowW) / 2;
  if (img) {
    ctx.save();
    roundRect(ctx, x, 78, 72, 72, 16);
    ctx.clip();
    ctx.drawImage(img, x, 78, 72, 72);
    ctx.restore();
    x += 92;
  }
  ctx.fillStyle = ink;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(BRAND, x, 116);

  // QR code with the logo in the middle (level H survives the covered centre)
  const Q = 860;
  const qx = (W - Q) / 2;
  const qy = 190;
  const qr = document.createElement("canvas");
  await QRCode.toCanvas(qr, link, { errorCorrectionLevel: "H", margin: 2, width: Q, color: { dark: "#000000", light: "#ffffff" } });
  ctx.drawImage(qr, qx, qy, Q, Q);
  if (img) {
    const L = Math.round(Q * 0.2);
    const lx = W / 2 - L / 2;
    const ly = qy + Q / 2 - L / 2;
    ctx.fillStyle = "#ffffff";
    roundRect(ctx, lx - 14, ly - 14, L + 28, L + 28, 28);
    ctx.fill();
    ctx.save();
    roundRect(ctx, lx, ly, L, L, 22);
    ctx.clip();
    ctx.drawImage(img, lx, ly, L, L);
    ctx.restore();
  }

  // Who it is for, and from whom
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const maxW = W - 160;
  ctx.fillStyle = soft;
  ctx.font = `500 38px ${fam}`;
  ctx.fillText(text.toLabel, W / 2, qy + Q + 80);
  ctx.fillStyle = ink;
  fit(ctx, text.to, 700, 92, 40, maxW, fam);
  ctx.fillText(text.to, W / 2, qy + Q + 180);
  ctx.fillStyle = soft;
  fit(ctx, `${text.fromLabel} ${text.from}`, 500, 44, 28, maxW, fam);
  ctx.fillText(`${text.fromLabel} ${text.from}`, W / 2, qy + Q + 260);
  ctx.font = `400 34px ${fam}`;
  ctx.fillStyle = "#8a7b6c";
  ctx.fillText(text.scan, W / 2, H - 80);
  return c;
}

/** The guest's card image from /og at 2x */
export async function cardImage(ogUrl: string): Promise<HTMLImageElement> {
  const r = await fetch(ogUrl, { cache: "no-store" });
  if (!r.ok) throw new Error(`og ${r.status}`);
  const url = URL.createObjectURL(await r.blob());
  try {
    return await loadImage(url);
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
}

/** Draw a same-origin page that runs app/ShotHelper.tsx: loaded in a hidden iframe of the given size, it draws itself
    at `scale` and posts the image back. */
function shotPage(url: string, width: number, height: number, scale: number): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const f = document.createElement("iframe");
    f.setAttribute("aria-hidden", "true");
    f.tabIndex = -1;
    Object.assign(f.style, { position: "fixed", left: "0", top: "0", width: `${width}px`, height: `${height}px`, opacity: "0", pointerEvents: "none", zIndex: "-1", border: "0" });
    const done = (err?: Error, img?: HTMLImageElement) => {
      clearTimeout(timer);
      window.removeEventListener("message", onMsg);
      f.remove();
      if (err) reject(err);
      else resolve(img!);
    };
    const timer = setTimeout(() => done(new Error("shot timeout")), 60_000);
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== f.contentWindow) return;
      const m = e.data as { kg?: string; blob?: Blob; error?: string };
      if (m.kg === "shot-ready") f.contentWindow?.postMessage({ kg: "shot", scale }, location.origin);
      else if (m.kg === "shot-fail") done(new Error(m.error));
      else if (m.kg === "shot-done" && m.blob) {
        const u = URL.createObjectURL(m.blob);
        loadImage(u)
          .then((img) => done(undefined, img))
          .catch((er) => done(er))
          .finally(() => setTimeout(() => URL.revokeObjectURL(u), 5000));
      }
    };
    window.addEventListener("message", onMsg);
    f.src = url;
    document.body.appendChild(f);
  });
}

/** The whole card as the guest sees it on a phone (430px wide, drawn at up to 3x), envelope already open.
    Loads the guest's link with ?shot=1 in a hidden iframe; app/ShotHelper.tsx inside it draws the page. */
export function fullCard(link: string, width = 430): Promise<HTMLImageElement> {
  // Drawn on the admin's own address: the link may be on the custom domain, and the hidden frame must be same-origin
  const l = new URL(link, location.href);
  const u = new URL(l.pathname + l.search, location.origin);
  u.searchParams.set("shot", "1");
  return shotPage(u.toString(), width, 900, 3);
}

/** The template's 9:16 poster (/og/poster, 540 × 960 drawn at 2x = 1080 × 1920) */
export const poster = (url: string) => shotPage(url, 540, 960, 2);

export type CustomText = { dear: string; to: string; when: string; scan: string };

/** 9:16 image of the owner's own HTML design: its first screen (432 × 768, drawn at 2.5x = 1080 × 1920) as the guest
    sees it (/frame fills in their name), with a card at the bottom holding the guest's name, the date and a QR code
    to their link. The design is put in an iframe with sandbox="allow-same-origin" and NO allow-scripts, so its HTML
    (already cleaned by the server) can be read and drawn here but nothing in it can run. */
export async function customPoster(frameUrl: string, link: string, text: CustomText): Promise<HTMLCanvasElement> {
  const r = await fetch(frameUrl, { cache: "no-store" });
  if (!r.ok) throw new Error(`frame ${r.status}`);
  const html = await r.text();
  const VW = 432;
  const VH = 768;
  const f = document.createElement("iframe");
  f.setAttribute("sandbox", "allow-same-origin");
  f.setAttribute("aria-hidden", "true");
  Object.assign(f.style, { position: "fixed", left: "0", top: "0", width: `${VW}px`, height: `${VH}px`, opacity: "0", pointerEvents: "none", zIndex: "-1", border: "0" });
  try {
    await new Promise<void>((ok) => {
      f.onload = () => ok();
      f.srcdoc = html;
      document.body.appendChild(f);
    });
    const doc = f.contentDocument!;
    const imgs = [...doc.images];
    await Promise.all(imgs.map((img) => (img.complete ? img.decode().catch(() => {}) : new Promise((r2) => ((img.onload = r2), (img.onerror = r2))))));
    await doc.fonts?.ready;
    await new Promise((r2) => setTimeout(r2, 600));
    const { domToCanvas } = await import("modern-screenshot");
    const bg = getComputedStyle(doc.body).backgroundColor;
    const shot = await domToCanvas(doc.documentElement, {
      width: VW,
      height: VH,
      scale: 2.5,
      backgroundColor: bg && bg !== "rgba(0, 0, 0, 0)" ? bg : "#ffffff",
    });
    return await withGuestCard(shot, link, text);
  } finally {
    f.remove();
  }
}

/** Puts a white card with the guest's name, the date and the QR code at the bottom of a 1080 × 1920 image */
async function withGuestCard(shot: HTMLCanvasElement, link: string, text: CustomText) {
  const W = 1080;
  const H = 1920;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(shot, 0, 0, W, H);
  await document.fonts?.ready;
  const fam = fontFamily();
  // soft shade so the card reads on any design
  const g = ctx.createLinearGradient(0, H - 560, 0, H);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,.45)");
  ctx.fillStyle = g;
  ctx.fillRect(0, H - 560, W, 560);
  const x = 56;
  const y = H - 56 - 340;
  const w = W - 112;
  const h = 340;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.25)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, x, y, w, h, 40);
  ctx.fill();
  ctx.restore();
  const Q = 280;
  const qr = document.createElement("canvas");
  await QRCode.toCanvas(qr, link, { errorCorrectionLevel: "H", margin: 1, width: Q, color: { dark: "#000000", light: "#ffffff" } });
  const qx = x + w - Q - 30;
  const qy = y + 30;
  ctx.drawImage(qr, qx, qy, Q, Q);
  const img = await siteLogo().catch(() => null);
  if (img) {
    const L = 56;
    ctx.fillStyle = "#ffffff";
    roundRect(ctx, qx + Q / 2 - L / 2 - 6, qy + Q / 2 - L / 2 - 6, L + 12, L + 12, 14);
    ctx.fill();
    ctx.drawImage(img, qx + Q / 2 - L / 2, qy + Q / 2 - L / 2, L, L);
  }
  const tx = x + 44;
  const maxW = qx - tx - 30;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#6b5b4d";
  ctx.font = `500 36px ${fam}`;
  ctx.fillText(text.dear, tx, y + 84);
  ctx.fillStyle = "#1a1512";
  fit(ctx, text.to, 800, 76, 36, maxW, fam);
  ctx.fillText(text.to, tx, y + 170);
  ctx.fillStyle = "#3a3029";
  fit(ctx, text.when, 600, 34, 22, maxW, fam);
  ctx.fillText(text.when, tx, y + 232);
  ctx.fillStyle = "#8a7b6c";
  fit(ctx, text.scan, 500, 30, 20, maxW, fam);
  ctx.fillText(text.scan, tx, y + 292);
  return c;
}

/** Draw a source on a canvas and encode it (JPG gets a white background) */
export async function encode(src: HTMLCanvasElement | HTMLImageElement, format: Exclude<Format, "pdf"> | "pdf-page") {
  const w = src instanceof HTMLImageElement ? src.naturalWidth : src.width;
  const h = src instanceof HTMLImageElement ? src.naturalHeight : src.height;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(src, 0, 0);
  const blob = format === "png" ? await toBlob(c, "image/png") : await toBlob(c, "image/jpeg", format === "jpg" ? 0.95 : 0.92);
  return { blob, w, h };
}

/** One PDF, one page per image, each page the image's size at 300 dpi */
export async function toPdf(items: Item[]): Promise<Blob> {
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  doc.setTitle(BRAND);
  for (const it of items) {
    const bytes = new Uint8Array(await it.blob.arrayBuffer());
    const img = it.blob.type === "image/png" ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
    const pw = (it.w * 72) / PRINT_DPI;
    const ph = (it.h * 72) / PRINT_DPI;
    doc.addPage([pw, ph]).drawImage(img, { x: 0, y: 0, width: pw, height: ph });
  }
  const out = await doc.save();
  return new Blob([out as BlobPart], { type: "application/pdf" });
}

export async function toZip(items: Item[]): Promise<Blob> {
  const { zipSync } = await import("fflate");
  const files: Record<string, [Uint8Array, { level: 0 }]> = {};
  const used = new Set<string>();
  for (const it of items) {
    let n = it.name;
    for (let i = 2; used.has(n); i++) n = it.name.replace(/(\.\w+)$/, `-${i}$1`);
    used.add(n);
    files[n] = [new Uint8Array(await it.blob.arrayBuffer()), { level: 0 }]; // images are already compressed
  }
  return new Blob([zipSync(files) as BlobPart], { type: "application/zip" });
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
