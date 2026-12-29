"use server";

/* Server actions guests use on the ceremony day (meeting spots, "I'm at", photo wall) and for the private chat with
   the invite's owner. Each needs a signed guest link of that invite (lib/guest-access.ts). The day parts only work
   during the check-in window (lib/checkin.ts), or any time for the invite's owner testing their own invite. */
import { isOwner } from "@/lib/auth";
import { checkinOpen } from "@/lib/checkin";
import { getInvite } from "@/lib/content";
import { LEFT, WAY } from "@/lib/day";
import { guestLabel } from "@/lib/guest";
import { personOf } from "@/lib/guest-access";
import { addChat, guestsByIds, listChat, listPresence, listWall, markChatSeen, OWNER_WHO, setPresence, type StoredGuest } from "@/lib/store";
import { allow } from "@/lib/rate-limit";
import { signal } from "@/lib/live";
import { notifyOwner } from "@/lib/push";

export type DayError = "badLink" | "noStore" | "closed" | "failed";

export type DayLive = {
  /** Spot id the guest picked, "" = none */
  mine: string;
  /** Spot id the owner picked, "" = none */
  ownerSpot: string;
  /** Names of the people at each spot (and "way"), the guest included */
  at: Record<string, string[]>;
  wall: { id: number; who: string; caption: string; at: string }[];
};

async function dayGuest(token: unknown, site: unknown): Promise<StoredGuest | DayError> {
  const g = await personOf(token, site);
  if (typeof g === "string") return g;
  const invite = await getInvite(g.owner);
  if (!checkinOpen(invite.event.start) && !(await isOwner(g.owner))) return "closed";
  return g;
}

async function live(g: StoredGuest): Promise<DayLive> {
  const [invite, presence, wall] = await Promise.all([getInvite(g.owner), listPresence(g.owner), listWall(g.owner)]);
  // Names of the guests shown only (present or on the wall), not the whole guest list
  const guests = await guestsByIds(g.owner, [...presence.map((p) => p.who).filter((w) => w !== OWNER_WHO), ...wall.map((c) => c.guest_id)]);
  const names = new Map(guests.map((x) => [x.id, guestLabel({ prefix: x.prefix, name: x.name })]));
  const spots = new Set([...invite.day.spots.map((s) => s.id), WAY]);
  const at: Record<string, string[]> = {};
  let mine = "";
  let ownerSpot = "";
  for (const p of presence) {
    if (p.who === OWNER_WHO) {
      ownerSpot = p.spot === LEFT ? "" : p.spot;
      continue;
    }
    if (p.who === g.id) mine = p.spot;
    const name = names.get(p.who);
    if (!name || !spots.has(p.spot)) continue; // deleted guest, "gone home", or a spot that was removed
    (at[p.spot] ??= []).push(name);
  }
  return {
    mine,
    ownerSpot,
    at,
    wall: wall.map((c) => ({ id: c.id, who: names.get(c.guest_id) ?? "", caption: c.caption, at: c.created_at })),
  };
}

export async function loadDay(token: string, site: string): Promise<{ ok: true; live: DayLive } | { ok: false; error: DayError }> {
  const g = await dayGuest(token, site);
  if (typeof g === "string") return { ok: false, error: g };
  if (!(await allow("poll", g.id))) return { ok: false, error: "failed" };
  try {
    return { ok: true, live: await live(g) };
  } catch {
    return { ok: false, error: "failed" };
  }
}

export async function setMySpot(token: string, site: string, spot: string): Promise<{ ok: true; live: DayLive } | { ok: false; error: DayError }> {
  const g = await dayGuest(token, site);
  if (typeof g === "string") return { ok: false, error: g };
  if (!(await allow("poll", g.id))) return { ok: false, error: "failed" };
  try {
    const invite = await getInvite(g.owner);
    const ok = spot === WAY || spot === LEFT || spot === "" || invite.day.spots.some((s) => s.id === spot);
    if (!ok) return { ok: false, error: "failed" };
    await setPresence(g.owner, g.id, spot);
    signal(g.owner, ["day"]);
    return { ok: true, live: await live(g) };
  } catch {
    return { ok: false, error: "failed" };
  }
}

/* ---------- Chat ---------- */

export type ChatError = "badLink" | "noStore" | "empty" | "tooMany" | "slow" | "failed";
export type ChatLine = { id: number; mine: boolean; body: string; at: string };
export type ChatResult = { ok: true; lines: ChatLine[] } | { ok: false; error: ChatError };

const lineOf = (c: { id: number; from_owner: boolean; body: string; created_at: string }): ChatLine => ({
  id: c.id,
  mine: !c.from_owner,
  body: c.body,
  at: c.created_at,
});

/** Messages newer than afterId; also marks the owner's messages as read */
export async function loadChat(token: string, site: string, afterId = 0): Promise<ChatResult> {
  const g = await personOf(token, site);
  if (typeof g === "string") return { ok: false, error: g };
  if (!(await allow("poll", g.id))) return { ok: false, error: "slow" };
  try {
    const rows = await listChat(g.owner, g.id, afterId);
    if (rows.some((c) => c.from_owner && !c.seen)) await markChatSeen(g.owner, g.id, "guest");
    return { ok: true, lines: rows.map(lineOf) };
  } catch {
    return { ok: false, error: "failed" };
  }
}

export async function sendChat(token: string, site: string, body: string, afterId = 0): Promise<ChatResult> {
  const g = await personOf(token, site);
  if (typeof g === "string") return { ok: false, error: g };
  if (!(await allow("chat", g.id))) return { ok: false, error: "slow" };
  try {
    await addChat(g.owner, g.id, false, String(body ?? ""));
    signal(g.owner, ["guest", "admin"], g.id);
    if (!(await isOwner(g.owner))) notifyOwner(g.owner, "chat", guestLabel({ prefix: g.prefix, name: g.name }), String(body ?? "").trim(), { guestId: g.id });
    return { ok: true, lines: (await listChat(g.owner, g.id, afterId)).map(lineOf) };
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    return { ok: false, error: m === "EMPTY" ? "empty" : m === "TOO_MANY" ? "tooMany" : "failed" };
  }
}
