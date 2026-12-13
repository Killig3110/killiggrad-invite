/* The recap video, made entirely in the browser (no server, no upload): a 1080x1920 canvas is animated in real
   time and recorded with MediaRecorder. Intro card, then each photo (blurred fill + Ken Burns zoom) with wishes
   rising over it like live-stream comments, then the numbers, then a thank-you card.
   Photos are read through this site's own routes (?raw=1) so the canvas isn't tainted. */

export type VideoInput = {
  photos: { raw: string; caption: string }[];
  wishes: { who: string; body: string }[];
  kicker: string;
  title: string;
  date: string;
  stats: { n: number; label: string }[];
  thanks: string;
  signature: string;
  live: string;
  colors: { paper: string; ink: string; accent: string; onAccent: string };
  /** CSS font-family list for headings (the template's font) */
  headFont: string;
  /** Template id: each one frames the photos its own way (see frameUnder / frameOver) */
  style: string;
};

const W = 1080;
const H = 1920;
const FPS = 30;
const INTRO = 3;
const PER_PHOTO = 2.8;
const FADE = 0.6;
const STATS = 4;
const OUTRO = 4;
const MAX_PHOTOS = 16;
const WISH_EVERY = 1.5;
const WISH_LIFE = 6;
const BODY = "system-ui,-apple-system,'Segoe UI',Roboto,sans-serif";

/** A format this browser can record: MP4 first (Safari, recent Chrome; plays everywhere), then WebM */
export function videoType(): string | null {
  if (typeof MediaRecorder === "undefined" || typeof HTMLCanvasElement === "undefined" || !("captureStream" in HTMLCanvasElement.prototype)) return null;
  for (const t of ["video/mp4;codecs=avc1.42E01E", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"]) {
    if (MediaRecorder.isTypeSupported(t)) return t;
  }
  return null;
}

async function loadBitmap(url: string): Promise<ImageBitmap | null> {
  try {
    const r = await fetch(url, { credentials: "same-origin" });
    if (!r.ok) return null;
    return await createImageBitmap(await r.blob(), { imageOrientation: "from-image" });
  } catch {
    return null;
  }
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, maxLines: number): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const tryLine = line ? `${line} ${w}` : w;
    if (ctx.measureText(tryLine).width <= width || !line) line = tryLine;
    else {
      lines.push(line);
      line = w;
      if (lines.length === maxLines) break;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length) {
    let last = lines[maxLines - 1];
    while (last.length > 1 && ctx.measureText(last + "…").width > width) last = last.slice(0, -1);
    lines[maxLines - 1] = last + "…";
  }
  return lines;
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

/* ---------- One frame per template ---------- */
const RADIUS: Record<string, number> = { film: 4, diary: 2, terminal: 6, timetable: 2, trailer: 2, viewfinder: 6, cute: 44, schoolyard: 30 };
const MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";

/** Drawn behind the photo: paper, borders */
function frameUnder(ctx: CanvasRenderingContext2D, style: string, x: number, y: number, w: number, h: number) {
  ctx.save();
  switch (style) {
    case "film": // film strip with perforations
      ctx.fillStyle = "#181412";
      ctx.fillRect(x - 70, y - 30, w + 140, h + 60);
      ctx.fillStyle = "#efe5d3";
      for (let k = y - 10; k < y + h + 20; k += 46) {
        roundRect(ctx, x - 52, k, 26, 22, 4);
        ctx.fill();
        roundRect(ctx, x + w + 26, k, 26, 22, 4);
        ctx.fill();
      }
      break;
    case "diary": // polaroid
      ctx.fillStyle = "#fff";
      ctx.shadowColor = "rgba(0,0,0,.35)";
      ctx.shadowBlur = 30;
      ctx.fillRect(x - 28, y - 28, w + 56, h + 150);
      break;
    case "timetable": // notebook page with a red margin
      ctx.fillStyle = "#fbfaff";
      ctx.fillRect(x - 70, y - 30, w + 100, h + 60);
      ctx.fillStyle = "rgba(58,111,247,.2)";
      for (let k = y - 30; k < y + h + 30; k += 44) ctx.fillRect(x - 70, k, w + 100, 2);
      ctx.fillStyle = "#e63946";
      ctx.fillRect(x - 40, y - 30, 4, h + 60);
      break;
    case "terminal": // window with a title bar
      ctx.fillStyle = "#19212c";
      roundRect(ctx, x - 6, y - 64, w + 12, h + 70, 14);
      ctx.fill();
      ["#ff5f56", "#ffbd2e", "#27c93f"].forEach((c, k) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(x + 30 + k * 34, y - 32, 11, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = "#5af78e";
      ctx.font = `500 28px ${MONO}`;
      ctx.textAlign = "left";
      ctx.fillText("~/graduation $ ./recap", x + 140, y - 22);
      break;
    case "schoolyard":
      ctx.fillStyle = "#ffc531";
      roundRect(ctx, x - 22, y - 22, w + 44, h + 44, 44);
      ctx.fill();
      break;
    case "cute":
      ctx.fillStyle = "#ffd6e3";
      roundRect(ctx, x - 20, y - 20, w + 40, h + 40, 60);
      ctx.fill();
      break;
    case "mixtape":
      ctx.fillStyle = "#1f6f6b";
      roundRect(ctx, x - 14, y - 14, w + 28, h + 28, 34);
      ctx.fill();
      break;
  }
  ctx.restore();
}

/** Drawn over the photo: tape, scanlines, letterbox, brackets, glow */
function frameOver(ctx: CanvasRenderingContext2D, style: string, x: number, y: number, w: number, h: number, i: number, t: number, date: string, head: string) {
  ctx.save();
  switch (style) {
    case "film":
      ctx.fillStyle = "#e9a23b";
      ctx.font = `700 26px ${MONO}`;
      ctx.textAlign = "left";
      ctx.fillText(`${String(i + 1).padStart(2, "0")}A  ▸`, x, y + h + 24);
      ctx.fillStyle = "#ffb347";
      ctx.textAlign = "right";
      ctx.fillText(date, x + w - 20, y + h - 24);
      break;
    case "diary":
      ctx.translate(x + w / 2, y - 26);
      ctx.rotate(0.05);
      ctx.fillStyle = "rgba(255,226,122,.88)";
      ctx.fillRect(-120, -26, 240, 58);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#1f2a44";
      ctx.font = `400 50px ${head}`;
      ctx.textAlign = "center";
      ctx.fillText(date, x + w / 2, y + h + 82);
      break;
    case "mixtape":
      ctx.fillStyle = "rgba(0,0,0,.12)";
      for (let k = y; k < y + h; k += 6) ctx.fillRect(x, k, w, 2);
      ctx.font = `700 34px ${MONO}`;
      ctx.textAlign = "right";
      ctx.fillStyle = "#3ad6c8";
      ctx.fillText("PLAY ▶  SP", x + w - 26, y + 56);
      ctx.fillStyle = "#fff";
      ctx.fillText("PLAY ▶  SP", x + w - 30, y + 54);
      break;
    case "boarding":
      ctx.strokeStyle = "#fffdf8";
      ctx.setLineDash([18, 14]);
      ctx.lineWidth = 6;
      ctx.strokeRect(x - 18, y - 18, w + 36, h + 36);
      break;
    case "trailer":
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, W, 230);
      ctx.fillRect(0, H - 300, W, 300);
      break;
    case "viewfinder": {
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 6;
      const L = 70;
      const m = 26;
      for (const [cx, cy, dx, dy] of [
        [x + m, y + m, 1, 1],
        [x + w - m, y + m, -1, 1],
        [x + m, y + h - m, 1, -1],
        [x + w - m, y + h - m, -1, -1],
      ]) {
        ctx.beginPath();
        ctx.moveTo(cx, cy + dy * L);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + dx * L, cy);
        ctx.stroke();
      }
      ctx.fillStyle = "#ff3b30";
      if (Math.floor(t * 2) % 2 === 0) {
        ctx.beginPath();
        ctx.arc(x + w - 150, y + 70, 12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.font = `700 30px ${MONO}`;
      ctx.textAlign = "left";
      ctx.fillText("REC", x + w - 128, y + 81);
      ctx.fillStyle = "#b6ff3b";
      ctx.font = `600 26px ${MONO}`;
      ctx.fillText("ISO 400  1/125  f2.8", x + 50, y + h - 50);
      break;
    }
    case "neon":
      ctx.strokeStyle = "#ff4fb8";
      ctx.lineWidth = 6;
      ctx.shadowColor = "#ff4fb8";
      ctx.shadowBlur = 40;
      roundRect(ctx, x - 6, y - 6, w + 12, h + 12, 32);
      ctx.stroke();
      ctx.strokeStyle = "#38f2ff";
      ctx.shadowColor = "#38f2ff";
      ctx.lineWidth = 3;
      roundRect(ctx, x - 20, y - 20, w + 40, h + 40, 40);
      ctx.stroke();
      break;
    case "cute":
      ctx.font = `60px ${BODY}`;
      ctx.textAlign = "center";
      ctx.fillText("🐥", x + w - 30, y + h + 10);
      ctx.fillStyle = "#ff6f9c";
      ctx.fillText("♡", x + 20, y + 10);
      break;
    case "schoolyard":
      ctx.fillStyle = "#ef4a2b";
      ctx.font = `56px ${BODY}`;
      ctx.textAlign = "right";
      ctx.fillText("✿ ✿", x + w, y + h + 80);
      break;
  }
  ctx.restore();
}

const ease = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));

export async function makeRecapVideo(input: VideoInput, onProgress: (p: number) => void): Promise<{ blob: Blob; type: string }> {
  const type = videoType();
  if (!type) throw new Error("UNSUPPORTED");
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  // Safari has no canvas filter: then a dark overlay stands in for the blur
  const blurOk: boolean = typeof (ctx as { filter?: unknown }).filter === "string";

  const list = input.photos.slice(0, MAX_PHOTOS);
  const bitmaps: { bmp: ImageBitmap; caption: string }[] = [];
  for (let i = 0; i < list.length; i++) {
    const bmp = await loadBitmap(list[i].raw);
    if (bmp) bitmaps.push({ bmp, caption: list[i].caption });
    onProgress(Math.round(((i + 1) / Math.max(1, list.length)) * 10));
  }
  const head = `${input.headFont}, ${BODY}`;
  await Promise.all([document.fonts?.load(`700 96px ${head}`), document.fonts?.load(`600 40px ${BODY}`)].map((p) => p?.catch(() => {})));

  const photoStart = INTRO;
  const photoEnd = photoStart + bitmaps.length * PER_PHOTO;
  const total = photoEnd + STATS + OUTRO;
  const c = input.colors;

  /* ---------- scenes ---------- */
  const paper = () => {
    ctx.fillStyle = c.paper;
    ctx.fillRect(0, 0, W, H);
  };

  const watermark = (color: string) => {
    ctx.font = `600 28px ${BODY}`;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.6;
    ctx.textAlign = "center";
    ctx.fillText("KilligGrad", W / 2, H - 70);
    ctx.globalAlpha = 1;
  };

  const intro = (t: number) => {
    paper();
    const a = ease(t / 0.8);
    ctx.globalAlpha = a;
    ctx.textAlign = "center";
    ctx.fillStyle = c.accent;
    ctx.font = `700 44px ${BODY}`;
    ctx.fillText(input.kicker.toUpperCase(), W / 2, 760);
    ctx.fillStyle = c.ink;
    ctx.font = `700 104px ${head}`;
    const lines = wrap(ctx, input.title, W - 160, 3);
    lines.forEach((l, i) => ctx.fillText(l, W / 2, 900 + i * 120 + (1 - a) * 30));
    ctx.font = `500 44px ${BODY}`;
    ctx.fillStyle = c.ink;
    ctx.globalAlpha = a * 0.75;
    ctx.fillText(input.date, W / 2, 920 + lines.length * 120 + 40);
    ctx.globalAlpha = 1;
    watermark(c.ink);
  };

  const drawPhoto = (i: number, local: number, alpha: number) => {
    const { bmp, caption } = bitmaps[i];
    ctx.globalAlpha = alpha;
    // Blurred fill behind, so landscape photos don't leave bars
    const fill = Math.max(W / bmp.width, H / bmp.height);
    if (blurOk) ctx.filter = "blur(40px) brightness(0.55)";
    ctx.drawImage(bmp, (W - bmp.width * fill) / 2 - 40, (H - bmp.height * fill) / 2 - 40, bmp.width * fill + 80, bmp.height * fill + 80);
    if (blurOk) ctx.filter = "none";
    else {
      ctx.fillStyle = "rgba(0,0,0,.5)";
      ctx.fillRect(0, 0, W, H);
    }
    // The photo itself, slowly zooming
    const box = { w: W - 100, h: 1300 };
    const fit = Math.min(box.w / bmp.width, box.h / bmp.height);
    const zoom = 1 + 0.07 * (local / PER_PHOTO);
    const dw = bmp.width * fit * zoom;
    const dh = bmp.height * fit * zoom;
    const x = (W - dw) / 2;
    const y = 250 + (box.h - dh) / 2;
    frameUnder(ctx, input.style, x, y, dw, dh);
    ctx.save();
    if (input.style === "trailer" && blurOk) ctx.filter = "grayscale(1) contrast(1.12)";
    ctx.shadowColor = "rgba(0,0,0,.45)";
    ctx.shadowBlur = 50;
    roundRect(ctx, x, y, dw, dh, RADIUS[input.style] ?? 28);
    ctx.fillStyle = "#000";
    ctx.fill();
    ctx.restore();
    ctx.save();
    const radius = RADIUS[input.style] ?? 28;
    roundRect(ctx, x, y, dw, dh, radius);
    ctx.clip();
    if (input.style === "trailer" && blurOk) ctx.filter = "grayscale(1) contrast(1.12)";
    ctx.drawImage(bmp, x, y, dw, dh);
    ctx.restore();
    frameOver(ctx, input.style, x, y, dw, dh, i, local, input.date, head);
    if (caption) {
      ctx.font = `600 42px ${BODY}`;
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.fillText(wrap(ctx, caption, W - 160, 1)[0], W / 2, Math.min(H - 520, y + dh + 70));
    }
    ctx.globalAlpha = 1;
  };

  const liveBadge = (t: number) => {
    ctx.save();
    ctx.font = `800 34px ${BODY}`;
    const label = input.live.toUpperCase();
    const w = ctx.measureText(label).width + 90;
    roundRect(ctx, 60, 90, w, 64, 14);
    ctx.fillStyle = "#e5283b";
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(t * 3));
    ctx.beginPath();
    ctx.arc(95, 122, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.textAlign = "left";
    ctx.fillText(label, 120, 135);
    ctx.font = `700 40px ${head}`;
    ctx.fillStyle = "#fff";
    ctx.fillText(wrap(ctx, input.title, W - 120 - w - 40, 1)[0], 60 + w + 28, 137);
    ctx.restore();
  };

  const wishes = (t: number) => {
    if (!input.wishes.length) return;
    const first = Math.max(0, Math.floor((t - WISH_LIFE) / WISH_EVERY));
    const last = Math.floor(t / WISH_EVERY);
    for (let k = first; k <= last; k++) {
      const age = t - k * WISH_EVERY;
      if (age < 0 || age > WISH_LIFE) continue;
      const wish = input.wishes[k % input.wishes.length];
      const p = age / WISH_LIFE;
      const y = H - 260 - p * 760;
      const alpha = Math.min(1, age / 0.4) * (p > 0.75 ? 1 - (p - 0.75) / 0.25 : 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `500 36px ${BODY}`;
      const lines = wrap(ctx, wish.body, 700, 2);
      const h = 70 + lines.length * 46;
      roundRect(ctx, 60, y - h, 860, h, 32);
      ctx.fillStyle = "rgba(0,0,0,.55)";
      ctx.fill();
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(116, y - h + 56, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.onAccent;
      ctx.font = `800 32px ${BODY}`;
      ctx.textAlign = "center";
      const w = wish.who.trim().split(/\s+/);
      ctx.fillText((w[w.length - 1]?.[0] ?? "♥").toUpperCase(), 116, y - h + 67);
      ctx.textAlign = "left";
      ctx.fillStyle = "#fff";
      ctx.font = `800 32px ${BODY}`;
      ctx.fillText(wrap(ctx, wish.who || "♥", 660, 1)[0], 168, y - h + 52);
      ctx.font = `500 36px ${BODY}`;
      lines.forEach((l, i) => ctx.fillText(l, 168, y - h + 100 + i * 46));
      ctx.restore();
    }
  };

  const stats = (t: number) => {
    paper();
    const a = ease(t / 0.6);
    ctx.globalAlpha = a;
    ctx.textAlign = "center";
    const items = input.stats.filter((s) => s.n > 0).slice(0, 6);
    const rowH = 230;
    const top = H / 2 - (items.length * rowH) / 2 + 120;
    items.forEach((s, i) => {
      const k = ease((t - 0.2 - i * 0.25) / 0.8);
      ctx.fillStyle = c.accent;
      ctx.font = `700 132px ${head}`;
      ctx.fillText(String(Math.round(s.n * k)), W / 2, top + i * rowH);
      ctx.fillStyle = c.ink;
      ctx.font = `600 42px ${BODY}`;
      ctx.fillText(s.label, W / 2, top + i * rowH + 62);
    });
    ctx.globalAlpha = 1;
    watermark(c.ink);
  };

  const outro = (t: number) => {
    ctx.fillStyle = c.accent;
    ctx.fillRect(0, 0, W, H);
    const a = ease(t / 0.8);
    ctx.globalAlpha = a;
    ctx.textAlign = "center";
    ctx.fillStyle = c.onAccent;
    ctx.font = `700 96px ${head}`;
    const lines = wrap(ctx, input.thanks, W - 180, 4);
    const top = H / 2 - (lines.length * 116) / 2;
    lines.forEach((l, i) => ctx.fillText(l, W / 2, top + i * 116));
    ctx.font = `600 48px ${BODY}`;
    ctx.fillText(`♥ ${input.signature}`, W / 2, top + lines.length * 116 + 70);
    ctx.globalAlpha = 1;
    watermark(c.onAccent);
  };

  const frame = (t: number) => {
    if (t < photoStart) return intro(t);
    if (t < photoEnd) {
      const pt = t - photoStart;
      const i = Math.min(bitmaps.length - 1, Math.floor(pt / PER_PHOTO));
      const local = pt - i * PER_PHOTO;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, W, H);
      if (i > 0 && local < FADE) drawPhoto(i - 1, local + PER_PHOTO, 1);
      drawPhoto(i, local, i > 0 ? ease(local / FADE) : 1);
      if (i === 0 && local < FADE) {
        ctx.globalAlpha = 1 - ease(local / FADE);
        intro(INTRO);
        ctx.globalAlpha = 1;
      }
      liveBadge(t);
      wishes(pt);
      return;
    }
    if (t < photoEnd + STATS) return stats(t - photoEnd);
    return outro(t - photoEnd - STATS);
  };

  /* ---------- recording ---------- */
  frame(0);
  const stream = canvas.captureStream(FPS);
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8_000_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<void>((ok, fail) => {
    rec.onstop = () => ok();
    rec.onerror = () => fail(new Error("RECORDER"));
  });
  rec.start(1000);
  const t0 = performance.now();
  await new Promise<void>((ok) => {
    const tick = () => {
      const t = (performance.now() - t0) / 1000;
      frame(Math.min(t, total));
      onProgress(10 + Math.round(Math.min(1, t / total) * 90));
      if (t >= total) return ok();
      // requestAnimationFrame pauses in a hidden tab; a timer keeps going (slower) so the video still ends
      if (document.hidden) setTimeout(tick, 1000 / FPS);
      else requestAnimationFrame(tick);
    };
    tick();
  });
  rec.stop();
  await done;
  stream.getTracks().forEach((tr) => tr.stop());
  bitmaps.forEach((b) => b.bmp.close());
  return { blob: new Blob(chunks, { type: type.split(";")[0] }), type: type.split(";")[0] };
}
