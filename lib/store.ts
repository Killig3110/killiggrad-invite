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
}
