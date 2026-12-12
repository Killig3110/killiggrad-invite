/* Signed guest links. Server only.
   ?to=<payload>.<signature>
   - payload = base64url(UTF-8 "prefix|name|template|guest id"), same as before plus the guest id at the end.
   - signature = first 12 chars of HMAC-SHA256(GUEST_LINK_SECRET, payload). If someone edits the name in a link,
     the signature no longer matches and the invitation shows the generic greeting instead of their text.
   - The signature also covers the invite's owner (lib/owner.ts) for friend accounts, so a link made for one person's
     invite doesn't work on another's. The main admin's links are signed as before, so links already sent keep working.
   GUEST_LINK_SECRET is separate from SESSION_SECRET so rotating the admin login key doesn't break links already sent. */
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { clean, decodeGuest, encodeGuest, type Guest } from "./guest";
import { MAIN_OWNER } from "./owner";

export const MIN_LINK_SECRET = 32;
const SIG_LEN = 12;
const isProd = () => process.env.NODE_ENV === "production";
const secret = () => process.env.GUEST_LINK_SECRET ?? "";

/** null = configured; otherwise a problem code the admin page turns into a hint (lib/admin-dict.ts) */
export function linkSetupProblem(): "noLinkSecret" | null {
  return secret().length >= MIN_LINK_SECRET ? null : "noLinkSecret";
}

/* Local dev without a secret uses a throwaway key so the admin page can be tried. Never in production. */
const key = () => (secret().length >= MIN_LINK_SECRET ? secret() : isProd() ? "" : "dev-only-throwaway-guest-link-key-000");

/* v = link version (guests.link_v). Version 1 links are signed exactly as before, so links already sent keep
   working; a revoked link's guest gets version 2, 3… and the token ends in ".<v>". */
function sig(payload: string, owner: string, v = 1) {
  const scope = owner === MAIN_OWNER ? "kg-guest-v1|" : `kg-guest-v2|${owner}|`;
  return createHmac("sha256", key())
    .update(scope + payload + (v > 1 ? `|link-v${v}` : ""))
    .digest("base64url")
    .slice(0, SIG_LEN);
}

export type SignedGuest = Guest & { id: string; /** link version, 1 for links without one */ v?: number };

/** Build the signed ?to= token for a stored guest (must have an id) of an owner's invite */
export function signGuest(g: SignedGuest, owner: string) {
  if (!key()) throw new Error("NO_LINK_SECRET");
  const v = Math.max(1, Math.floor(g.v ?? 1));
  const payload = encodeGuest(g.prefix, g.name, g.template, g.lang, g.id);
  return v > 1 ? `${payload}.${sig(payload, owner, v)}.${v}` : `${payload}.${sig(payload, owner)}`;
}

/** Read a ?to= token for an owner's invite. Wrong or missing signature, another owner's link, or no secret:
    returns null (generic greeting). */
export function verifyGuestToken(token: string, owner: string): SignedGuest | null {
  const m = /^([A-Za-z0-9_-]{1,240})\.([A-Za-z0-9_-]{12})(?:\.([1-9]\d{0,3}))?$/.exec(token);
  if (!m || !key()) return null;
  const v = m[3] ? Number(m[3]) : 1;
  const a = Buffer.from(m[2]);
  const b = Buffer.from(sig(m[1], owner, v));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const g = decodeGuest(m[1]);
  return g?.id ? { ...(g as SignedGuest), v } : null;
}

type Params = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** Guest from the URL. Only signed links are trusted in production.
    Hand-typed links (?title=anh&name=Tuấn&t=film, legacy ?xh=&ten=&mau=) only work in local dev. */
export function guestFromParams(p: Params, owner: string): SignedGuest | Guest | null {
  const to = first(p.to);
  if (to) return verifyGuestToken(to, owner);
  if (isProd()) return null;
  const name = clean(first(p.name) || first(p.ten));
  const template = clean(first(p.t) || first(p.mau)).replace(/[^a-z0-9-]/g, "") || undefined;
  return name ? { prefix: clean(first(p.title) || first(p.xh)), name, template } : null;
}
