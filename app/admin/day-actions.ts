"use server";

/* Server actions for the ceremony day and chat in the admin. All require a login and only touch the logged-in
   owner's data. */
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { signal } from "@/lib/live";
import { getInvite, saveInvite } from "@/lib/content";
import { cleanupPhotos } from "@/lib/photo-cleanup";
import { LEFT, WAY, type DayPlan } from "@/lib/day";
import { guestLabel } from "@/lib/guest";
import {
  addChat,
  listAllChats,
  listChat,
  listGuests,
  listPresence,
  markChatSeen,
  OWNER_WHO,
  setCheckinApproved,
  setPresence,
} from "@/lib/store";

export async function saveDay(plan: DayPlan): Promise<{ ok: true; plan: DayPlan } | { ok: false }> {
  const { owner } = await requireAdmin();
  try {
    const current = await getInvite(owner);
    const saved = await saveInvite(owner, { ...current, day: plan });
    revalidatePath("/", "layout");
    after(() => cleanupPhotos(owner, current, saved).catch((e) => console.error("photo cleanup:", e)));
    return { ok: true, plan: saved.day };
  } catch {
    return { ok: false };
  }
}

export type BoardRow = { who: string; spot: string; at: string };
export type Board = { me: string; rows: BoardRow[] };

export async function loadBoard(): Promise<Board | null> {
  const { owner } = await requireAdmin();
  try {
    const [presence, guests] = await Promise.all([listPresence(owner), listGuests(owner)]);
    const names = new Map(guests.map((g) => [g.id, guestLabel({ prefix: g.prefix, name: g.name })]));
    let me = "";
    const rows: BoardRow[] = [];
    for (const p of presence) {
      if (p.who === OWNER_WHO) me = p.spot;
      else if (names.has(p.who) && p.spot) rows.push({ who: names.get(p.who)!, spot: p.spot, at: p.updated_at });
    }
    return { me, rows };
  } catch {
    return null;
  }
}

/** Where the owner is ("" to clear), shown to guests in the day sheet */
export async function setMySpot(spot: string): Promise<Board | null> {
  const { owner } = await requireAdmin();
  try {
    const invite = await getInvite(owner);
    if (spot && spot !== WAY && spot !== LEFT && !invite.day.spots.some((s) => s.id === spot)) return null;
    await setPresence(owner, OWNER_WHO, spot);
    signal(owner, ["day"]);
  } catch {
    return null;
  }
  return loadBoard();
}

export async function approveWall(id: number, approved: boolean): Promise<boolean> {
  const { owner } = await requireAdmin();
  try {
    await setCheckinApproved(owner, id, approved === true);
    signal(owner, ["day"]);
    return true;
  } catch {
    return false;
  }
}

/* ---------- Chat ---------- */

export type Thread = { guestId: string; who: string; last: string; lastAt: string; fromOwner: boolean; unread: number };
export type OwnerLine = { id: number; mine: boolean; body: string; at: string };

export async function loadInbox(): Promise<Thread[] | null> {
  const { owner } = await requireAdmin();
  try {
    const [chats, guests] = await Promise.all([listAllChats(owner), listGuests(owner)]);
    const names = new Map(guests.map((g) => [g.id, guestLabel({ prefix: g.prefix, name: g.name })]));
    const threads = new Map<string, Thread>();
    for (const c of chats) {
      if (!names.has(c.guest_id)) continue;
      let t = threads.get(c.guest_id);
      if (!t) {
        t = { guestId: c.guest_id, who: names.get(c.guest_id)!, last: c.body, lastAt: c.created_at, fromOwner: c.from_owner, unread: 0 };
        threads.set(c.guest_id, t);
      }
      if (!c.from_owner && !c.seen) t.unread++;
    }
    return [...threads.values()];
  } catch {
    return null;
  }
}

const lineOf = (c: { id: number; from_owner: boolean; body: string; created_at: string }): OwnerLine => ({ id: c.id, mine: c.from_owner, body: c.body, at: c.created_at });

/** A conversation (newer than afterId); marks the guest's messages as read */
export async function loadThread(guestId: string, afterId = 0): Promise<OwnerLine[] | null> {
  const { owner } = await requireAdmin();
  try {
    const rows = await listChat(owner, String(guestId), afterId);
    if (rows.some((c) => !c.from_owner && !c.seen)) await markChatSeen(owner, String(guestId), "owner");
    return rows.map(lineOf);
  } catch {
    return null;
  }
}

export async function replyChat(guestId: string, body: string, afterId = 0): Promise<OwnerLine[] | null> {
  const { owner } = await requireAdmin();
  try {
    const guests = await listGuests(owner);
    if (!guests.some((g) => g.id === guestId)) return null;
    await addChat(owner, guestId, true, String(body ?? ""));
    signal(owner, ["guest", "admin"], guestId);
    return (await listChat(owner, guestId, afterId)).map(lineOf);
  } catch {
    return null;
  }
}
