/* Encode / decode the guest in the link: base64url(UTF-8 "honorific|name|template|lang|guest id").
   Works on both the server and in the browser. Signing links and reading them from the URL live in
   lib/guest-link.ts (server only). */
import { isLang, type Lang } from "./i18n";

export type Guest = { prefix: string; name: string; template?: string; lang?: Lang; id?: string };

export const PREFIXES = ["bạn", "anh", "chị", "em", "cô", "chú", "bác", "dì", "cậu", "mợ", "thầy", "ông", "bà", "cả nhà", "gia đình"];

export function clean(s: unknown) {
  return String(s ?? "")
    .normalize("NFC")
    .replace(/[|\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

function toB64Url(str: string) {
  let bin = "";
  new TextEncoder().encode(str).forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64Url(tok: string) {
  const b64 = tok.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "===".slice((b64.length + 3) % 4));
  return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

/** Guest ids are short random strings of letters and digits */
export const cleanId = (s: unknown) => String(s ?? "").replace(/[^A-Za-z0-9]/g, "").slice(0, 16);

/** template (optional) = a template assigned to this guest; lang (optional) = the language the card opens in;
    id (optional) = id of the guest stored on the server */
export function encodeGuest(prefix: string, name: string, template?: string, lang?: Lang, id?: string) {
  const t = clean(template).replace(/[^a-z0-9-]/g, "");
  const l = lang && lang !== "vi" ? lang : "";
  const i = cleanId(id);
  const tail = [t, l, i];
  while (tail.length && !tail[tail.length - 1]) tail.pop();
  return toB64Url([clean(prefix), clean(name), ...tail].join("|"));
}

export function decodeGuest(token: string): Guest | null {
  try {
    if (!/^[A-Za-z0-9_-]{1,240}$/.test(token)) return null;
    const raw = fromB64Url(token);
    const [a, b, c, d, e] = raw.split("|");
    const g: Guest = b === undefined ? { prefix: "", name: clean(a) } : { prefix: clean(a), name: clean(b) };
    if (c) g.template = clean(c).replace(/[^a-z0-9-]/g, "");
    if (isLang(d)) g.lang = d;
    if (e && cleanId(e)) g.id = cleanId(e);
    return g.name || g.prefix ? g : null;
  } catch {
    return null;
  }
}

export const guestLabel = (g: Guest | null) => (g ? [g.prefix, g.name].filter(Boolean).join(" ") : "");

/** How to address the guest mid-sentence: the honorific if there is one, otherwise the name */
export const guestCall = (g: Guest | null, fallback: string) => (g ? g.prefix || g.name : fallback);

/** Split "anh Tuấn" into { prefix: "anh", name: "Tuấn" } */
export function parseGuestLine(line: string): Guest {
  const s = clean(line);
  const low = s.toLowerCase();
  const p = [...PREFIXES].sort((a, b) => b.length - a.length).find((x) => low.startsWith(x + " "));
  return p ? { prefix: s.slice(0, p.length), name: s.slice(p.length + 1) } : { prefix: "", name: s };
}

/** Honorifics that mean a group rather than one person, and how to say them in English */
const GROUP_EN: Record<string, string> = { "cả nhà": "everyone", "gia đình": "family" };

/** In English the Vietnamese honorific is dropped: "anh Tuấn" -> "Tuấn". A group honorific alone is translated. */
export const guestNameEn = (g: Guest | null) => (g ? g.name || GROUP_EN[g.prefix.toLowerCase()] || "" : "");
