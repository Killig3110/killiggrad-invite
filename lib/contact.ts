/* The owner's contact details for guests (Zalo, Messenger, phone), edited at /admin/content.
   Stored as plain ids/numbers and turned into links here. Safe on the client and the server. */
export type Contacts = { zalo: string; messenger: string; phone: string };

/** Phone number: digits with an optional leading +, 8 to 15 digits; anything else is dropped */
export function normalizePhone(v: unknown) {
  const s = String(v ?? "").trim();
  const digits = s.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) return "";
  return (s.startsWith("+") ? "+" : "") + digits;
}

/** Zalo: a phone number or a zalo.me link; kept as the part after zalo.me/ */
export function normalizeZalo(v: unknown) {
  const s = String(v ?? "").trim();
  const m = /^(?:https?:\/\/)?(?:www\.)?zalo\.me\/([A-Za-z0-9._-]{3,60})\/?$/i.exec(s);
  if (m) return m[1];
  return normalizePhone(s).replace(/^\+84/, "0").replace(/^\+/, "");
}

/** Messenger: a Facebook username or an m.me / facebook.com link; kept as the username */
export function normalizeMessenger(v: unknown) {
  const s = String(v ?? "").trim();
  const m = /^(?:https?:\/\/)?(?:www\.|m\.)?(?:m\.me|facebook\.com|fb\.com|messenger\.com\/t)\/([A-Za-z0-9.]{3,60})\/?(?:\?.*)?$/i.exec(s);
  if (m) return m[1];
  return /^[A-Za-z0-9.]{3,60}$/.test(s) ? s : "";
}

export function normalizeContacts(v: unknown): Contacts {
  const o = v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  return { zalo: normalizeZalo(o.zalo), messenger: normalizeMessenger(o.messenger), phone: normalizePhone(o.phone) };
}

/** Links for the configured contacts, in display order; empty fields are left out */
export function contactLinks(c: Contacts) {
  const out: { kind: "zalo" | "messenger" | "phone"; href: string }[] = [];
  if (c.zalo) out.push({ kind: "zalo", href: `https://zalo.me/${encodeURIComponent(c.zalo)}` });
  if (c.messenger) out.push({ kind: "messenger", href: `https://m.me/${encodeURIComponent(c.messenger)}` });
  if (c.phone) out.push({ kind: "phone", href: `tel:${c.phone}` });
  return out;
}
