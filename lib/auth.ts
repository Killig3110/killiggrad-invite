/* Admin login with a single password from the ADMIN_PASSWORD environment variable (Vercel > Settings > Environment Variables).
   The session cookie is signed with SESSION_SECRET (a separate key, not derived from the password) and expires after 7 days.
   Changing ADMIN_PASSWORD or SESSION_SECRET invalidates every existing session. */
import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const COOKIE = "kg_admin";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days
export const MIN_PASSWORD = 16;
export const MIN_SECRET = 32;

const password = () => process.env.ADMIN_PASSWORD ?? "";
const secret = () => process.env.SESSION_SECRET ?? "";

/** null = fully configured; otherwise a hint about what to fix on Vercel */
export function adminSetupProblem(): string | null {
  if (!password()) return "Chưa đặt mật khẩu admin (biến ADMIN_PASSWORD).";
  if (password().length < MIN_PASSWORD) return `Mật khẩu admin (ADMIN_PASSWORD) cần ít nhất ${MIN_PASSWORD} ký tự.`;
  if (secret().length < MIN_SECRET) return `Chưa đặt khoá phiên SESSION_SECRET (chuỗi ngẫu nhiên, ít nhất ${MIN_SECRET} ký tự).`;
  return null;
}
export const adminConfigured = () => adminSetupProblem() === null;

function same(a: string, b: string) {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
}

const hmac = (data: string) => createHmac("sha256", secret()).update(data).digest("base64url");

/* Token = "<created seconds>.<signature>". The signature includes a fingerprint of the password, so changing the
   password breaks old tokens, but the cookie holds nothing that could be reversed into the password. */
function sign(issuedAt: number) {
  return hmac(`kg-admin-v2|${issuedAt}|${hmac("pw|" + password())}`);
}

function verify(token: string) {
  const m = /^(\d{1,12})\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (!m) return false; // includes old-style cookies: log in again
  const issuedAt = Number(m[1]);
  const age = Math.floor(Date.now() / 1000) - issuedAt;
  if (age < -60 || age > MAX_AGE) return false; // allow 1 minute of clock skew
  return same(m[2], sign(issuedAt));
}

export function checkPassword(input: string) {
  return adminConfigured() && same(input, password());
}

export async function isAdmin() {
  const v = (await cookies()).get(COOKIE)?.value; // read cookies first so the page always renders dynamically
  if (!adminConfigured()) return false;
  return !!v && verify(v);
}

/** Call at the top of every admin page, server action and API route */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

export async function startSession() {
  const issuedAt = Math.floor(Date.now() / 1000);
  (await cookies()).set(COOKIE, `${issuedAt}.${sign(issuedAt)}`, {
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
