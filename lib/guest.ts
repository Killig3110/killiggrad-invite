/* Mã hoá / giải mã tên khách trong link: base64url(UTF-8 "danh xưng|tên|mẫu|id khách").
   Chạy được cả trên server lẫn trình duyệt. Chữ ký và việc đọc link từ URL nằm ở lib/guest-link.ts (chỉ server). */
export type Guest = { prefix: string; name: string; template?: string; id?: string };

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

export const cleanId = (s: unknown) => String(s ?? "").replace(/[^A-Za-z0-9]/g, "").slice(0, 16);

/** template (tuỳ chọn) = mẫu thiệp riêng cho khách này; id (tuỳ chọn) = mã khách đã lưu trên server */
export function encodeGuest(prefix: string, name: string, template?: string, id?: string) {
  const t = clean(template).replace(/[^a-z0-9-]/g, "");
  const i = cleanId(id);
  return toB64Url(clean(prefix) + "|" + clean(name) + (t || i ? "|" + t : "") + (i ? "|" + i : ""));
}

export function decodeGuest(token: string): Guest | null {
  try {
    if (!/^[A-Za-z0-9_-]{1,240}$/.test(token)) return null;
    const raw = fromB64Url(token);
    const [a, b, c, d] = raw.split("|");
    const g: Guest = b === undefined ? { prefix: "", name: clean(a) } : { prefix: clean(a), name: clean(b) };
    if (c) g.template = clean(c).replace(/[^a-z0-9-]/g, "");
    if (d && cleanId(d)) g.id = cleanId(d);
    return g.name || g.prefix ? g : null;
  } catch {
    return null;
  }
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
