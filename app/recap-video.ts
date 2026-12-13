/* The recap video, made entirely in the browser (no server, no upload): a 1080x1920 canvas is animated in real
   time and recorded with MediaRecorder, with music (app/recap-music.ts) mixed in.
   Edited like a short-form recap (CapCut / TikTok / Reels):
   - everything is laid on the music's beat grid, so every cut, punch-in and pop lands on a beat;
   - hook: a fast photo montage (a cut every half beat) while the music builds, then the title slams in on the hit;
   - drop: one shot per photo, mixing full-bleed photos (Ken Burns + beat pulse), the template's own photo frame,
     a two-photo split and a stack of polaroids; transitions alternate punch-in, flash, whip pan and glitch;
     wishes pop in like live comments, hearts float up, story-style progress bars on top;
   - the numbers slam in one per two beats with a count-up and confetti;
   - outro: the thank-you note word by word over the photos, then fade to black.
   Photos are read through this site's own routes (?raw=1) so the canvas isn't tainted. */
import { BPM, decodeOwnMusic, renderMusic, type Mood, type Sections } from "./recap-music";

export type Music = { kind: "mood"; mood: Mood } | { kind: "file"; file: File } | { kind: "none" };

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
  music: Music;
};

const W = 1080;
const H = 1920;
const FPS = 30;
const MAX_PHOTOS = 16;
const BODY = "system-ui,-apple-system,'Segoe UI',Roboto,sans-serif";
/** Beat grid for an owner's own music file (its real tempo is unknown) */
const FILE_BPM = 110;

/** A format this browser can record: MP4 first (Safari, recent Chrome; plays everywhere), then WebM.
    With sound, only types that name an audio codec too. */
export function videoType(withAudio = false): string | null {
  if (typeof MediaRecorder === "undefined" || typeof HTMLCanvasElement === "undefined" || !("captureStream" in HTMLCanvasElement.prototype)) return null;
  const list = withAudio
    ? ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4;codecs=avc1,mp4a.40.2", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/mp4", "video/webm"]
    : ["video/mp4;codecs=avc1.42E01E", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
  for (const t of list) if (MediaRecorder.isTypeSupported(t)) return t;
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

/* ---------- Easing ---------- */
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const ease = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
const outCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
/** Overshoots a little before settling (pop-in) */
const outBack = (t: number) => {
  const x = clamp01(t);
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};
/** Deterministic pseudo-random in [0,1) from a number (same video every time) */
const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/* ---------- The edit: shots on the beat grid ---------- */
type ShotKind = "full" | "framed" | "split" | "stack";
type Shot = { kind: ShotKind; photos: number[]; start: number; beats: number; fx: Fx };
type Fx = "punch" | "flash" | "whip" | "glitch";
const PATTERN: ShotKind[] = ["full", "full", "framed", "split", "full", "stack", "full", "framed", "full", "split"];
const SHOT_BEATS: Record<ShotKind, number> = { full: 2, framed: 4, split: 2, stack: 4 };
const NEEDS: Record<ShotKind, number> = { full: 1, framed: 1, split: 2, stack: 3 };
const FXS: Fx[] = ["punch", "flash", "whip", "punch", "glitch", "flash"];

function plan(photoCount: number, statCount: number) {
  const hit = 4; // fast montage, then the title
  const drop = 8; // photos start
  const shots: Shot[] = [];
  let b = drop;
  let p = 0;
  let k = 0;
  while (p < photoCount) {
    let kind = PATTERN[k % PATTERN.length];
    if (photoCount - p < NEEDS[kind]) kind = "full";
    const photos = Array.from({ length: NEEDS[kind] }, (_, j) => p + j);
    shots.push({ kind, photos, start: b, beats: SHOT_BEATS[kind], fx: k === 0 ? "flash" : FXS[k % FXS.length] });
    b += SHOT_BEATS[kind];
    p += NEEDS[kind];
    k++;
  }
  if (!shots.length) b = drop;
  // Let the last shot run to the end of the bar, so the numbers start on a new bar
  const stats = Math.ceil(b / 4) * 4;
  if (shots.length) shots[shots.length - 1].beats += stats - b;
  const statBeats = Math.max(4, Math.ceil((2 + statCount * 2) / 4) * 4);
  const outro = stats + statBeats;
  const sections: Sections = { hit, drop, stats, outro, end: outro + 8 };
  return { shots, sections };
}

export async function makeRecapVideo(input: VideoInput, onProgress: (p: number) => void): Promise<{ blob: Blob; type: string; sound: boolean }> {
  // Audio first, while the click still counts as a user gesture (browsers only start sound after one)
  const wantsSound = input.music.kind !== "none" && typeof AudioContext !== "undefined";
  const ac = wantsSound ? new AudioContext() : null;
  const resumed = ac ? ac.resume().catch(() => {}) : null;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  // Safari has no canvas filter: then a dark overlay stands in for the blur
  const blurOk: boolean = typeof (ctx as { filter?: unknown }).filter === "string";

  const list = input.photos.slice(0, MAX_PHOTOS);
  const pics: { bmp: ImageBitmap; caption: string }[] = [];
  for (let i = 0; i < list.length; i++) {
    const bmp = await loadBitmap(list[i].raw);
    if (bmp) pics.push({ bmp, caption: list[i].caption });
    onProgress(Math.round(((i + 1) / Math.max(1, list.length)) * 8));
  }
  const head = `${input.headFont}, ${BODY}`;
  await Promise.all([document.fonts?.load(`700 96px ${head}`), document.fonts?.load(`600 40px ${BODY}`)].map((p) => p?.catch(() => {})));

  const statItems = input.stats.filter((s) => s.n > 0).slice(0, 4);
  const { shots, sections } = plan(pics.length, statItems.length);
  const bpm = input.music.kind === "mood" ? BPM[input.music.mood] : FILE_BPM;
  const beat = 60 / bpm;
  const total = sections.end * beat;
  const sec = (b: number) => b * beat;

  // Music: composed for this exact edit, or the owner's file
  let track: AudioBuffer | null = null;
  if (ac) {
    try {
      track = input.music.kind === "mood" ? await renderMusic(input.music.mood, sections) : input.music.kind === "file" ? await decodeOwnMusic(input.music.file) : null;
    } catch {
      track = null;
    }
  }
  onProgress(10);
  const c = input.colors;

  /* ---------- drawing helpers ---------- */
  /** A photo filling the whole canvas (cropped), zoomed z, nudged (dx, dy) */
  const cover = (bmp: ImageBitmap, z: number, dx = 0, dy = 0, filter = "") => {
    const s = Math.max(W / bmp.width, H / bmp.height) * z;
    const w = bmp.width * s;
    const h = bmp.height * s;
    if (filter && blurOk) ctx.filter = filter;
    // faces are usually in the upper part of a photo: centre a little above the middle
    ctx.drawImage(bmp, (W - w) / 2 + dx, (H - h) * 0.42 + dy, w, h);
    if (filter && blurOk) ctx.filter = "none";
  };
  const blurredBg = (bmp: ImageBitmap, dim = 0.55) => {
    if (blurOk) cover(bmp, 1.15, 0, 0, `blur(40px) brightness(${dim})`);
    else {
      cover(bmp, 1.15);
      ctx.fillStyle = `rgba(0,0,0,${1 - dim})`;
      ctx.fillRect(0, 0, W, H);
    }
  };
  const photoIn = (bmp: ImageBitmap, x: number, y: number, w: number, h: number, z = 1) => {
    const s = Math.max(w / bmp.width, h / bmp.height) * z;
    const dw = bmp.width * s;
    const dh = bmp.height * s;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    if (input.style === "trailer" && blurOk) ctx.filter = "grayscale(1) contrast(1.12)";
    ctx.drawImage(bmp, x + (w - dw) / 2, y + (h - dh) * 0.42, dw, dh);
    ctx.restore();
  };
  const watermark = (color: string, a = 0.7) => {
    ctx.save();
    ctx.font = `700 30px ${BODY}`;
    ctx.fillStyle = color;
    ctx.globalAlpha = a;
    ctx.textAlign = "center";
    ctx.fillText("KilligGrad", W / 2, H - 70);
    ctx.restore();
  };
  /** Text with a soft dark shadow, readable on any photo */
  const shadowText = (text: string, x: number, y: number) => {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.55)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 4;
    ctx.fillText(text, x, y);
    ctx.restore();
  };
  const pill = (text: string, x: number, y: number, bg: string, fg: string, font: string, align: "center" | "left" = "center") => {
    ctx.save();
    ctx.font = font;
    const w = ctx.measureText(text).width + 56;
    const left = align === "center" ? x - w / 2 : x;
    roundRect(ctx, left, y - 50, w, 72, 36);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.fillStyle = fg;
    ctx.textAlign = "center";
    ctx.fillText(text, left + w / 2, y);
    ctx.restore();
  };
  const confetti = (t: number, seed: number, n = 70) => {
    if (t < 0 || t > 2.6) return;
    const colors = [c.accent, "#ffffff", c.ink, "#ffd34d", "#5ad1ff"];
    for (let i = 0; i < n; i++) {
      const a = rnd(seed + i) * Math.PI * 2;
      const v = 700 + rnd(seed + i * 3) * 1100;
      const x = W / 2 + Math.cos(a) * v * t;
      const y = H * 0.45 + Math.sin(a) * v * t * 0.8 + 900 * t * t;
      ctx.save();
      ctx.globalAlpha = 1 - clamp01((t - 1.6) / 1);
      ctx.translate(x, y);
      ctx.rotate(t * 8 + i);
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(-9, -15, 18, 30);
      ctx.restore();
    }
  };
  /** Pulse on every beat (punchy zoom), strongest right on the beat */
  const pulse = (t: number, amount = 0.025) => {
    const ph = (t / beat) % 1;
    return 1 + amount * Math.pow(1 - ph, 4);
  };
  const shake = (age: number, power = 26) => {
    if (age < 0 || age > 0.45) return;
    const k = power * (1 - age / 0.45);
    ctx.translate((rnd(age * 97) - 0.5) * k, (rnd(age * 53 + 4) - 0.5) * k);
  };

  /* ---------- scenes ---------- */
  // Hook: a cut every half beat, punch-in on each, white flash; kicker text bouncing on the beat
  const hook = (t: number) => {
    const n = Math.max(1, Math.min(8, pics.length));
    const step = Math.floor(t / (beat / 2));
    const local = t - step * (beat / 2);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    if (pics.length) {
      const z = 1.18 - 0.12 * outCubic(local / (beat / 2));
      cover(pics[step % n].bmp, z);
      ctx.fillStyle = "rgba(0,0,0,.25)";
      ctx.fillRect(0, 0, W, H);
    }
    ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - clamp01(local / 0.12))})`;
    ctx.fillRect(0, 0, W, H);
    const s = pulse(t, 0.12);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(s, s);
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff";
    ctx.font = `900 86px ${BODY}`;
    shadowText(input.kicker.toUpperCase(), 0, 0);
    ctx.font = `700 48px ${BODY}`;
    shadowText(input.date, 0, 80);
    ctx.restore();
  };

  // The hit: the title slams in over the first photo, with a shake and confetti; the date types itself
  const title = (t: number) => {
    ctx.fillStyle = c.paper;
    ctx.fillRect(0, 0, W, H);
    if (pics.length) blurredBg(pics[0].bmp, 0.45);
    ctx.save();
    shake(t, 34);
    const s = 2.4 - 1.4 * outBack(t / 0.42);
    ctx.translate(W / 2, H / 2 - 40);
    ctx.scale(s, s);
    ctx.globalAlpha = clamp01(t / 0.12);
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff";
    ctx.font = `800 112px ${head}`;
    const lines = wrap(ctx, input.title, W - 140, 3);
    const top = -((lines.length - 1) * 128) / 2;
    lines.forEach((l, i) => shadowText(l, 0, top + i * 128));
    ctx.restore();
    const k = ease((t - 0.35) / 0.4);
    ctx.save();
    ctx.globalAlpha = k;
    pill(input.kicker.toUpperCase(), W / 2, H / 2 - 40 - ((lines.length - 1) * 128) / 2 - 150 + (1 - k) * 30, c.accent, c.onAccent, `800 38px ${BODY}`);
    ctx.restore();
    const typed = input.date.slice(0, Math.floor(clamp01((t - 0.6) / 0.6) * input.date.length));
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff";
    ctx.font = `600 52px ${BODY}`;
    shadowText(typed, W / 2, H / 2 - 40 + ((lines.length - 1) * 128) / 2 + 130);
    confetti(t, 11);
  };

  const fullShot = (sh: Shot, t: number) => {
    const p = pics[sh.photos[0]];
    const len = sec(sh.beats);
    const dir = sh.start % 4 === 0 ? 1 : -1;
    // Ken Burns: slow zoom and drift, plus the beat pulse
    const z = (1.04 + 0.1 * (t / len)) * pulse(t, 0.02);
    cover(p.bmp, z, dir * 40 * (t / len - 0.5), 0);
    // soft shade at the bottom so captions and comments stay readable
    const shade = ctx.createLinearGradient(0, H * 0.55, 0, H);
    shade.addColorStop(0, "rgba(0,0,0,0)");
    shade.addColorStop(1, "rgba(0,0,0,.5)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, H * 0.55, W, H * 0.45);
    if (p.caption) kinetic(p.caption, t, H * 0.58);
  };

  /** Caption that pops in word by word */
  const kinetic = (text: string, t: number, y: number) => {
    ctx.save();
    ctx.font = `800 64px ${head}`;
    ctx.textAlign = "left";
    const lines = wrap(ctx, text, W - 160, 2);
    let n = 0;
    lines.forEach((line, li) => {
      const words = line.split(" ");
      let x = (W - ctx.measureText(line).width) / 2;
      for (const w of words) {
        const k = outBack((t - 0.15 - n * 0.09) / 0.3);
        const ww = ctx.measureText(w + " ").width;
        if (k > 0) {
          ctx.save();
          ctx.translate(x + ww / 2, y + li * 78);
          ctx.scale(k, k);
          ctx.fillStyle = "#fff";
          ctx.shadowColor = "rgba(0,0,0,.6)";
          ctx.shadowBlur = 20;
          ctx.fillText(w, -ww / 2, 0);
          ctx.restore();
        }
        x += ww;
        n++;
      }
    });
    ctx.restore();
  };

  const framedShot = (sh: Shot, t: number, idx: number) => {
    const p = pics[sh.photos[0]];
    ctx.fillStyle = c.paper;
    ctx.fillRect(0, 0, W, H);
    blurredBg(p.bmp, 0.5);
    const box = { w: W - 150, h: 1180 };
    const fit = Math.min(box.w / p.bmp.width, box.h / p.bmp.height);
    // drops in from slightly above and settles, with the beat pulse
    const land = outBack(t / 0.45);
    const z = (0.9 + 0.1 * land) * pulse(t, 0.015) * (1 + 0.04 * (t / sec(sh.beats)));
    const dw = p.bmp.width * fit * z;
    const dh = p.bmp.height * fit * z;
    const x = (W - dw) / 2;
    const y = 300 + (box.h - dh) / 2 - (1 - land) * 120;
    ctx.save();
    ctx.translate(W / 2, y + dh / 2);
    ctx.rotate((idx % 2 ? 1 : -1) * 0.025 * (1 - land));
    ctx.translate(-W / 2, -(y + dh / 2));
    frameUnder(ctx, input.style, x, y, dw, dh);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.45)";
    ctx.shadowBlur = 50;
    roundRect(ctx, x, y, dw, dh, RADIUS[input.style] ?? 28);
    ctx.fillStyle = "#000";
    ctx.fill();
    ctx.restore();
    ctx.save();
    roundRect(ctx, x, y, dw, dh, RADIUS[input.style] ?? 28);
    ctx.clip();
    if (input.style === "trailer" && blurOk) ctx.filter = "grayscale(1) contrast(1.12)";
    ctx.drawImage(p.bmp, x, y, dw, dh);
    ctx.restore();
    frameOver(ctx, input.style, x, y, dw, dh, sh.photos[0], t, input.date, head);
    ctx.restore();
    if (p.caption) kinetic(p.caption, t, Math.min(H - 560, y + dh + 120));
  };

  // Two photos, top and bottom, sliding in from opposite sides on consecutive half beats
  const splitShot = (sh: Shot, t: number) => {
    ctx.fillStyle = c.paper;
    ctx.fillRect(0, 0, W, H);
    const gap = 14;
    const h = (H - gap) / 2;
    sh.photos.forEach((pi, j) => {
      const k = outCubic((t - j * beat * 0.5) / 0.35);
      const dx = (j ? 1 : -1) * W * (1 - k);
      photoIn(pics[pi].bmp, dx, j * (h + gap), W, h, (1.08 - 0.06 * (t / sec(sh.beats))) * pulse(t, 0.015));
    });
  };

  // Polaroids dropping onto the paper, one per beat
  const stackShot = (sh: Shot, t: number) => {
    ctx.fillStyle = c.paper;
    ctx.fillRect(0, 0, W, H);
    blurredBg(pics[sh.photos[0]].bmp, 0.6);
    sh.photos.forEach((pi, j) => {
      const age = t - j * beat;
      if (age < 0) return;
      const k = outBack(age / 0.4);
      const rot = (rnd(pi + 3) - 0.5) * 0.3;
      const cx = W / 2 + (rnd(pi + 7) - 0.5) * 220;
      const cy = H / 2 - 60 + (j - 1) * 120;
      const pw = 720;
      const ph = 760;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      const s = 1.6 - 0.6 * k;
      ctx.scale(s, s);
      ctx.globalAlpha = clamp01(age / 0.12);
      ctx.shadowColor = "rgba(0,0,0,.4)";
      ctx.shadowBlur = 40;
      ctx.fillStyle = "#fff";
      ctx.fillRect(-pw / 2 - 26, -ph / 2 - 26, pw + 52, ph + 160);
      ctx.shadowBlur = 0;
      photoIn(pics[pi].bmp, -pw / 2, -ph / 2, pw, ph);
      if (pics[pi].caption) {
        ctx.fillStyle = "#222";
        ctx.font = `600 40px ${head}`;
        ctx.textAlign = "center";
        ctx.fillText(wrap(ctx, pics[pi].caption, pw, 1)[0], 0, ph / 2 + 80);
      }
      ctx.restore();
    });
  };

  const drawShot = (i: number, t: number) => {
    const sh = shots[i];
    if (sh.kind === "full") fullShot(sh, t);
    else if (sh.kind === "framed") framedShot(sh, t, i);
    else if (sh.kind === "split") splitShot(sh, t);
    else stackShot(sh, t);
  };

  /** Draws shot i at local time t, with its transition in from shot i-1 */
  const shotWithFx = (i: number, t: number) => {
    const sh = shots[i];
    const d = 0.32;
    if (sh.fx === "whip" && i > 0 && t < d) {
      const k = outCubic(t / d);
      const prev = shots[i - 1];
      ctx.save();
      ctx.translate(-W * k, 0);
      drawShot(i - 1, sec(prev.beats) + t);
      ctx.restore();
      ctx.save();
      ctx.translate(W * (1 - k), 0);
      drawShot(i, t);
      ctx.restore();
      // motion blur streaks
      ctx.save();
      ctx.globalAlpha = 0.35 * (1 - k);
      ctx.drawImage(canvas, -60, 0);
      ctx.drawImage(canvas, 60, 0);
      ctx.restore();
      return;
    }
    if (sh.fx === "punch" && t < d) {
      const z = 1.22 - 0.22 * outCubic(t / d);
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(z, z);
      ctx.translate(-W / 2, -H / 2);
      drawShot(i, t);
      ctx.restore();
      return;
    }
    drawShot(i, t);
    if (sh.fx === "flash" && t < 0.28) {
      ctx.fillStyle = `rgba(255,255,255,${0.9 * (1 - t / 0.28)})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (sh.fx === "glitch" && t < d) {
      const k = 1 - t / d;
      for (let s = 0; s < 7; s++) {
        const y = Math.floor(rnd(t * 40 + s) * H);
        const h = 30 + rnd(s * 9 + t) * 140;
        const off = (rnd(s + t * 17) - 0.5) * 160 * k;
        ctx.drawImage(canvas, 0, y, W, h, off, y, W, h);
      }
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = 0.5 * k;
      ctx.fillStyle = "#ff2a6d";
      ctx.fillRect(-12 * k * 8, 0, W, H);
      ctx.globalAlpha = 0.25 * k;
      ctx.fillStyle = "#05d9e8";
      ctx.fillRect(12 * k * 8, 0, W, H);
      ctx.restore();
    }
  };

  /* ---------- overlays during the photos ---------- */
  const progressBars = (i: number, t: number) => {
    const n = shots.length;
    const gap = 8;
    const w = (W - 80 - gap * (n - 1)) / n;
    for (let k = 0; k < n; k++) {
      const x = 40 + k * (w + gap);
      ctx.fillStyle = "rgba(255,255,255,.35)";
      roundRect(ctx, x, 40, w, 8, 4);
      ctx.fill();
      const f = k < i ? 1 : k > i ? 0 : clamp01(t / sec(shots[i].beats));
      if (f > 0) {
        ctx.fillStyle = "#fff";
        roundRect(ctx, x, 40, Math.max(8, w * f), 8, 4);
        ctx.fill();
      }
    }
  };

  const liveBadge = (t: number) => {
    ctx.save();
    ctx.font = `800 32px ${BODY}`;
    const label = input.live.toUpperCase();
    const w = ctx.measureText(label).width + 84;
    roundRect(ctx, 40, 80, w, 58, 12);
    ctx.fillStyle = "#fe2c55";
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(t * 3));
    ctx.beginPath();
    ctx.arc(72, 109, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.textAlign = "left";
    ctx.fillText(label, 94, 121);
    ctx.font = `700 36px ${BODY}`;
    ctx.shadowColor = "rgba(0,0,0,.6)";
    ctx.shadowBlur = 12;
    ctx.fillText(wrap(ctx, input.signature, W - 120 - w - 40, 1)[0], 40 + w + 20, 121);
    ctx.restore();
  };

  // Live comments: a new one every two beats at the bottom, older ones move up and fade (max 4 on screen)
  const comments = (t: number) => {
    if (!input.wishes.length) return;
    const every = beat * 2;
    const last = Math.floor(t / every);
    const bottom = H - 190;
    let y = bottom;
    for (let k = last; k >= Math.max(0, last - 3); k--) {
      const age = t - k * every;
      const wish = input.wishes[k % input.wishes.length];
      ctx.save();
      ctx.font = `500 36px ${BODY}`;
      const lines = wrap(ctx, wish.body, 640, 2);
      const h = 64 + lines.length * 44;
      const pop = outBack(age / 0.35);
      const rank = last - k;
      ctx.globalAlpha = rank === 3 ? 0.35 : rank === 2 ? 0.7 : 1;
      ctx.translate(40, y - h);
      ctx.scale(pop, pop);
      roundRect(ctx, 0, 0, 760, h, 30);
      ctx.fillStyle = "rgba(0,0,0,.45)";
      ctx.fill();
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(52, 52, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.onAccent;
      ctx.font = `800 30px ${BODY}`;
      ctx.textAlign = "center";
      const nm = wish.who.trim().split(/\s+/);
      ctx.fillText((nm[nm.length - 1]?.[0] ?? "♥").toUpperCase(), 52, 63);
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(255,255,255,.75)";
      ctx.font = `700 30px ${BODY}`;
      ctx.fillText(wrap(ctx, wish.who || "♥", 560, 1)[0], 100, 46);
      ctx.fillStyle = "#fff";
      ctx.font = `500 36px ${BODY}`;
      lines.forEach((l, i) => ctx.fillText(l, 100, 92 + i * 44));
      ctx.restore();
      y -= h * Math.min(1, pop) + 16;
    }
  };

  // Hearts floating up on the right, a few per beat
  const hearts = (t: number) => {
    const colors = ["#fe2c55", c.accent, "#ffb703", "#ff70a6", "#ffffff"];
    const per = beat;
    const first = Math.max(0, Math.floor((t - 2.6) / per));
    for (let k = first; k <= Math.floor(t / per); k++) {
      const age = t - k * per;
      if (age < 0 || age > 2.6) continue;
      const x = W - 130 + Math.sin(age * 2.4 + k) * 46 + (rnd(k) - 0.5) * 90;
      const y = H - 240 - age * 420;
      const s = 0.6 + 0.5 * outBack(age / 0.3) + rnd(k + 2) * 0.3;
      ctx.save();
      ctx.globalAlpha = 1 - clamp01((age - 1.6) / 1);
      ctx.translate(x, y);
      ctx.scale(s, s);
      ctx.fillStyle = colors[k % colors.length];
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.bezierCurveTo(-36, -14, -16, -40, 0, -22);
      ctx.bezierCurveTo(16, -40, 36, -14, 0, 12);
      ctx.fill();
      ctx.restore();
    }
  };

  // The numbers: one slams in every two beats, counting up, with a shake and confetti on the last one
  const stats = (t: number) => {
    ctx.fillStyle = c.accent;
    ctx.fillRect(0, 0, W, H);
    // moving stripes in the background
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = c.onAccent;
    const off = ((t / beat) * 60) % 160;
    for (let x = -H; x < W + H; x += 160) {
      ctx.beginPath();
      ctx.moveTo(x + off, 0);
      ctx.lineTo(x + off + 60, 0);
      ctx.lineTo(x + off + 60 - H * 0.6, H);
      ctx.lineTo(x + off - H * 0.6, H);
      ctx.fill();
    }
    ctx.restore();
    const items = statItems.length ? statItems : [{ n: pics.length, label: "" }];
    const rowH = 300;
    const top = H / 2 - ((items.length - 1) * rowH) / 2;
    ctx.save();
    const lastAge = t - sec(1 + (items.length - 1) * 2);
    shake(lastAge, 22);
    items.forEach((s, i) => {
      const age = t - sec(1 + i * 2);
      if (age < 0) return;
      const k = outBack(age / 0.35);
      const n = Math.round(s.n * outCubic(age / sec(1.5)));
      ctx.save();
      ctx.translate(W / 2, top + i * rowH);
      ctx.scale(k, k);
      ctx.textAlign = "center";
      ctx.fillStyle = c.onAccent;
      ctx.font = `900 170px ${head}`;
      ctx.fillText(String(n), 0, 30);
      ctx.font = `700 46px ${BODY}`;
      ctx.globalAlpha = 0.85;
      ctx.fillText(s.label, 0, 100);
      ctx.restore();
    });
    ctx.restore();
    ctx.textAlign = "center";
    ctx.fillStyle = c.onAccent;
    ctx.font = `800 54px ${head}`;
    ctx.globalAlpha = ease(t / 0.4);
    ctx.fillText(input.kicker.toUpperCase(), W / 2, 260);
    ctx.globalAlpha = 1;
    confetti(lastAge, 29, 90);
    watermark(c.onAccent);
  };

  // Outro: the photos behind, the thank-you note word by word, signature, fade to black on the last beat
  const outro = (t: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    if (pics.length) {
      // a slow grid of the photos
      const cols = 3;
      const cw = W / cols;
      const ch = cw * 1.25;
      const drift = (t * 40) % ch;
      for (let r = -1; r < Math.ceil(H / ch) + 1; r++)
        for (let col = 0; col < cols; col++) {
          const p = pics[(r * cols + col + 30) % pics.length];
          photoIn(p.bmp, col * cw + 4, r * ch - drift + (col % 2 ? ch / 2 : 0) + 4, cw - 8, ch - 8);
        }
      ctx.fillStyle = "rgba(0,0,0,.62)";
      ctx.fillRect(0, 0, W, H);
    }
    ctx.save();
    ctx.font = `800 92px ${head}`;
    ctx.textAlign = "left";
    const lines = wrap(ctx, input.thanks, W - 180, 4);
    const top = H / 2 - ((lines.length - 1) * 112) / 2 - 40;
    let n = 0;
    lines.forEach((line, li) => {
      let x = (W - ctx.measureText(line).width) / 2;
      for (const w of line.split(" ")) {
        const ww = ctx.measureText(w + " ").width;
        const k = outCubic((t - 0.2 - n * beat * 0.5) / 0.4);
        if (k > 0) {
          ctx.globalAlpha = k;
          ctx.fillStyle = "#fff";
          ctx.fillText(w, x, top + li * 112 + (1 - k) * 40);
        }
        x += ww;
        n++;
      }
    });
    ctx.restore();
    const k = ease((t - 0.2 - n * beat * 0.5) / 0.5);
    ctx.save();
    ctx.globalAlpha = k;
    pill(`♥ ${input.signature}`, W / 2, top + lines.length * 112 + 60, c.accent, c.onAccent, `700 44px ${BODY}`);
    ctx.restore();
    watermark("#fff", 0.8 * k);
    const fade = clamp01((t - (sec(8) - beat)) / beat);
    if (fade > 0) {
      ctx.fillStyle = `rgba(0,0,0,${fade})`;
      ctx.fillRect(0, 0, W, H);
    }
  };

  const frame = (t: number) => {
    const b = t / beat;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    if (b < sections.hit) return hook(t);
    if (b < sections.drop || !shots.length) {
      if (b < sections.stats) return title(t - sec(sections.hit));
    }
    if (b < sections.stats) {
      let i = shots.length - 1;
      while (i > 0 && shots[i].start > b) i--;
      const local = t - sec(shots[i].start);
      shotWithFx(i, local);
      progressBars(i, local);
      liveBadge(t);
      hearts(t - sec(sections.drop));
      comments(t - sec(sections.drop));
      return;
    }
    if (b < sections.outro) return stats(t - sec(sections.stats));
    return outro(t - sec(sections.outro));
  };

  /* ---------- recording ---------- */
  if (resumed) await resumed;
  const sound = !!(ac && track && ac.state === "running");
  const type = videoType(sound) ?? videoType(false);
  if (!type) throw new Error("UNSUPPORTED");
  frame(0);
  const video = canvas.captureStream(FPS);
  const stream = new MediaStream(video.getVideoTracks());
  let source: AudioBufferSourceNode | null = null;
  if (sound && ac && track) {
    const dest = ac.createMediaStreamDestination();
    const gain = ac.createGain();
    source = ac.createBufferSource();
    source.buffer = track;
    source.connect(gain).connect(dest);
    // an owner's own file: fade it out at the end of the video
    if (input.music.kind === "file") {
      gain.gain.setValueAtTime(1, ac.currentTime + Math.max(0, total - 2));
      gain.gain.linearRampToValueAtTime(0.0001, ac.currentTime + total + 0.3);
    }
    dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
  }
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 10_000_000, audioBitsPerSecond: 192_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<void>((ok, fail) => {
    rec.onstop = () => ok();
    rec.onerror = () => fail(new Error("RECORDER"));
  });
  rec.start(1000);
  // The clock: the audio's own clock when there is music, so picture and sound stay in sync
  const startAt = ac && sound ? ac.currentTime + 0.05 : 0;
  if (source) source.start(startAt);
  const t0 = performance.now();
  const now = () => (sound && ac ? Math.max(0, ac.currentTime - startAt) : (performance.now() - t0) / 1000);
  await new Promise<void>((ok) => {
    const tick = () => {
      const t = now();
      frame(Math.min(t, total));
      onProgress(10 + Math.round(Math.min(1, t / total) * 90));
      if (t >= total) return ok();
      // requestAnimationFrame pauses in a hidden tab; a timer keeps going (slower) so the video still ends
      if (document.hidden) setTimeout(tick, 1000 / FPS);
      else requestAnimationFrame(tick);
    };
    tick();
  });
  // let the last frame and the music's tail reach the recorder
  await new Promise((r) => setTimeout(r, 300));
  rec.stop();
  await done;
  source?.stop();
  stream.getTracks().forEach((tr) => tr.stop());
  ac?.close().catch(() => {});
  pics.forEach((p) => p.bmp.close());
  return { blob: new Blob(chunks, { type: type.split(";")[0] }), type: type.split(";")[0], sound };
}

/** Plays a short sample of a mood (about 12 s) so people can pick one. Returns a function that stops it. */
export async function previewMood(mood: Mood): Promise<() => void> {
  const buf = await renderMusic(mood, { hit: 4, drop: 8, stats: 20, outro: 24, end: 28 });
  if (!buf || typeof AudioContext === "undefined") return () => {};
  const ac = new AudioContext();
  await ac.resume().catch(() => {});
  const s = ac.createBufferSource();
  s.buffer = buf;
  s.connect(ac.destination);
  s.start();
  const stop = () => {
    try {
      s.stop();
    } catch {}
    ac.close().catch(() => {});
  };
  s.onended = stop;
  return stop;
}
