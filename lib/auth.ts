/* Admin login.
   - The main admin logs in with the ADMIN_PASSWORD environment variable (Vercel > Settings > Environment Variables),
     with the username "admin" or none. They own the invite at "/" and manage friend accounts.
   - Friends log in with the username and password the main admin made for them (lib/accounts.ts). Each owns the
     invite at "/<username>" and only sees their own content, guests, replies and photos.
   The session cookie is signed with SESSION_SECRET (a separate key, not derived from any password) and expires after
   7 days. Every login also has a row on the server (admin_sessions for the main admin, accounts.sessions for friends)
   that each request checks, so logging out ends it at once. Changing ADMIN_PASSWORD or SESSION_SECRET signs the main
   admin out; a new password or a locked account signs that friend out. The wrong-password limit is in lib/login-guard.ts. */
import "server-only";
import { cache } from "react";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { adminText } from "./admin-dict";
import type { Lang } from "./i18n";
import { blocked, getAccount, setDeviceSession, tracksSessions, type Account, type DeviceKind } from "./accounts";
import { MAIN_OWNER } from "./owner";
import { hasSupabase, rest } from "./store";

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

/* Main admin token = "m.<created seconds>.<session id>.<signature>"; the session id must have a row in admin_sessions.
   Friend token = "u.<username>.<created seconds>.<p|c>.<session id>.<signature>".
   The signature covers a fingerprint of the password (main) or of the stored password hash (friend), so a new
   password breaks old tokens, but the cookie holds nothing that could be reversed into a password. */
const mainPrint = () => hmac("pw|" + password());
const accountPrint = (hash: string) => hmac("acct|" + hash);
const signMain = (issuedAt: number, sid: string) => hmac(`kg-admin-v5|${issuedAt}|${sid}|${mainPrint()}`);
const signAccount = (u: string, issuedAt: number, kind: DeviceKind, sid: string, hash: string) =>
  hmac(`kg-admin-v4|${u}|${issuedAt}|${kind}|${sid}|${accountPrint(hash)}`);

/* One login per kind of device for each friend account: one phone (tablets count as phones) and one computer.
   Logging in on a second phone signs the first phone out, and the same for computers, so lending the account to
   someone means being signed out yourself. The kind comes from the browser's user agent at login. */
export function deviceKind(ua: string): DeviceKind {
  return /Mobi|Android|iPhone|iPad|iPod|Tablet|Kindle|Silk|Opera Mini|IEMobile|webOS|BlackBerry/i.test(ua) ? "phone" : "computer";
}
const KIND_CODE: Record<DeviceKind, string> = { phone: "p", computer: "c" };
const kindOf = (code: string): DeviceKind => (code === "p" ? "phone" : "computer");

export type Session = {
  /** Owner id: "main" for the main admin, otherwise the friend's username */
  owner: string;
  /** Main admin: can manage accounts */
  main: boolean;
  /** Name shown in the admin menu */
  name: string;
  /** Main admin: this login's row in admin_sessions */
  sid?: string;
  /** Friend logins: which device slot this login holds */
  device?: { kind: DeviceKind; sid: string };
};

const fresh = (issuedAt: number) => {
  const age = Math.floor(Date.now() / 1000) - issuedAt;
  return age >= -60 && age <= MAX_AGE; // allow 1 minute of clock skew
};

async function verify(token: string): Promise<Session | null> {
  const main = /^m\.(\d{1,12})\.([A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (main) {
    const issuedAt = Number(main[1]);
    if (!fresh(issuedAt) || !same(main[3], signMain(issuedAt, main[2]))) return null;
    return (await mainSessionLive(main[2])) ? { owner: MAIN_OWNER, main: true, name: "admin", sid: main[2] } : null;
  }
  const friend = /^u\.([a-z0-9-]{3,24})\.(\d{1,12})\.([pc])\.([A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (!friend) return null; // includes old-style cookies: log in again
  const issuedAt = Number(friend[2]);
  if (!fresh(issuedAt)) return null;
  const kind = kindOf(friend[3]);
  const sid = friend[4];
  const a = await getAccount(friend[1]).catch(() => null);
  if (!a || blocked(a)) return null;
  if (!same(friend[5], signAccount(a.username, issuedAt, kind, sid, a.password_hash))) return null;
  // A newer login on the same kind of device took this slot: signed out
  if (tracksSessions(a) && a.sessions?.[kind]?.sid !== sid) return null;
  return { owner: a.username, main: false, name: a.display_name || a.username, device: { kind, sid } };
}

export function checkPassword(input: string) {
  return adminConfigured() && same(input, password());
}

/** Who is logged in, or null. Read once per request. */
export const getSession = cache(async (): Promise<Session | null> => {
  const v = (await cookies()).get(COOKIE)?.value; // read cookies first so the page always renders dynamically
  if (!adminConfigured() || !v) return null;
  return verify(v);
});

export async function isAdmin() {
  return (await getSession()) !== null;
}

/** Whether the person logged in owns this invite (their own visits aren't counted, they can test check-in early) */
export async function isOwner(owner: string) {
  return (await getSession())?.owner === owner;
}

/** Call at the top of every admin page, server action and API route. Returns who is logged in. */
export async function requireAdmin(): Promise<Session> {
  const s = await getSession();
  if (!s) redirect("/admin/login");
  return s;
}

/** For account management: the main admin only */
export async function requireMain(): Promise<Session> {
  const s = await requireAdmin();
  if (!s.main) redirect("/admin");
  return s;
}

async function setCookie(value: string) {
  (await cookies()).set(COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

/* ---------- Main admin sessions (table admin_sessions) ----------
   Checked on every request, so logging out ends the session on the server too: a copied cookie stops working at once.
   Without Supabase (local dev), or before schema.sql adds the table, the signed cookie alone is trusted. */
const noTable = (e: unknown) => e instanceof Error && /_(PGRST205|42P01)_/.test(e.message);

async function mainSessionLive(sid: string): Promise<boolean> {
  if (!hasSupabase()) return true;
  try {
    const rows = await rest<{ sid: string }[]>("GET", `admin_sessions?select=sid&sid=eq.${sid}&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&limit=1`);
    return rows.length > 0;
  } catch (e) {
    if (noTable(e)) return true;
    console.error("admin session:", e instanceof Error ? e.message : e);
    return false; // fail closed: Supabase down = log in again later
  }
}

export async function startSession() {
  const issuedAt = Math.floor(Date.now() / 1000);
  const sid = randomBytes(16).toString("base64url");
  if (hasSupabase()) {
    const ua = ((await headers()).get("user-agent") ?? "").slice(0, 300);
    const now = new Date().toISOString();
    try {
      await rest("POST", "admin_sessions", { sid, ua, expires_at: new Date(Date.now() + MAX_AGE * 1000).toISOString() });
      await rest("DELETE", `admin_sessions?expires_at=lt.${encodeURIComponent(now)}`).catch(() => {});
    } catch (e) {
      if (!noTable(e)) throw e;
    }
  }
  await setCookie(`m.${issuedAt}.${sid}.${signMain(issuedAt, sid)}`);
}

/** Main admin: end every other login of the main admin (this one stays). Returns how many ended. */
export async function endOtherMainSessions(keep: string): Promise<number> {
  if (!hasSupabase()) return 0;
  const rows = await rest<{ sid: string }[]>("DELETE", `admin_sessions?sid=neq.${keep}&select=sid`, undefined, "return=representation");
  return rows?.length ?? 0;
}

/** How many main admin logins are live (for /admin/users) */
export async function countMainSessions(): Promise<number | null> {
  if (!hasSupabase()) return null;
  try {
    const rows = await rest<{ sid: string }[]>("GET", `admin_sessions?select=sid&expires_at=gt.${encodeURIComponent(new Date().toISOString())}`);
    return rows.length;
  } catch {
    return null;
  }
}

/** Log a friend in on this device. Takes over the slot for this kind of device, so the login there before ends. */
export async function startAccountSession(a: Account) {
  const ua = ((await headers()).get("user-agent") ?? "").slice(0, 300);
  const kind = deviceKind(ua);
  const sid = randomBytes(16).toString("base64url");
  const issuedAt = Math.floor(Date.now() / 1000);
  await setDeviceSession(a, kind, { sid, at: new Date().toISOString(), ua });
  await setCookie(`u.${a.username}.${issuedAt}.${KIND_CODE[kind]}.${sid}.${signAccount(a.username, issuedAt, kind, sid, a.password_hash)}`);
}

export async function endSession() {
  const s = await getSession().catch(() => null);
  if (s?.sid && hasSupabase()) await rest("DELETE", `admin_sessions?sid=eq.${s.sid}`).catch(() => {});
  // Free this device's slot, so the account list doesn't show a login that has ended
  if (s?.device) {
    const a = await getAccount(s.owner).catch(() => null);
    if (a && a.sessions?.[s.device.kind]?.sid === s.device.sid) await setDeviceSession(a, s.device.kind, null).catch(() => {});
  }
  (await cookies()).delete(COOKIE);
}
