/* Invite content: reads the version saved from /admin (Vercel Blob), falling back to lib/invite.ts.
   Server only. */
import "server-only";
import { cache } from "react";
import { get, put } from "@vercel/blob";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { invite as defaults, type Invite } from "./invite";
import { normalizeTemplateId, templateOptions } from "./templates-meta";

const BLOB_PATH = "config/invite.json";
// When running locally (no Vercel Blob), save to this file instead so the admin pages can be tried out.
const LOCAL_FILE = path.join(process.cwd(), ".data", "invite.json");

export const hasBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;
export const canSave = () => hasBlob() || process.env.NODE_ENV !== "production";

async function readStored(): Promise<unknown> {
  try {
    if (hasBlob()) {
      const r = await get(BLOB_PATH, { access: "public", useCache: false });
      if (!r || r.statusCode !== 200) return null;
      return JSON.parse(await new Response(r.stream).text());
    }
    if (process.env.NODE_ENV !== "production") return JSON.parse(await readFile(LOCAL_FILE, "utf8"));
  } catch {
    // Never saved yet, or Blob failed: use the default content
  }
  return null;
}

/** Current invite content. Multiple calls in one request read it only once. */
export const getInvite = cache(async (): Promise<Invite> => normalize(await readStored()));

export async function saveInvite(data: unknown): Promise<Invite> {
  const clean = normalize(data);
  const json = JSON.stringify(clean, null, 2);
  if (hasBlob()) {
    await put(BLOB_PATH, json, {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
      cacheControlMaxAge: 60,
    });
  } else if (process.env.NODE_ENV !== "production") {
    await mkdir(path.dirname(LOCAL_FILE), { recursive: true });
    await writeFile(LOCAL_FILE, json);
  } else {
    throw new Error("NO_STORE");
  }
  return clean;
}

/* ---------- Validation and sanitising ---------- */

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});
function str(v: unknown, fallback: string, max = 300) {
  if (typeof v !== "string") return fallback;
  return v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, max);
}
function httpUrl(v: unknown, fallback: string) {
  const s = str(v, fallback, 500);
  if (!s) return "";
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : fallback;
  } catch {
    return fallback;
  }
}
/** Photos may only be files in public/ or images uploaded to Vercel Blob */
export function isPhotoSrc(s: string) {
  if (s.startsWith("/photos/") || s.startsWith("/uploads/")) return !s.includes("..");
  try {
    const u = new URL(s);
    return u.protocol === "https:" && u.hostname.endsWith(".public.blob.vercel-storage.com");
  } catch {
    return false;
  }
}
const photo = (v: unknown, fallback: string) => {
  const s = str(v, fallback, 500);
  return s === "" || isPhotoSrc(s) ? s : fallback;
};
const position = (v: unknown, fallback?: string) => {
  const s = str(v, fallback ?? "", 40);
  return /^\d{1,3}% \d{1,3}%$/.test(s) ? s : fallback;
};

export function normalize(input: unknown): Invite {
  const d = defaults;
  const i = obj(input);
  const g = obj(i.graduate);
  const e = obj(i.event);
  const p = obj(i.photos);
  const portrait = obj(p.portrait);

  const start = str(e.start, d.event.start, 40);
  const validStart = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?\+07:00$/.test(start) && !isNaN(Date.parse(start));
  const duration = Number(e.durationMinutes);
  const template = normalizeTemplateId(str(i.template, d.template, 20)) ?? d.template;

  const gallery = Array.isArray(p.gallery)
    ? p.gallery
        .map(obj)
        .map((x) => ({ src: photo(x.src, ""), caption: str(x.caption, "", 60), position: position(x.position), wide: x.wide === true }))
        .filter((x) => x.src)
        .slice(0, 16)
        .map(({ position: pos, wide, ...rest }) => ({ ...rest, ...(pos ? { position: pos } : {}), ...(wide ? { wide } : {}) }))
    : d.photos.gallery;

  return {
    template: templateOptions.some((t) => t.id === template) ? template : d.template,
    graduate: {
      name: str(g.name, d.graduate.name, 80) || d.graduate.name,
      shortName: str(g.shortName, d.graduate.shortName, 40) || d.graduate.shortName,
      selfPronoun: str(g.selfPronoun, d.graduate.selfPronoun, 20) || d.graduate.selfPronoun,
      degree: str(g.degree, d.graduate.degree, 120),
      school: str(g.school, d.graduate.school, 160),
      classOf: str(g.classOf, d.graduate.classOf, 10),
    },
    event: {
      title: str(e.title, d.event.title, 60) || d.event.title,
      start: validStart ? (start.length === 22 ? start.replace("+07:00", ":00+07:00") : start) : d.event.start,
      durationMinutes: Number.isFinite(duration) && duration >= 15 && duration <= 720 ? Math.round(duration) : d.event.durationMinutes,
      city: str(e.city, d.event.city, 30),
      venue: str(e.venue, d.event.venue, 160),
      address: str(e.address, d.event.address, 200),
      mapUrl: httpUrl(e.mapUrl, d.event.mapUrl),
    },
    message: str(i.message, d.message, 600),
    letter: str(i.letter, d.letter, 1500),
    photos: {
      portrait: { src: photo(portrait.src, d.photos.portrait.src), position: position(portrait.position, d.photos.portrait.position) ?? "50% 50%" },
      stamp: photo(p.stamp, d.photos.stamp),
      gallery,
    },
    contactUrl: httpUrl(i.contactUrl, d.contactUrl),
    contactLabel: str(i.contactLabel, d.contactLabel, 40) || d.contactLabel,
    fallbackGuest: str(i.fallbackGuest, d.fallbackGuest, 20) || d.fallbackGuest,
    shareTemplate: str(i.shareTemplate, d.shareTemplate, 500) || d.shareTemplate,
  };
}
