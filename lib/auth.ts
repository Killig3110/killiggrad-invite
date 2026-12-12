/* Admin login. The owner logs in with ADMIN_PASSWORD (Vercel > Settings > Environment Variables); friends log in with the
   username and password the owner created for them at /admin/users (lib/accounts.ts).
   The session cookie is signed with SESSION_SECRET (a separate key, not derived from the password) and expires after 7 days.
   Changing ADMIN_PASSWORD or SESSION_SECRET invalidates every existing session. */
import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminText } from "./admin-dict";
import type { Lang } from "./i18n";
import { getAccount, MAIN, type User } from "./accounts";

export const COOKIE = "kg_admin";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days
export const MIN_PASSWORD = 16;
export const MIN_SECRET = 32;

const password = () => process.env.ADMIN_PASSWORD ?? "";
const secret = () => process.env.SESSION_SECRET ?? "";

/** null = fully configured; otherwise a hint about what to fix on Vercel */
export function adminSetupProblem(lang: Lang = "vi"): string | null {
  const t = adminText[lang].login;
  if (!password()) return t.noPassword;
  if (password().length < MIN_PASSWORD) return t.shortPassword(MIN_PASSWORD);
  if (secret().length < MIN_SECRET) return t.noSecret(MIN_SECRET);
  return null;
}
export const adminConfigured = () => adminSetupProblem() === null;

function same(a: string, b: string) {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
}

const hmac = (data: string) => createHmac("sha256", secret()).update(data).digest("base64url");

/* Token = "<created seconds>.<account id>.<account version>.<signature>". For the owner the signature includes a
   fingerprint of ADMIN_PASSWORD, so changing it breaks old tokens. For friends, the version stored on the account
   is bumped on a password change, lock or delete, which ends their sessions. The cookie holds nothing reversible. */
function sign(issuedAt: number, id: string, ver: number) {
  const pw = id === MAIN ? hmac("pw|" + password()) : "";
  return hmac(`kg-admin-v3|${issuedAt}|${id}|${ver}|${pw}`);
}

function parse(token: string) {
  const m = /^(\d{1,12})\.([a-z0-9-]{2,30})\.(\d{1,9})\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (!m) return null; // includes old-style cookies: log in again
  const issuedAt = Number(m[1]);
  const age = Math.floor(Date.now() / 1000) - issuedAt;
  if (age < -60 || age > MAX_AGE) return null; // allow 1 minute of clock skew
  const id = m[2];
  const ver = Number(m[3]);
  return same(m[4], sign(issuedAt, id, ver)) ? { id, ver } : null;
}

/** Owner login: the ADMIN_PASSWORD */
export function checkPassword(input: string) {
  return adminConfigured() && same(input, password());
}

/** Who is logged in: the owner, a friend's account, or null. Read once per request. */
export const currentUser = cache(async (): Promise<User | null> => {
  const v = (await cookies()).get(COOKIE)?.value; // read cookies first so the page always renders dynamically
  if (!adminConfigured() || !v) return null;
  const t = parse(v);
  if (!t) return null;
  if (t.id === MAIN) return t.ver === 1 ? { id: MAIN, name: "", role: "owner", ver: 1 } : null;
  const a = await getAccount(t.id);
  return a && !a.disabled && a.ver === t.ver ? { id: a.id, name: a.name, role: "member", ver: a.ver } : null;
});

export async function isAdmin() {
  return !!(await currentUser());
}

/** Whether the visitor manages this invite (their own previews aren't counted as guest opens) */
export async function isAdminOf(owner: string) {
  return (await currentUser())?.id === owner;
}

/** Call at the top of every admin page, server action and API route. Returns who is logged in. */
export async function requireAdmin(): Promise<User> {
  const u = await currentUser();
  if (!u) redirect("/admin/login");
  return u;
}

/** Owner-only pages and actions (managing accounts) */
export async function requireOwner(): Promise<User> {
  const u = await requireAdmin();
  if (u.role !== "owner") redirect("/admin");
  return u;
}

export async function startSession(id: string = MAIN, ver = 1) {
  const issuedAt = Math.floor(Date.now() / 1000);
  (await cookies()).set(COOKIE, `${issuedAt}.${id}.${ver}.${sign(issuedAt, id, ver)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/* ---------- Failed password attempt limit ----------
   Each IP gets blocked for the rest of a 15-minute window after 5 wrong attempts. The counter lives in each server's
   memory (Vercel may run several instances at once), so it is only an extra layer. The main defence is a password of at least 16 characters. */
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 5;
const fails = new Map<string, { count: number; until: number }>();

export function loginBlocked(ip: string) {
  const f = fails.get(ip);
  if (!f) return false;
  if (Date.now() > f.until) {
    fails.delete(ip);
    return false;
  }
  return f.count >= MAX_FAILS;
}

export function recordFailure(ip: string) {
  const now = Date.now();
  const f = fails.get(ip);
  if (!f || now > f.until) fails.set(ip, { count: 1, until: now + WINDOW_MS });
  else f.count++;
  if (fails.size > 5000) for (const [k, v] of fails) if (now > v.until) fails.delete(k); // clean up
}

export function clearFailures(ip: string) {
  fails.delete(ip);
}
