/* Friend accounts, created by the main admin at /admin/users. Each one owns its own invite at /<username>.
   Stored in the Supabase table "accounts" (local dev: .data/accounts.json). Passwords are hashed with scrypt and a
   random salt; the plain password is never stored. Server only. */
import "server-only";
import { cache } from "react";
import { randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from "node:crypto";
import { canStore, hasSupabase, readLocal, rest, writeLocal } from "./store";
import { cleanUsername, MAIN_OWNER, usernameProblem } from "./owner";

export type Account = {
  username: string;
  display_name: string;
  password_hash: string;
  disabled: boolean;
  created_at: string;
  /** Set when the main admin deletes the account: it is closed at once and purged after this time (restorable until then) */
  delete_at?: string | null;
  /** The one live login per kind of device (lib/auth.ts). Missing when schema.sql hasn't added the column yet. */
  sessions?: Sessions | null;
};
export type DeviceKind = "phone" | "computer";
export type DeviceSession = { sid: string; at: string; ua: string };
export type Sessions = Partial<Record<DeviceKind, DeviceSession>>;
/** What the admin pages may see: never the hash or session ids */
export type AccountInfo = Omit<Account, "password_hash" | "sessions"> & { devices?: Partial<Record<DeviceKind, { at: string; ua: string }>> };

export const MIN_ACCOUNT_PASSWORD = 8;
const MAX_PASSWORD = 200;
const MAX_ACCOUNTS = 100;
const FILE = "accounts.json";
const OLD_COLS = "username,display_name,password_hash,disabled,created_at";
/* Newest first: an older database (schema.sql not run again) misses the later columns and falls back */
const COL_SETS = [`${OLD_COLS},delete_at,sessions`, `${OLD_COLS},delete_at`, OLD_COLS];
/** Days between "Delete" and the account being purged for good */
export const DELETE_AFTER_DAYS = 3;

/** Locked, or waiting to be deleted: can't log in, invite and links closed */
export const blocked = (a: Pick<Account, "disabled" | "delete_at">) => a.disabled || !!a.delete_at;

/** Read accounts; works before schema.sql added delete_at / sessions (column missing = 42703), so an old database keeps working */
async function select(query: string): Promise<Account[]> {
  for (let i = 0; ; i++) {
    try {
      return await rest<Account[]>("GET", `accounts?select=${COL_SETS[i]}&${query}`);
    } catch (e) {
      if (!(e instanceof Error && e.message.includes("_42703_")) || i === COL_SETS.length - 1) throw e;
    }
  }
}

const isProd = () => process.env.NODE_ENV === "production";
const info = ({ password_hash: _, sessions, ...rest }: Account): AccountInfo => {
  const devices: AccountInfo["devices"] = {};
  for (const k of ["phone", "computer"] as const) if (sessions?.[k]) devices[k] = { at: sessions[k]!.at, ua: sessions[k]!.ua };
  return { ...rest, devices };
};
const cleanName = (s: unknown) =>
  String(s ?? "")
    .normalize("NFC")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);

/* ---------- Password hashing (scrypt) ---------- */

const N = 16384;
function scrypt(pw: string, salt: Buffer, n: number) {
  const opts: ScryptOptions = { N: n, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
  return new Promise<Buffer>((ok, fail) => scryptCb(pw.normalize("NFC"), salt, 32, opts, (e, k) => (e ? fail(e) : ok(k))));
}

export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  return `scrypt$${N}$${salt.toString("base64url")}$${(await scrypt(pw, salt, N)).toString("base64url")}`;
}

async function passwordMatches(pw: string, stored: string) {
  const m = /^scrypt\$(\d{4,7})\$([A-Za-z0-9_-]{16,})\$([A-Za-z0-9_-]{40,})$/.exec(stored);
  if (!m) return false;
  const want = Buffer.from(m[3], "base64url");
  const got = await scrypt(pw, Buffer.from(m[2], "base64url"), Number(m[1]));
  return got.length === want.length && timingSafeEqual(got, want);
}

/** A hash to compare against when the username doesn't exist, so a wrong name takes as long as a wrong password */
let dummy: Promise<string> | null = null;

/* ---------- Reading ---------- */

async function all(): Promise<Account[]> {
  if (hasSupabase()) return select(`order=created_at.asc&limit=${MAX_ACCOUNTS}`);
  if (isProd()) return [];
  return readLocal<Account>(FILE);
}

export async function getAccount(username: string): Promise<Account | null> {
  const u = cleanUsername(username);
  if (!u || usernameProblem(u)) return null;
  if (hasSupabase()) {
    const rows = await select(`username=eq.${u}&limit=1`);
    return rows[0] ?? null;
  }
  if (isProd()) return null;
  return (await readLocal<Account>(FILE)).find((a) => a.username === u) ?? null;
}

export async function listAccounts(): Promise<AccountInfo[]> {
  return (await all()).map(info);
}

/** Accounts waiting to be deleted (for lib/purge.ts) */
export async function listAccountsWithDelete(): Promise<AccountInfo[]> {
  return (await all()).filter((a) => a.delete_at).map(info);
}

/** The account if the name and password are right and it isn't locked; otherwise null */
export async function checkAccount(username: string, password: string): Promise<Account | null> {
  const pw = password.slice(0, MAX_PASSWORD);
  const a = canStore() ? await getAccount(username).catch(() => null) : null;
  if (!a) {
    dummy ??= hashPassword("not-a-real-password");
    await passwordMatches(pw, await dummy);
    return null;
  }
  return (await passwordMatches(pw, a.password_hash)) && !blocked(a) ? a : null;
}

/* ---------- Changing ---------- */

export type AccountError = "noStore" | "short" | "chars" | "reserved" | "taken" | "weakPassword" | "tooMany" | "notFound" | "needsSchema";

function assertPassword(pw: string) {
  if (pw.length < MIN_ACCOUNT_PASSWORD || pw.length > MAX_PASSWORD) throw new Error("weakPassword");
}

export async function createAccount(username: string, displayName: string, password: string): Promise<AccountInfo> {
  if (!canStore()) throw new Error("noStore");
  const u = cleanUsername(username);
  const problem = usernameProblem(u);
  if (problem) throw new Error(problem);
  assertPassword(password);
  const list = await all();
  if (list.some((a) => a.username === u)) throw new Error("taken");
  if (list.length >= MAX_ACCOUNTS) throw new Error("tooMany");
  const row: Account = { username: u, display_name: cleanName(displayName), password_hash: await hashPassword(password), disabled: false, created_at: new Date().toISOString() };
  if (hasSupabase()) {
    try {
      const rows = await rest<Account[]>("POST", `accounts?select=${OLD_COLS}`, row, "return=representation");
      return info(rows[0] ?? row);
    } catch (e) {
      if (e instanceof Error && e.message.startsWith("SUPABASE_409")) throw new Error("taken");
      throw e;
    }
  }
  await writeLocal(FILE, [...list, { ...row, sessions: {} }]);
  return info(row);
}

async function update(username: string, patch: Partial<Pick<Account, "display_name" | "password_hash" | "disabled" | "delete_at" | "sessions">>) {
  if (!canStore()) throw new Error("noStore");
  const u = cleanUsername(username);
  if (!u || usernameProblem(u)) throw new Error("notFound");
  if (hasSupabase()) {
    const rows = await rest<Account[]>("PATCH", `accounts?username=eq.${u}&select=username`, patch, "return=representation");
    if (!rows.length) throw new Error("notFound");
    return;
  }
  const list = await readLocal<Account>(FILE);
  if (!list.some((a) => a.username === u)) throw new Error("notFound");
  await writeLocal(FILE, list.map((a) => (a.username === u ? { ...a, ...patch } : a)));
}

/** New password: also signs the account out everywhere (the session is tied to the hash) */
export async function setAccountPassword(username: string, password: string) {
  assertPassword(password);
  await update(username, { password_hash: await hashPassword(password), sessions: {} });
}

/** Whether the database can hold sessions (schema.sql run again); if not, logins aren't limited per device */
export const tracksSessions = (a: Account) => a.sessions !== undefined;

/** Record the live login for one kind of device; the one before it on that kind is signed out (lib/auth.ts verify) */
export async function setDeviceSession(a: Account, kind: DeviceKind, s: DeviceSession | null) {
  if (!tracksSessions(a)) return;
  const fresh = await getAccount(a.username); // re-read so a login on the other kind of device isn't lost
  const next: Sessions = { ...(fresh?.sessions ?? {}) };
  if (s) next[kind] = s;
  else delete next[kind];
  await update(a.username, { sessions: next });
}

export async function setAccountDisabled(username: string, disabled: boolean) {
  await update(username, { disabled: !!disabled });
}

/** Delete: close the account now, purge it after DELETE_AFTER_DAYS (purgeDueAccounts). Returns when. */
export async function scheduleAccountDelete(username: string) {
  const at = new Date(Date.now() + DELETE_AFTER_DAYS * 86400000).toISOString();
  try {
    await update(username, { delete_at: at });
  } catch (e) {
    if (e instanceof Error && e.message.includes("_42703_")) throw new Error("needsSchema");
    throw e;
  }
  return at;
}

/** Restore: cancel a scheduled delete (a lock set before stays) */
export async function cancelAccountDelete(username: string) {
  await update(username, { delete_at: null });
}

export async function renameAccount(username: string, displayName: string) {
  await update(username, { display_name: cleanName(displayName) });
}

/** Remove the account row only; the caller deletes its data first (lib/store.ts deleteOwnerData, lib/content.ts deleteInvite) */
export async function deleteAccountRow(username: string) {
  if (!canStore()) throw new Error("noStore");
  const u = cleanUsername(username);
  if (!u || usernameProblem(u)) return;
  if (hasSupabase()) {
    await rest("DELETE", `accounts?username=eq.${u}`);
    return;
  }
  await writeLocal(FILE, (await readLocal<Account>(FILE)).filter((a) => a.username !== u));
}

/** A random password that is easy to read out and type: 4 groups of 4 letters and digits */
export function randomPassword() {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  const b = randomBytes(16);
  let s = "";
  for (let i = 0; i < 16; i++) s += chars[b[i] % chars.length] + (i % 4 === 3 && i < 15 ? "-" : "");
  return s;
}

/** Whether an owner's invite is public: the main admin's always is; a friend's while their account exists and isn't locked */
export const ownerActive = cache(async (owner: string): Promise<boolean> => {
  if (owner === MAIN_OWNER) return true;
  const a = await getAccount(owner).catch(() => null);
  return !!a && !blocked(a);
});
