/* Invite content: reads the version saved from /admin (Vercel Blob), falling back to lib/invite.ts.
   Server only. */
import "server-only";
import { cache } from "react";
import { del, get, put } from "@vercel/blob";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { invite as defaults, type Invite } from "./invite";
import { normalizeTemplateId, templateOptions } from "./templates-meta";
import { normalizeContacts } from "./contact";
import { cleanOwner, MAIN } from "./owner";

// The owner's invite keeps its original file; each friend's invite is config/invites/<id>.json
const blobPath = (owner: string) => (owner === MAIN ? "config/invite.json" : `config/invites/${owner}.json`);
// When running locally (no Vercel Blob), save to these files instead so the admin pages can be tried out.
const localFile = (owner: string) => path.join(process.cwd(), ".data", owner === MAIN ? "invite.json" : `invite-${owner}.json`);
function ownerKey(owner: string) {
  const o = cleanOwner(owner);
  if (!o) throw new Error("BAD_OWNER");
  return o;
}

export const hasBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;
export const canSave = () => hasBlob() || process.env.NODE_ENV !== "production";

async function readStored(owner: string): Promise<unknown> {
  try {
    if (hasBlob()) {
      const r = await get(blobPath(owner), { access: "public", useCache: false });
      if (!r || r.statusCode !== 200) return null;
      return JSON.parse(await new Response(r.stream).text());
    }
    if (process.env.NODE_ENV !== "production") return JSON.parse(await readFile(localFile(owner), "utf8"));
  } catch {
    // Never saved yet, or Blob failed: use the default content
  }
  return null;
}

/** An invite's current content. Multiple calls in one request read it only once.
    A friend's invite that was never saved starts from a neutral starter, not the owner's text and photos. */
export const getInvite = cache(async (owner: string = MAIN): Promise<Invite> => {
  const o = ownerKey(owner);
  const stored = await readStored(o);
  return normalize(stored ?? (o === MAIN ? null : starterInvite()));
});

export async function saveInvite(data: unknown, owner: string = MAIN): Promise<Invite> {
  const o = ownerKey(owner);
  const clean = normalize(data);
  const json = JSON.stringify(clean, null, 2);
  if (hasBlob()) {
    await put(blobPath(o), json, {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
      cacheControlMaxAge: 60,
    });
  } else if (process.env.NODE_ENV !== "production") {
    await mkdir(path.dirname(localFile(o)), { recursive: true });
    await writeFile(localFile(o), json);
  } else {
    throw new Error("NO_STORE");
  }
  return clean;
}

/** Remove a friend's saved invite content (when their account is deleted). Their uploaded photos stay in Blob. */
export async function deleteInvite(owner: string) {
  const o = ownerKey(owner);
  if (o === MAIN) return;
  if (hasBlob()) await del(blobPath(o)).catch(() => {});
  else await unlink(localFile(o)).catch(() => {});
}

/** Neutral first content for a friend's new invite: their name, no photos, editable texts, date to be set */
export function starterInvite(fullName = ""): Invite {
  const name = fullName.trim().slice(0, 80) || "Tên của bạn";
  const short = name.split(/\s+/).slice(-2).join(" ");
  return normalize({
    template: "film",
    graduate: { name, shortName: short, selfPronoun: "mình", degree: "", school: "", classOf: String(new Date().getFullYear()) },
    event: { ...defaults.event, city: "", venue: "", address: "", mapUrl: "" },
    message: "Ngày mình khoác áo tốt nghiệp sẽ trọn vẹn hơn nhiều nếu có {guest} ở đó.",
    letter: "Cảm ơn {guest} vì đã ở bên mình suốt những năm tháng sinh viên. Hẹn gặp ở lễ tốt nghiệp nha!",
    photos: { portrait: { src: "", position: "50% 50%" }, stamp: "", gallery: [] },
    contactUrl: "",
    contactLabel: "Báo mình biết",
    contacts: { zalo: "", messenger: "", phone: "" },
    fallbackGuest: "bạn",
    shareTemplate: "Gửi {guest}, mời {call} đến chung vui ngày tốt nghiệp của mình nha 🎓 {link}",
    en: {
      degree: "",
      school: "",
      title: "Graduation Ceremony",
      city: "",
      venue: "",
      address: "",
      message: "My graduation day would mean so much more with {guest} there.",
      letter: "Thank you for being with me through my student years. See you at the ceremony!",
      contactLabel: "Let me know",
      shareTemplate: "Hi {guest}, I'd love for you to come celebrate my graduation 🎓 {link}",
    },
  });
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
  const en = obj(i.en);

  const start = str(e.start, d.event.start, 40);
  const validStart = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?\+07:00$/.test(start) && !isNaN(Date.parse(start));
  const duration = Number(e.durationMinutes);
  const template = normalizeTemplateId(str(i.template, d.template, 20)) ?? d.template;

  const gallery = Array.isArray(p.gallery)
    ? p.gallery
        .map(obj)
        .map((x) => ({
          src: photo(x.src, ""),
          caption: str(x.caption, "", 60),
          captionEn: str(x.captionEn, "", 60),
          position: position(x.position),
          wide: x.wide === true,
        }))
        .filter((x) => x.src)
        .slice(0, 16)
        .map(({ position: pos, wide, captionEn, ...rest }) => ({
          ...rest,
          ...(captionEn ? { captionEn } : {}),
          ...(pos ? { position: pos } : {}),
          ...(wide ? { wide } : {}),
        }))
    : d.photos.gallery;

  const vi = {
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
    contacts: i.contacts === undefined ? d.contacts : normalizeContacts(i.contacts),
    fallbackGuest: str(i.fallbackGuest, d.fallbackGuest, 20) || d.fallbackGuest,
    shareTemplate: str(i.shareTemplate, d.shareTemplate, 500) || d.shareTemplate,
  };

  /* English texts. Content saved before English existed has no "en": an English default is used only where the
     Vietnamese text is still the default, so a changed venue never shows the old English venue. */
  const viText: Record<keyof Invite["en"], [string, string]> = {
    degree: [vi.graduate.degree, d.graduate.degree],
    school: [vi.graduate.school, d.graduate.school],
    title: [vi.event.title, d.event.title],
    city: [vi.event.city, d.event.city],
    venue: [vi.event.venue, d.event.venue],
    address: [vi.event.address, d.event.address],
    message: [vi.message, d.message],
    letter: [vi.letter, d.letter],
    contactLabel: [vi.contactLabel, d.contactLabel],
    shareTemplate: [vi.shareTemplate, d.shareTemplate],
  };
  const enStr = (k: keyof Invite["en"], max: number) => {
    const [now, def] = viText[k];
    return str(en[k], i.en === undefined && now === def ? d.en[k] : "", max);
  };

  return {
    ...vi,
    en: {
      degree: enStr("degree", 120),
      school: enStr("school", 160),
      title: enStr("title", 60),
      city: enStr("city", 30),
      venue: enStr("venue", 160),
      address: enStr("address", 200),
      message: enStr("message", 600),
      letter: enStr("letter", 1500),
      contactLabel: enStr("contactLabel", 40),
      shareTemplate: enStr("shareTemplate", 500),
    },
  };
}
