/* Mã hoá / giải mã tên khách trong link: ?to=<base64url(UTF-8 "danh xưng|tên")>.
   Chạy được cả trên server lẫn trình duyệt. */
export type Guest = { prefix: string; name: string };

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

export function encodeGuest(prefix: string, name: string) {
  return toB64Url(clean(prefix) + "|" + clean(name));
}

export function decodeGuest(token: string): Guest | null {
  try {
    if (!/^[A-Za-z0-9_-]{1,200}$/.test(token)) return null;
    const raw = fromB64Url(token);
    const i = raw.indexOf("|");
    const g = i < 0 ? { prefix: "", name: clean(raw) } : { prefix: clean(raw.slice(0, i)), name: clean(raw.slice(i + 1)) };
    return g.name || g.prefix ? g : null;
  } catch {
    return null;
  }
}

type Params = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** ?to=<mã> (chính) hoặc ?xh=anh&ten=Tuấn (gõ tay) */
export function guestFromParams(p: Params): Guest | null {
  const to = first(p.to);
  if (to) return decodeGuest(to);
  const ten = clean(first(p.ten));
  return ten ? { prefix: clean(first(p.xh)), name: ten } : null;
}

export const guestLabel = (g: Guest | null) => (g ? [g.prefix, g.name].filter(Boolean).join(" ") : "");

/** Cách gọi trong câu: danh xưng nếu có, không thì tên */
export const guestCall = (g: Guest | null, fallback: string) => (g ? g.prefix || g.name : fallback);

/** Tách "anh Tuấn" thành { prefix: "anh", name: "Tuấn" } */
export function parseGuestLine(line: string): Guest {
  const s = clean(line);
  const low = s.toLowerCase();
  const p = [...PREFIXES].sort((a, b) => b.length - a.length).find((x) => low.startsWith(x + " "));
  return p ? { prefix: s.slice(0, p.length), name: s.slice(p.length + 1) } : { prefix: "", name: s };
}
