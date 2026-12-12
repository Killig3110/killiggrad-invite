/* Encode / decode the guest's name in the link: ?to=<base64url(UTF-8 "honorific|name|template|lang")>.
   Works on both the server and in the browser. */
import { isLang, type Lang } from "./i18n";

export type Guest = { prefix: string; name: string; template?: string; lang?: Lang };

export const PREFIXES = ["bạn", "anh", "chị", "em", "cô", "chú", "dì", "thầy", "ông", "bà", "cả nhà", "gia đình"];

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

/** template (optional) = a template assigned to this guest; lang (optional) = the language the card opens in */
export function encodeGuest(prefix: string, name: string, template?: string, lang?: Lang) {
  const t = clean(template).replace(/[^a-z0-9-]/g, "");
  const l = lang && lang !== "vi" ? lang : "";
  return toB64Url(clean(prefix) + "|" + clean(name) + (t || l ? "|" + t : "") + (l ? "|" + l : ""));
}

export function decodeGuest(token: string): Guest | null {
  try {
    if (!/^[A-Za-z0-9_-]{1,200}$/.test(token)) return null;
    const raw = fromB64Url(token);
    const [a, b, c, d] = raw.split("|");
    const g: Guest = b === undefined ? { prefix: "", name: clean(a) } : { prefix: clean(a), name: clean(b) };
    if (c) g.template = clean(c).replace(/[^a-z0-9-]/g, "");
    if (isLang(d)) g.lang = d;
    return g.name || g.prefix ? g : null;
  } catch {
    return null;
  }
}

type Params = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** ?to=<token> (main) or a hand-typed link: ?title=anh&name=Tuấn&t=film (legacy ?xh=&ten=&mau= still works) */
export function guestFromParams(p: Params): Guest | null {
  const to = first(p.to);
  if (to) return decodeGuest(to);
  const name = clean(first(p.name) || first(p.ten));
  const template = clean(first(p.t) || first(p.mau)).replace(/[^a-z0-9-]/g, "") || undefined;
  return name ? { prefix: clean(first(p.title) || first(p.xh)), name, template } : null;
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
