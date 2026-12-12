/* Nơi lưu dữ liệu khách mời: Supabase (gói miễn phí) qua REST API, không cần thêm thư viện.
   Chạy trên máy mà chưa cấu hình Supabase thì lưu tạm vào .data/*.json (đã gitignore).
   Chỉ chạy trên server. Khoá secret không bao giờ được gửi xuống trình duyệt. */
import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { clean, cleanId, type Guest } from "./guest";

export type StoredGuest = { id: string; prefix: string; name: string; template: string; created_at: string };

const url = () => (process.env.SUPABASE_URL ?? "").replace(/\/+$/, "");
const secretKey = () => process.env.SUPABASE_SECRET_KEY ?? "";
export const hasSupabase = () => /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url()) && secretKey().length > 20;
const isProd = () => process.env.NODE_ENV === "production";
/** Lưu được không: có Supabase, hoặc đang chạy trên máy */
export const canStore = () => hasSupabase() || !isProd();

export function storeSetupProblem(): string | null {
  if (hasSupabase()) return null;
  if (!url() && !secretKey()) return "Chưa nối Supabase (biến SUPABASE_URL và SUPABASE_SECRET_KEY), nên chưa lưu được danh sách khách.";
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url())) return "SUPABASE_URL chưa đúng dạng https://<mã dự án>.supabase.co.";
  return "SUPABASE_SECRET_KEY chưa đúng (lấy ở Supabase > Project Settings > API Keys > Secret keys).";
}

/* ---------- Supabase REST ---------- */

function headers(extra: Record<string, string> = {}) {
  const k = secretKey();
  // Khoá kiểu mới (sb_secret_...) chỉ gửi qua apikey; khoá kiểu cũ (service_role, dạng JWT) gửi cả Authorization.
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

/* ---------- File tạm khi chạy trên máy ---------- */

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

/* ---------- Khách mời ---------- */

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
  if (hasSupabase()) return rest<StoredGuest[]>("GET", `guests?select=id,prefix,name,template,created_at&order=created_at.desc&limit=${MAX_GUESTS}`);
  if (isProd()) return [];
  const rows = await readLocal<StoredGuest>(GUESTS);
  return rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function getGuest(id: string): Promise<StoredGuest | null> {
  const gid = cleanId(id);
  if (!gid) return null;
  if (hasSupabase()) {
    const rows = await rest<StoredGuest[]>("GET", `guests?select=id,prefix,name,template,created_at&id=eq.${gid}&limit=1`);
    return rows[0] ?? null;
  }
  if (isProd()) return null;
  return (await readLocal<StoredGuest>(GUESTS)).find((g) => g.id === gid) ?? null;
}

/** Lưu một hoặc nhiều khách mới, trả về khách đã có id */
export async function addGuests(list: Guest[]): Promise<StoredGuest[]> {
  assertStore();
  const now = Date.now();
  const rows: StoredGuest[] = list
    .map((g, i) => ({
      id: newId(),
      prefix: clean(g.prefix),
      name: clean(g.name),
      template: clean(g.template).replace(/[^a-z0-9-]/g, ""),
      created_at: new Date(now + i).toISOString(), // giữ đúng thứ tự khi tạo hàng loạt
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
