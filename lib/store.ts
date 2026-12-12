/* Guest data storage: Supabase (free tier) through its REST API, no extra library.
   In local dev without Supabase, falls back to .data/*.json (gitignored).
   Server only. The secret key never reaches the browser. */
import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { clean, cleanId, type Guest } from "./guest";
import { isLang } from "./i18n";

export type StoredGuest = { id: string; prefix: string; name: string; template: string; lang: string; created_at: string };

const url = () => (process.env.SUPABASE_URL ?? "").replace(/\/+$/, "");
const secretKey = () => process.env.SUPABASE_SECRET_KEY ?? "";
export const hasSupabase = () => /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url()) && secretKey().length > 20;
const isProd = () => process.env.NODE_ENV === "production";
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

async function rest<T>(method: string, pathAndQuery: string, body?: unknown, prefer?: string): Promise<T> {
  const r = await fetch(`${url()}/rest/v1/${pathAndQuery}`, {
    method,
    headers: headers(prefer ? { Prefer: prefer } : {}),
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`SUPABASE_${r.status}`);
  const text = await r.text();
  return (text ? JSON.parse(text) : null) as T;
}

/* ---------- Local dev files ---------- */

const LOCAL_DIR = path.join(process.cwd(), ".data");
async function readLocal<T>(name: string): Promise<T[]> {
  try {
    const v = JSON.parse(await readFile(path.join(LOCAL_DIR, name), "utf8"));
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
async function writeLocal(name: string, rows: unknown[]) {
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

export async function listGuests(): Promise<StoredGuest[]> {
  if (hasSupabase()) return rest<StoredGuest[]>("GET", `guests?select=id,prefix,name,template,lang,created_at&order=created_at.desc&limit=${MAX_GUESTS}`);
  if (isProd()) return [];
  const rows = await readLocal<StoredGuest>(GUESTS);
  return rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function getGuest(id: string): Promise<StoredGuest | null> {
  const gid = cleanId(id);
  if (!gid) return null;
  if (hasSupabase()) {
    const rows = await rest<StoredGuest[]>("GET", `guests?select=id,prefix,name,template,lang,created_at&id=eq.${gid}&limit=1`);
    return rows[0] ?? null;
  }
  if (isProd()) return null;
  return (await readLocal<StoredGuest>(GUESTS)).find((g) => g.id === gid) ?? null;
}

/** Store one or more new guests and return them with their ids */
export async function addGuests(list: Guest[]): Promise<StoredGuest[]> {
  assertStore();
  const now = Date.now();
  const rows: StoredGuest[] = list
    .map((g, i) => ({
      id: newId(),
      prefix: clean(g.prefix),
      name: clean(g.name),
      template: clean(g.template).replace(/[^a-z0-9-]/g, ""),
      lang: isLang(g.lang) && g.lang !== "vi" ? g.lang : "",
      created_at: new Date(now + i).toISOString(), // keeps input order for bulk creation
    }))
    .filter((g) => g.name)
    .slice(0, 200);
  if (!rows.length) return [];
  if (hasSupabase()) return rest<StoredGuest[]>("POST", "guests", rows, "return=representation");
  const all = await readLocal<StoredGuest>(GUESTS);
  await writeLocal(GUESTS, [...rows, ...all].slice(0, MAX_GUESTS));
  return rows;
}

export async function deleteGuest(id: string) {
  assertStore();
  const gid = cleanId(id);
  if (!gid) return;
  if (hasSupabase()) {
    await rest("DELETE", `guests?id=eq.${gid}`);
    return;
  }
  await writeLocal(GUESTS, (await readLocal<StoredGuest>(GUESTS)).filter((g) => g.id !== gid));
  // Same as "on delete cascade" in Supabase
  for (const file of ["rsvps.json", "messages.json", "opens.json"]) {
    const rows = await readLocal<{ guest_id: string }>(file);
    if (rows.length) await writeLocal(file, rows.filter((r) => r.guest_id !== gid));
  }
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

export async function listRsvps(): Promise<Rsvp[]> {
  if (hasSupabase()) return rest<Rsvp[]>("GET", `rsvps?select=guest_id,attending,companions,updated_at&order=updated_at.desc&limit=${MAX_GUESTS}`);
  if (isProd()) return [];
  return readLocal<Rsvp>(RSVPS);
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

/** Approved messages (shown on the invite), or every message (admin) */
export async function listMessages(opts: { approvedOnly?: boolean; guestId?: string } = {}): Promise<Message[]> {
  const gid = opts.guestId ? cleanId(opts.guestId) : "";
  if (hasSupabase()) {
    const q = [`select=${MSG_COLS}`, "order=created_at.desc", "limit=500"];
    if (opts.approvedOnly) q.push("approved=is.true");
    if (gid) q.push(`guest_id=eq.${gid}`);
    return rest<Message[]>("GET", `messages?${q.join("&")}`);
  }
  if (isProd()) return [];
  return (await readLocal<Message>(MESSAGES))
    .filter((m) => (!opts.approvedOnly || m.approved) && (!gid || m.guest_id === gid))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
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

export async function setMessageApproved(id: number, approved: boolean) {
  assertStore();
  const mid = Math.floor(Number(id));
  if (!(mid > 0)) return;
  if (hasSupabase()) {
    await rest("PATCH", `messages?id=eq.${mid}`, { approved: !!approved });
    return;
  }
  await writeLocal(MESSAGES, (await readLocal<Message>(MESSAGES)).map((m) => (m.id === mid ? { ...m, approved: !!approved } : m)));
}

export async function deleteMessage(id: number) {
  assertStore();
  const mid = Math.floor(Number(id));
  if (!(mid > 0)) return;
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

export async function listOpens(): Promise<Open[]> {
  if (hasSupabase()) return rest<Open[]>("GET", `opens?select=guest_id,first_at,last_at,count&order=first_at.desc&limit=${MAX_GUESTS}`);
  if (isProd()) return [];
  return readLocal<Open>(OPENS);
}
