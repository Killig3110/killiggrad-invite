/* Signed guest links. Server only.
   ?to=<payload>.<signature>
   - payload = base64url(UTF-8 "prefix|name|template|guest id"), same as before plus the guest id at the end.
   - signature = first 12 chars of HMAC-SHA256(GUEST_LINK_SECRET, payload). If someone edits the name in a link,
     the signature no longer matches and the invitation shows the generic greeting instead of their text.
   GUEST_LINK_SECRET is separate from SESSION_SECRET so rotating the admin login key doesn't break links already sent. */
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { clean, decodeGuest, encodeGuest, type Guest } from "./guest";
import { MAIN } from "./owner";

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

/* Friends' invites sign with their account id too, so a link made for one invite doesn't open another.
   The owner's invite ("main") keeps the original input, so links already sent stay valid. */
function sig(payload: string, owner: string) {
  const scope = owner === MAIN ? "" : owner + "|";
  return createHmac("sha256", key()).update("kg-guest-v1|" + scope + payload).digest("base64url").slice(0, SIG_LEN);
}

export type SignedGuest = Guest & { id: string };

/** Build the signed ?to= token for a stored guest (must have an id) */
export function signGuest(g: SignedGuest, owner: string = MAIN) {
  if (!key()) throw new Error("NO_LINK_SECRET");
  const payload = encodeGuest(g.prefix, g.name, g.template, g.lang, g.id);
  return `${payload}.${sig(payload, owner)}`;
}

/** Read a ?to= token. Wrong or missing signature, or no secret: returns null (generic greeting). */
export function verifyGuestToken(token: string, owner: string = MAIN): SignedGuest | null {
  const m = /^([A-Za-z0-9_-]{1,240})\.([A-Za-z0-9_-]{12})$/.exec(token);
  if (!m || !key()) return null;
  const a = Buffer.from(m[2]);
  const b = Buffer.from(sig(m[1], owner));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const g = decodeGuest(m[1]);
  return g?.id ? (g as SignedGuest) : null;
}

/** The guest id inside a token, NOT verified: only to look the guest up, then call verifyGuestToken with their invite */
export function tokenGuestId(token: string) {
  const m = /^([A-Za-z0-9_-]{1,240})\.[A-Za-z0-9_-]{12}$/.exec(token);
  return (m && decodeGuest(m[1])?.id) || "";
}

type Params = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** Guest from the URL. Only signed links are trusted in production.
    Hand-typed links (?title=anh&name=Tuấn&t=film, legacy ?xh=&ten=&mau=) only work in local dev. */
export function guestFromParams(p: Params, owner: string = MAIN): SignedGuest | Guest | null {
  const to = first(p.to);
  if (to) return verifyGuestToken(to, owner);
  if (isProd()) return null;
  const name = clean(first(p.name) || first(p.ten));
  const template = clean(first(p.t) || first(p.mau)).replace(/[^a-z0-9-]/g, "") || undefined;
  return name ? { prefix: clean(first(p.title) || first(p.xh)), name, template } : null;
}
