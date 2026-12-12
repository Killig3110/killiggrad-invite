/* Wrong-password limit for /admin/login, shared by every server through Supabase (table login_fails, function
   login_fail in supabase/schema.sql), so it holds on Vercel where requests land on different instances.
   - Per IP: 5 misses, then blocked for the rest of the 15-minute window.
   - Per username: 20 misses, so guessing one account from many IPs is slow too (low enough to stop guessing,
     high enough that a stranger can't easily lock the owner out for long).
   IPs are stored only as a keyed hash. Without Supabase (local dev) or before schema.sql is run again, an
   in-memory counter is used instead. Server only. */
import "server-only";
import { createHmac } from "node:crypto";
import { hasSupabase, rest } from "./store";

const WINDOW_S = 15 * 60;
const MAX_IP = 5;
const MAX_USER = 20;

const ipKey = (ip: string) => "ip:" + createHmac("sha256", process.env.SESSION_SECRET ?? "").update(ip).digest("base64url").slice(0, 24);
const userKey = (user: string) => "user:" + user;
const keys = (ip: string, user: string) => [
  { key: ipKey(ip), max: MAX_IP },
  { key: userKey(user), max: MAX_USER },
];

/* ---------- In-memory fallback ---------- */
const mem = new Map<string, { count: number; until: number }>();
function memGet(key: string) {
  const f = mem.get(key);
  if (f && Date.now() > f.until) {
    mem.delete(key);
    return 0;
  }
  return f?.count ?? 0;
}
function memHit(key: string) {
  const now = Date.now();
  const f = mem.get(key);
  if (!f || now > f.until) mem.set(key, { count: 1, until: now + WINDOW_S * 1000 });
  else f.count++;
  if (mem.size > 5000) for (const [k, v] of mem) if (now > v.until) mem.delete(k);
}

const missingTable = (e: unknown) => e instanceof Error && /_(PGRST205|PGRST202|42P01|42883)_/.test(e.message);

/** Whether this IP or this username has had too many wrong passwords lately */
export async function loginBlocked(ip: string, user: string): Promise<boolean> {
  const ks = keys(ip, user);
  if (hasSupabase()) {
    try {
      const list = ks.map((k) => `"${k.key.replace(/"/g, "")}"`).join(",");
      const rows = await rest<{ key: string; count: number; until: string }[]>("GET", `login_fails?select=key,count,until&key=in.(${encodeURIComponent(list)})`);
      const now = Date.now();
      return ks.some((k) => rows.some((r) => r.key === k.key && new Date(r.until).getTime() > now && r.count >= k.max));
    } catch (e) {
      if (!missingTable(e)) console.error("login guard:", e instanceof Error ? e.message : e);
    }
  }
  return ks.some((k) => memGet(k.key) >= k.max);
}

export async function recordFailure(ip: string, user: string) {
  const ks = keys(ip, user);
  for (const k of ks) memHit(k.key);
  if (!hasSupabase()) return;
  try {
    for (const k of ks) await rest("POST", "rpc/login_fail", { k: k.key, window_seconds: WINDOW_S });
  } catch (e) {
    if (!missingTable(e)) console.error("login guard:", e instanceof Error ? e.message : e);
  }
}

/** After a right password: forget the misses of this IP and username, and now and then drop old rows */
export async function clearFailures(ip: string, user: string) {
  const ks = keys(ip, user).map((k) => k.key);
  for (const k of ks) mem.delete(k);
  if (!hasSupabase()) return;
  const list = ks.map((k) => `"${k}"`).join(",");
  await rest("DELETE", `login_fails?key=in.(${encodeURIComponent(list)})`).catch(() => {});
  if (Math.random() < 0.2) await rest("DELETE", `login_fails?until=lt.${encodeURIComponent(new Date(Date.now() - 86400000).toISOString())}`).catch(() => {});
}
