/* Short-burst limits for what guests send from the invite (wishes, RSVP, chat, check-in photos) and for the reads
   it repeats (poll), against spam and scripted load.
   The totals per guest (5 wishes, 10 photos, 300 chat lines) are enforced in lib/store.ts; this only slows down bursts.
   Counted per guest link AND per IP, in each server's memory (Vercel may run several instances at once), so it is
   one layer, not a hard guarantee. Server only. */
import "server-only";
import { headers } from "next/headers";

type Rule = { max: number; windowMs: number };
const MIN = 60_000;

export const LIMITS = {
  wish: { guest: { max: 3, windowMs: MIN }, ip: { max: 15, windowMs: 10 * MIN } },
  rsvp: { guest: { max: 6, windowMs: MIN }, ip: { max: 30, windowMs: 10 * MIN } },
  // New people answering through an open link (each one adds a guest): per link, and a few per device/IP.
  // The IP cap allows a family answering one by one on the same Wi-Fi.
  join: { guest: { max: 20, windowMs: MIN }, ip: { max: 8, windowMs: 10 * MIN } },
  chat: { guest: { max: 12, windowMs: MIN }, ip: { max: 60, windowMs: 10 * MIN } },
  checkin: { guest: { max: 4, windowMs: MIN }, ip: { max: 20, windowMs: 10 * MIN } },
  // Reads the invite repeats on its own (day hub, chat, new wishes, "I'm at"). Pages poll every 5-60 s, so this only
  // stops scripts; the IP cap is high because guests at the venue may share one Wi-Fi address.
  poll: { guest: { max: 60, windowMs: MIN }, ip: { max: 3000, windowMs: 10 * MIN } },
} satisfies Record<string, { guest: Rule; ip: Rule }>;
export type LimitKind = keyof typeof LIMITS;

const hits = new Map<string, number[]>();

/** Records one hit; false = over the limit (the hit is not counted then) */
function take(key: string, r: Rule, now: number) {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < r.windowMs);
  if (recent.length >= r.max) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}

function sweep(now: number) {
  if (hits.size < 5000) return;
  for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > 10 * MIN) hits.delete(k);
}

export async function clientIp() {
  const h = await headers();
  // On Vercel, x-forwarded-for is set by Vercel, so clients can't spoof it
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/** true = allowed. guestId comes from a verified guest link. */
export async function allow(kind: LimitKind, guestId: string): Promise<boolean> {
  const now = Date.now();
  sweep(now);
  const rule = LIMITS[kind];
  const ip = await clientIp();
  if (!take(`${kind}:ip:${ip}`, rule.ip, now)) return false;
  return take(`${kind}:g:${guestId}`, rule.guest, now);
}

/** Limits for forms anyone can send without a guest link (the home page's account request), per IP only */
const PUBLIC: Record<"request", Rule[]> = {
  // A person may fix a typo and resend once or twice; more than that is a script
  request: [
    { max: 3, windowMs: 10 * MIN },
    { max: 6, windowMs: 24 * 60 * MIN },
  ],
};

/** true = allowed */
export async function allowPublic(kind: keyof typeof PUBLIC): Promise<boolean> {
  const now = Date.now();
  sweep(now);
  const ip = await clientIp();
  const rules = PUBLIC[kind];
  // Check every window before counting, so a refused try doesn't use up the longer window
  const key = (i: number) => `${kind}:pub${i}:${ip}`;
  if (rules.some((r, i) => (hits.get(key(i)) ?? []).filter((t) => now - t < r.windowMs).length >= r.max)) return false;
  rules.forEach((r, i) => take(key(i), r, now));
  return true;
}
