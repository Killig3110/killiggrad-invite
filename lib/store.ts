/* Guest data storage: Supabase (free tier) through its REST API, no extra library.
   In local dev without Supabase, falls back to .data/*.json (gitignored).
   Server only. The secret key never reaches the browser. */
import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { clean, cleanId, type Guest } from "./guest";
import { isLang } from "./i18n";
import { cleanOwner, MAIN } from "./owner";

export type StoredGuest = { id: string; owner: string; prefix: string; name: string; template: string; lang: string; created_at: string };

/** Strip what people often paste along with the value: spaces, quotes, a trailing slash or /rest/v1, upper case. */
const tidy = (v: string | undefined) => (v ?? "").trim().replace(/^["'`]+|["'`]+$/g, "").trim();
const url = () => {
  const v = tidy(process.env.SUPABASE_URL);
  // Also accept the dashboard address or the bare project id
  const ref = /supabase\.com\/dashboard\/project\/([a-z0-9]+)/i.exec(v)?.[1] ?? (/^[a-z0-9]{15,30}$/i.test(v) ? v : "");
  if (ref) return `https://${ref.toLowerCase()}.supabase.co`;
  return v
    .replace(/\/(rest|auth|storage)\/v1\/?.*$/i, "")
    .replace(/\/+$/, "")
    .toLowerCase();
};
const secretKey = () => tidy(process.env.SUPABASE_SECRET_KEY);
export const hasSupabase = () => /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url()) && secretKey().length > 20;
export const isProd = () => process.env.NODE_ENV === "production";
/** Whether we can store data: Supabase is configured, or we are in local dev */
export const canStore = () => hasSupabase() || !isProd();

/** null = ready; otherwise a problem code the admin page turns into a hint (lib/admin-dict.ts) */
export function storeSetupProblem(): "noSupabase" | "badSupabaseUrl" | "badSupabaseKey" | null {
  if (hasSupabase()) return null;
  if (!url() && !secretKey()) return "noSupabase";
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url())) return "badSupabaseUrl";
  return "badSupabaseKey";
}

/* ---------- Supabase REST ---------- */

function headers(extra: Record<string, string> = {}) {
  const k = secretKey();
  // New-style keys (sb_secret_...) go in apikey only; legacy service_role JWT keys also go in Authorization.
  const h: Record<string, string> = { apikey: k, "Content-Type": "application/json", ...extra };
  if (!k.startsWith("sb_")) h.Authorization = `Bearer ${k}`;
  return h;
}

export async function rest<T>(method: string, pathAndQuery: string, body?: unknown, prefer?: string): Promise<T> {
  const r = await fetch(`${url()}/rest/v1/${pathAndQuery}`, {
    signal: AbortSignal.timeout(10000),
    method,
    headers: headers(prefer ? { Prefer: prefer } : {}),
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  if (!r.ok) {
    // Keep PostgREST's error code (e.g. PGRST205 = table missing) so the admin can show the real cause
    const err = (await r.json().catch(() => null)) as { code?: string; message?: string } | null;
    throw new Error(`SUPABASE_${r.status}_${err?.code ?? ""}_${(err?.message ?? "").slice(0, 120)}`);
  }
  const text = await r.text();
  return (text ? JSON.parse(text) : null) as T;
}

/* ---------- Local dev files ---------- */

const LOCAL_DIR = path.join(process.cwd(), ".data");
export async function readLocal<T>(name: string): Promise<T[]> {
  try {
    const v = JSON.parse(await readFile(path.join(LOCAL_DIR, name), "utf8"));
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
export async function writeLocal(name: string, rows: unknown[]) {
  await mkdir(LOCAL_DIR, { recursive: true });
  await writeFile(path.join(LOCAL_DIR, name), JSON.stringify(rows, null, 2));
}

function assertStore() {
  if (!canStore()) throw new Error("NO_STORE");
}

/* ---------- Guests ---------- */

const ID_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
function newId(len = 8) {
  const bytes = randomBytes(len);
  let s = "";
  for (const b of bytes) s += ID_CHARS[b % ID_CHARS.length];
  return s;
}

const GUESTS = "guests.json";
const MAX_GUESTS = 2000;
const GUEST_COLS = "id,owner,prefix,name,template,lang,created_at";

/* Every list is scoped to one invite (owner). Replies, opens and check-ins belong to a guest, so in Supabase they are
   filtered through the guest's owner with an inner join (?select=...,guests!inner(owner)&guests.owner=eq.<id>). */
function own(owner: string) {
  const o = cleanOwner(owner);
  if (!o) throw new Error("BAD_OWNER");
  return o;
}
const ownerOf = (g: { owner?: string }) => g.owner || MAIN; // local rows saved before accounts existed
const joinOwner = (o: string) => ({ embed: ",guests!inner(owner)", filter: `guests.owner=eq.${o}` });
function unembed<T>(rows: (T & { guests?: unknown })[]): T[] {
  return rows.map((r) => {
    const copy = { ...r };
    delete copy.guests;
    return copy as T;
  });
}
async function localGuestIds(o: string) {
  return new Set((await readLocal<StoredGuest>(GUESTS)).filter((g) => ownerOf(g) === o).map((g) => g.id));
}

export async function listGuests(owner: string): Promise<StoredGuest[]> {
  const o = own(owner);
  if (hasSupabase()) return rest<StoredGuest[]>("GET", `guests?select=${GUEST_COLS}&owner=eq.${o}&order=created_at.desc&limit=${MAX_GUESTS}`);
  if (isProd()) return [];
  const rows = (await readLocal<StoredGuest>(GUESTS)).filter((g) => ownerOf(g) === o).map((g) => ({ ...g, owner: ownerOf(g) }));
  return rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/** A guest by id, whichever invite they belong to (callers compare .owner) */
export async function getGuest(id: string): Promise<StoredGuest | null> {
  const gid = cleanId(id);
  if (!gid) return null;
  if (hasSupabase()) {
    const rows = await rest<StoredGuest[]>("GET", `guests?select=${GUEST_COLS}&id=eq.${gid}&limit=1`);
    return rows[0] ?? null;
  }
  if (isProd()) return null;
  const g = (await readLocal<StoredGuest>(GUESTS)).find((x) => x.id === gid);
  return g ? { ...g, owner: ownerOf(g) } : null;
}

/** Store one or more new guests for an invite and return them with their ids */
export async function addGuests(owner: string, list: Guest[]): Promise<StoredGuest[]> {
  assertStore();
  const o = own(owner);
  const now = Date.now();
  const rows: StoredGuest[] = list
    .map((g, i) => ({
      id: newId(),
      owner: o,
      prefix: clean(g.prefix),
      name: clean(g.name),
      template: clean(g.template).replace(/[^a-z0-9-]/g, ""),
      lang: isLang(g.lang) && g.lang !== "vi" ? g.lang : "",
      created_at: new Date(now + i).toISOString(), // keeps input order for bulk creation
    }))
    .filter((g) => g.name)
    .slice(0, 200);
  if (!rows.length) return [];
  if (hasSupabase()) return rest<StoredGuest[]>("POST", `guests?select=${GUEST_COLS}`, rows, "return=representation");
  const all = await readLocal<StoredGuest>(GUESTS);
  await writeLocal(GUESTS, [...rows, ...all].slice(0, MAX_GUESTS * 10));
  return rows;
}

/** Delete one of this invite's guests with everything they sent */
export async function deleteGuest(owner: string, id: string) {
  assertStore();
  const g = await getGuest(id);
  if (!g || g.owner !== own(owner)) return;
  await deleteGuestRows([g.id]);
}

/** Delete all of an invite's guests and their replies (when an account is removed) */
export async function deleteOwnerData(owner: string) {
  assertStore();
  const ids = (await listGuests(owner)).map((g) => g.id);
  for (let i = 0; i < ids.length; i += 100) await deleteGuestRows(ids.slice(i, i + 100));
}

async function deleteGuestRows(gids: string[]) {
  if (!gids.length) return;
  if (hasSupabase()) {
    const inList = `in.(${gids.join(",")})`;
    // Check-in files aren't covered by "on delete cascade": remove them from the bucket first
    const photos = await rest<Checkin[]>("GET", `checkins?select=id,guest_id,path,created_at&guest_id=${inList}&limit=5000`).catch(() => []);
    if (photos.length) await storage("DELETE", `object/checkins`, JSON.stringify({ prefixes: photos.map((c) => c.path) })).catch(() => {});
    await rest("DELETE", `guests?id=${inList}`);
    return;
  }
  const drop = new Set(gids);
  await writeLocal(GUESTS, (await readLocal<StoredGuest>(GUESTS)).filter((g) => !drop.has(g.id)));
  // Same as "on delete cascade" in Supabase
  for (const file of ["rsvps.json", "messages.json", "opens.json", "checkins.json"]) {
    const rows = await readLocal<{ guest_id: string }>(file);
    if (rows.length) await writeLocal(file, rows.filter((r) => !drop.has(r.guest_id)));
  }
  for (const gid of gids) await rm(path.join(LOCAL_DIR, "checkins", gid), { recursive: true, force: true });
}

/* ---------- RSVP ---------- */

export type Rsvp = { guest_id: string; attending: boolean; companions: number; updated_at: string };
const RSVPS = "rsvps.json";
export const MAX_COMPANIONS = 10;

export async function getRsvp(guestId: string): Promise<Rsvp | null> {
  const gid = cleanId(guestId);
  if (!gid) return null;
  if (hasSupabase()) {
    const rows = await rest<Rsvp[]>("GET", `rsvps?select=guest_id,attending,companions,updated_at&guest_id=eq.${gid}&limit=1`);
    return rows[0] ?? null;
  }
  if (isProd()) return null;
  return (await readLocal<Rsvp>(RSVPS)).find((r) => r.guest_id === gid) ?? null;
}

export async function listRsvps(owner: string): Promise<Rsvp[]> {
  const o = own(owner);
  if (hasSupabase()) {
    const j = joinOwner(o);
    return unembed(await rest<Rsvp[]>("GET", `rsvps?select=guest_id,attending,companions,updated_at${j.embed}&${j.filter}&order=updated_at.desc&limit=${MAX_GUESTS}`));
  }
  if (isProd()) return [];
  const ids = await localGuestIds(o);
  return (await readLocal<Rsvp>(RSVPS)).filter((r) => ids.has(r.guest_id));
}

/** Save (or replace) a guest's answer */
export async function saveRsvp(guestId: string, attending: boolean, companions: number): Promise<Rsvp> {
  assertStore();
  const row: Rsvp = {
    guest_id: cleanId(guestId),
    attending: !!attending,
    companions: attending ? Math.max(0, Math.min(MAX_COMPANIONS, Math.floor(Number(companions) || 0))) : 0,
    updated_at: new Date().toISOString(),
  };
  if (!row.guest_id) throw new Error("NO_GUEST");
  if (hasSupabase()) {
    const rows = await rest<Rsvp[]>("POST", "rsvps?on_conflict=guest_id", row, "resolution=merge-duplicates,return=representation");
    return rows[0] ?? row;
  }
  const all = (await readLocal<Rsvp>(RSVPS)).filter((r) => r.guest_id !== row.guest_id);
  await writeLocal(RSVPS, [row, ...all]);
  return row;
}

/* ---------- Guestbook ---------- */

export type Message = { id: number; guest_id: string; prefix: string; name: string; body: string; approved: boolean; created_at: string };
const MESSAGES = "messages.json";
export const MAX_MESSAGE = 500;
export const MAX_MESSAGES_PER_GUEST = 5;
const MSG_COLS = "id,guest_id,prefix,name,body,approved,created_at";

/** Message text: NFC, no control characters except line breaks, at most 3 blank lines in a row, trimmed */
export function cleanMessage(s: unknown) {
  return String(s ?? "")
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F​-‏‪-‮⁦-⁩]/g, "")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim()
    .slice(0, MAX_MESSAGE);
}

/** One invite's approved messages (shown on the invite) or all of them (admin), or one guest's messages */
export async function listMessages(opts: { owner: string; approvedOnly?: boolean } | { guestId: string }): Promise<Message[]> {
  const gid = "guestId" in opts ? cleanId(opts.guestId) : "";
  const o = "owner" in opts ? own(opts.owner) : "";
  const approvedOnly = "approvedOnly" in opts && !!opts.approvedOnly;
  if (!gid && !o) return [];
  if (hasSupabase()) {
    const j = o ? joinOwner(o) : null;
    const q = [`select=${MSG_COLS}${j ? j.embed : ""}`, "order=created_at.desc", "limit=500"];
    if (j) q.push(j.filter);
    if (approvedOnly) q.push("approved=is.true");
    if (gid) q.push(`guest_id=eq.${gid}`);
    return unembed(await rest<Message[]>("GET", `messages?${q.join("&")}`));
  }
  if (isProd()) return [];
  const ids = o ? await localGuestIds(o) : null;
  return (await readLocal<Message>(MESSAGES))
    .filter((m) => (!approvedOnly || m.approved) && (!gid || m.guest_id === gid) && (!ids || ids.has(m.guest_id)))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/** Whether a row that belongs to a guest is part of this invite */
async function guestOwnedBy(guestId: string, owner: string) {
  const g = await getGuest(guestId);
  return !!g && g.owner === own(owner);
}
async function findMessage(id: number): Promise<Message | null> {
  if (hasSupabase()) return (await rest<Message[]>("GET", `messages?select=${MSG_COLS}&id=eq.${id}&limit=1`))[0] ?? null;
  return (await readLocal<Message>(MESSAGES)).find((m) => m.id === id) ?? null;
}

export async function addMessage(guest: Pick<StoredGuest, "id" | "prefix" | "name">, body: string): Promise<Message> {
  assertStore();
  const text = cleanMessage(body);
  if (!text) throw new Error("EMPTY");
  if ((await listMessages({ guestId: guest.id })).length >= MAX_MESSAGES_PER_GUEST) throw new Error("TOO_MANY");
  const row = { guest_id: cleanId(guest.id), prefix: clean(guest.prefix), name: clean(guest.name), body: text, approved: false };
  if (hasSupabase()) {
    const rows = await rest<Message[]>("POST", `messages?select=${MSG_COLS}`, row, "return=representation");
    return rows[0];
  }
  const all = await readLocal<Message>(MESSAGES);
  const msg: Message = { ...row, id: all.reduce((n, m) => Math.max(n, m.id), 0) + 1, created_at: new Date().toISOString() };
  await writeLocal(MESSAGES, [msg, ...all]);
  return msg;
}

export async function setMessageApproved(owner: string, id: number, approved: boolean) {
  assertStore();
  const mid = Math.floor(Number(id));
  if (!(mid > 0)) return;
  const m = await findMessage(mid);
  if (!m || !(await guestOwnedBy(m.guest_id, owner))) return;
  if (hasSupabase()) {
    await rest("PATCH", `messages?id=eq.${mid}`, { approved: !!approved });
    return;
  }
  await writeLocal(MESSAGES, (await readLocal<Message>(MESSAGES)).map((m) => (m.id === mid ? { ...m, approved: !!approved } : m)));
}

export async function deleteMessage(owner: string, id: number) {
  assertStore();
  const mid = Math.floor(Number(id));
  if (!(mid > 0)) return;
  const m = await findMessage(mid);
  if (!m || !(await guestOwnedBy(m.guest_id, owner))) return;
  if (hasSupabase()) {
    await rest("DELETE", `messages?id=eq.${mid}`);
    return;
  }
  await writeLocal(MESSAGES, (await readLocal<Message>(MESSAGES)).filter((m) => m.id !== mid));
}

/* ---------- Opens ---------- */

export type Open = { guest_id: string; first_at: string; last_at: string; count: number };
const OPENS = "opens.json";

/** Note that a guest opened their link (first time, latest time, count) */
export async function recordOpen(guestId: string) {
  assertStore();
  const gid = cleanId(guestId);
  if (!gid) return;
  if (hasSupabase()) {
    await rest("POST", "rpc/record_open", { gid });
    return;
  }
  const all = await readLocal<Open>(OPENS);
  const now = new Date().toISOString();
  const old = all.find((o) => o.guest_id === gid);
  const row: Open = old ? { ...old, last_at: now, count: old.count + 1 } : { guest_id: gid, first_at: now, last_at: now, count: 1 };
  await writeLocal(OPENS, [row, ...all.filter((o) => o.guest_id !== gid)]);
}

export async function listOpens(owner: string): Promise<Open[]> {
  const o = own(owner);
  if (hasSupabase()) {
    const j = joinOwner(o);
    return unembed(await rest<Open[]>("GET", `opens?select=guest_id,first_at,last_at,count${j.embed}&${j.filter}&order=first_at.desc&limit=${MAX_GUESTS}`));
  }
  if (isProd()) return [];
  const ids = await localGuestIds(o);
  return (await readLocal<Open>(OPENS)).filter((r) => ids.has(r.guest_id));
}

/* ---------- Check-in photos ---------- */

export type Checkin = { id: number; guest_id: string; path: string; created_at: string };
const CHECKINS = "checkins.json";
const BUCKET = "checkins";
export const MAX_CHECKIN_BYTES = 4 * 1024 * 1024;
export const MAX_CHECKINS_PER_GUEST = 10;
const PHOTO_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

async function storage(method: string, pathAndQuery: string, body?: BodyInit, type = "application/json") {
  const h = headers({ "Content-Type": type });
  const r = await fetch(`${url()}/storage/v1/${pathAndQuery}`, { method, headers: h, body, cache: "no-store" });
  if (!r.ok) throw new Error(`STORAGE_${r.status}`);
  return r;
}

/** One invite's check-in photos (admin), or one guest's */
export async function listCheckins(opts: { owner: string } | { guestId: string }): Promise<Checkin[]> {
  const gid = "guestId" in opts ? cleanId(opts.guestId) : "";
  const o = "owner" in opts ? own(opts.owner) : "";
  if (!gid && !o) return [];
  if (hasSupabase()) {
    const j = o ? joinOwner(o) : null;
    const q = [`select=id,guest_id,path,created_at${j ? j.embed : ""}`, "order=created_at.desc", "limit=1000"];
    if (j) q.push(j.filter);
    if (gid) q.push(`guest_id=eq.${gid}`);
    return unembed(await rest<Checkin[]>("GET", `checkins?${q.join("&")}`));
  }
  if (isProd()) return [];
  const ids = o ? await localGuestIds(o) : null;
  return (await readLocal<Checkin>(CHECKINS))
    .filter((c) => (!gid || c.guest_id === gid) && (!ids || ids.has(c.guest_id)))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/** Save a check-in photo for a guest (bytes already checked for size; type must be JPEG, PNG or WebP) */
export async function addCheckin(guestId: string, bytes: Uint8Array, type: string): Promise<Checkin> {
  assertStore();
  const gid = cleanId(guestId);
  const ext = PHOTO_TYPES[type];
  if (!gid || !ext) throw new Error("BAD_PHOTO");
  if (bytes.byteLength > MAX_CHECKIN_BYTES) throw new Error("TOO_BIG");
  if ((await listCheckins({ guestId: gid })).length >= MAX_CHECKINS_PER_GUEST) throw new Error("TOO_MANY");
  const file = `${gid}/${Date.now()}-${newId(6)}.${ext}`;
  if (hasSupabase()) {
    await storage("POST", `object/${BUCKET}/${file}`, new Blob([bytes as BlobPart], { type }), type);
    try {
      const rows = await rest<Checkin[]>("POST", "checkins?select=id,guest_id,path,created_at", { guest_id: gid, path: file }, "return=representation");
      return rows[0];
    } catch (e) {
      await storage("DELETE", `object/${BUCKET}`, JSON.stringify({ prefixes: [file] })).catch(() => {});
      throw e;
    }
  }
  const dir = path.join(LOCAL_DIR, "checkins", gid);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(LOCAL_DIR, "checkins", file), bytes);
  const all = await readLocal<Checkin>(CHECKINS);
  const row: Checkin = { id: all.reduce((n, c) => Math.max(n, c.id), 0) + 1, guest_id: gid, path: file, created_at: new Date().toISOString() };
  await writeLocal(CHECKINS, [row, ...all]);
  return row;
}

async function findCheckin(id: number): Promise<Checkin | null> {
  const cid = Math.floor(Number(id));
  if (!(cid > 0)) return null;
  if (hasSupabase()) {
    const rows = await rest<Checkin[]>("GET", `checkins?select=id,guest_id,path,created_at&id=eq.${cid}&limit=1`);
    return rows[0] ?? null;
  }
  if (isProd()) return null;
  return (await readLocal<Checkin>(CHECKINS)).find((c) => c.id === cid) ?? null;
}

/** For the admin: a short-lived link to the photo (Supabase), or the file itself (local dev) */
export async function checkinPhoto(owner: string, id: number): Promise<{ url: string } | { bytes: Buffer; type: string } | null> {
  const c = await findCheckin(id);
  if (!c || !(await guestOwnedBy(c.guest_id, owner))) return null;
  if (hasSupabase()) {
    const r = await storage("POST", `object/sign/${BUCKET}/${c.path}`, JSON.stringify({ expiresIn: 60 }));
    const { signedURL } = (await r.json()) as { signedURL?: string };
    return signedURL ? { url: `${url()}/storage/v1${signedURL}` } : null;
  }
  const ext = c.path.split(".").pop() ?? "";
  const type = Object.keys(PHOTO_TYPES).find((k) => PHOTO_TYPES[k] === ext) ?? "application/octet-stream";
  return { bytes: await readFile(path.join(LOCAL_DIR, "checkins", c.path)), type };
}

export async function deleteCheckin(owner: string, id: number) {
  assertStore();
  const c = await findCheckin(id);
  if (!c || !(await guestOwnedBy(c.guest_id, owner))) return;
  if (hasSupabase()) {
    await storage("DELETE", `object/${BUCKET}`, JSON.stringify({ prefixes: [c.path] }));
    await rest("DELETE", `checkins?id=eq.${c.id}`);
    return;
  }
  await rm(path.join(LOCAL_DIR, "checkins", c.path), { force: true });
  await writeLocal(CHECKINS, (await readLocal<Checkin>(CHECKINS)).filter((x) => x.id !== c.id));
}

/** Turn a failed Supabase call into a cause the admin can act on */
export function storeErrorCause(e: unknown): "noTables" | "noGrants" | "supabaseAuth" | "supabaseDown" | "storeFailed" {
  const m = e instanceof Error ? e.message : String(e);
  if (!m.startsWith("SUPABASE_")) return e instanceof Error && /fetch failed|abort|timeout|ENOTFOUND|ECONN/i.test(m + String(e.cause ?? "")) ? "supabaseDown" : "storeFailed";
  const [, status, code, msg = ""] = m.split("_");
  // Also a missing column (42703, PGRST204): schema.sql gained columns (e.g. guests.owner) and must be run again
  if (["PGRST205", "42P01", "42703", "PGRST204"].includes(code) || /relation .* does not exist|could not find the table|column .* does not exist/i.test(msg)) return "noTables";
  // 42501 = permission denied on the table; PGRST106 = schema not exposed in the Data API
  if (code === "42501" || code === "PGRST106" || /permission denied|schema must be one of/i.test(msg)) return "noGrants";
  if (status === "401" || status === "403" || /api key|jwt/i.test(msg)) return "supabaseAuth";
  if (status === "404") return "noTables";
  if (status.startsWith("5")) return "supabaseDown";
  return "storeFailed";
}
