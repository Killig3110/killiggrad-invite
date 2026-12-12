/* Accounts: the owner (Thanh Duy, password in ADMIN_PASSWORD, id "main") adds friends at /admin/users.
   Each friend gets their own invite, guests, guestbook and stats; their invite lives at /<id>.
   Passwords are stored as scrypt hashes. Supabase table "accounts" (supabase/schema.sql); .data/accounts.json in local dev.
   Server only. */
import "server-only";
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { hasSupabase, isProd, readLocal, rest, writeLocal } from "./store";
import { MAIN } from "./owner";

export { MAIN };
export type Role = "owner" | "member";
export type Account = { id: string; name: string; disabled: boolean; ver: number; created_at: string };
type Row = Account & { pass: string };
export type User = { id: string; name: string; role: Role; ver: number };

export const MIN_MEMBER_PASSWORD = 8;
export const MAX_ACCOUNTS = 50;
/* Ids become the invite's address (/<id>), so they can't clash with the site's own routes */
const RESERVED = new Set([
  MAIN,
  "admin",
  "admin-preview",
  "api",
  "og",
  "calendar-ics",
  "next",
  "photos",
  "uploads",
  "favicon-ico",
  "icon-png",
  "robots-txt",
  "sitemap-xml",
  "login",
  "static",
]);
const COLS = "id,name,disabled,ver,created_at";
const FILE = "accounts.json";

/** "Lan Anh" -> "lan-anh": lower case latin letters, digits and dashes, at most 30 characters */
export function slugify(v: string) {
  return String(v ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 30);
}
export const validId = (id: string) => /^[a-z0-9][a-z0-9-]*[a-z0-9]$/.test(id) && id.length <= 30 && !RESERVED.has(id);
const cleanName = (v: unknown) =>
  String(v ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, 60);

/* ---------- Password hashing: scrypt$N$r$p$salt$hash ---------- */
const N = 16384;
const R = 8;
const P = 1;
const MAXMEM = 64 * 1024 * 1024;
function scrypt(pw: string, salt: Buffer, len: number, n: number, r: number, p: number) {
  return new Promise<Buffer>((ok, fail) => scryptCb(pw.normalize("NFC"), salt, len, { N: n, r, p, maxmem: MAXMEM }, (e, k) => (e ? fail(e) : ok(k))));
}
export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  const hash = await scrypt(pw, salt, 32, N, R, P);
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64url")}$${hash.toString("base64url")}`;
}
async function checkHash(pw: string, stored: string) {
  const [kind, n, r, p, salt, hash] = stored.split("$");
  if (kind !== "scrypt" || !salt || !hash) return false;
  const want = Buffer.from(hash, "base64url");
  const got = await scrypt(pw, Buffer.from(salt, "base64url"), want.length, Number(n), Number(r), Number(p));
  return got.length === want.length && timingSafeEqual(got, want);
}
// Same work for unknown usernames, so they can't be told apart from wrong passwords by timing
const DUMMY = `scrypt$${N}$${R}$${P}$${"A".repeat(22)}$${"A".repeat(43)}`;

/* ---------- Storage ---------- */
const canUse = () => hasSupabase() || !isProd();
function assert() {
  if (!canUse()) throw new Error("NO_STORE");
}

async function findRow(id: string): Promise<Row | null> {
  if (!validId(id)) return null;
  if (hasSupabase()) return (await rest<Row[]>("GET", `accounts?select=${COLS},pass&id=eq.${id}&limit=1`))[0] ?? null;
  if (isProd()) return null;
  return (await readLocal<Row>(FILE)).find((a) => a.id === id) ?? null;
}
const strip = (r: Row): Account => ({ id: r.id, name: r.name, disabled: !!r.disabled, ver: r.ver, created_at: r.created_at });

/** null when the account doesn't exist (or storage isn't reachable) */
export async function getAccount(id: string): Promise<Account | null> {
  const row = await findRow(id).catch(() => null);
  return row ? strip(row) : null;
}

export async function listAccounts(): Promise<Account[]> {
  if (hasSupabase()) return rest<Account[]>("GET", `accounts?select=${COLS}&order=created_at.asc&limit=${MAX_ACCOUNTS}`);
  if (isProd()) return [];
  return (await readLocal<Row>(FILE)).map(strip).sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export type AccountError = "badId" | "taken" | "shortPassword" | "noName" | "tooMany" | "noStore";

export async function createAccount(input: { id: string; name: string; password: string }): Promise<Account | AccountError> {
  if (!canUse()) return "noStore";
  const id = slugify(input.id);
  const name = cleanName(input.name);
  const password = String(input.password ?? "");
  if (!name) return "noName";
  if (!validId(id)) return "badId";
  if (password.length < MIN_MEMBER_PASSWORD) return "shortPassword";
  if (await findRow(id)) return "taken";
  if ((await listAccounts()).length >= MAX_ACCOUNTS) return "tooMany";
  const row: Row = { id, name, disabled: false, ver: 1, created_at: new Date().toISOString(), pass: await hashPassword(password.slice(0, 200)) };
  if (hasSupabase()) {
    try {
      await rest("POST", "accounts", row);
    } catch (e) {
      if (/_23505_/.test(e instanceof Error ? e.message : "")) return "taken";
      throw e;
    }
  } else await writeLocal(FILE, [...(await readLocal<Row>(FILE)), row]);
  return strip(row);
}

async function patch(id: string, change: Partial<Row>) {
  assert();
  if (!validId(id)) return;
  if (hasSupabase()) {
    await rest("PATCH", `accounts?id=eq.${id}`, change);
    return;
  }
  await writeLocal(
    FILE,
    (await readLocal<Row>(FILE)).map((a) => (a.id === id ? { ...a, ...change } : a)),
  );
}

/** New password. Bumping ver signs the account out on every device. */
export async function setPassword(id: string, password: string): Promise<AccountError | null> {
  if (String(password ?? "").length < MIN_MEMBER_PASSWORD) return "shortPassword";
  const row = await findRow(id);
  if (!row) return "badId";
  await patch(id, { pass: await hashPassword(String(password).slice(0, 200)), ver: row.ver + 1 });
  return null;
}

export async function setDisabled(id: string, disabled: boolean) {
  const row = await findRow(id);
  if (!row) return;
  await patch(id, { disabled: !!disabled, ver: row.ver + 1 });
}

/** Deletes the account row only; lib/store.ts deleteOwnerData removes their guests and replies */
export async function removeAccount(id: string) {
  assert();
  if (!validId(id)) return;
  if (hasSupabase()) await rest("DELETE", `accounts?id=eq.${id}`);
  else await writeLocal(FILE, (await readLocal<Row>(FILE)).filter((a) => a.id !== id));
}

/** Username + password -> the account, or null (wrong, unknown or locked) */
export async function checkMember(username: string, password: string): Promise<Account | null> {
  const row = await findRow(slugify(username)).catch(() => null);
  const ok = await checkHash(password, row?.pass ?? DUMMY).catch(() => false);
  return ok && row && !row.disabled ? strip(row) : null;
}
