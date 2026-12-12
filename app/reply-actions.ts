"use server";

/* Server actions guests use from the invite: RSVP, guestbook message, and "opened the link".
   Each one only works with a signed guest link whose guest still exists on the server. */
import { tokenGuestId, verifyGuestToken } from "@/lib/guest-link";
import { isAdminOf } from "@/lib/auth";
import { addMessage, canStore, getGuest, recordOpen, saveRsvp, type StoredGuest } from "@/lib/store";

export type ReplyError = "badLink" | "noStore" | "empty" | "tooMany" | "failed";
export type RsvpResult = { ok: true; attending: boolean; companions: number } | { ok: false; error: ReplyError };
export type MessageResult = { ok: true } | { ok: false; error: ReplyError };

async function guestOf(token: unknown): Promise<StoredGuest | ReplyError> {
  if (!canStore()) return "noStore";
  const t = String(token ?? "");
  const id = tokenGuestId(t);
  if (!id) return "badLink";
  try {
    const g = await getGuest(id); // deleted guests can't reply
    // The signature is checked against the guest's own invite, so a link only works for the invite it was made for
    return g && verifyGuestToken(t, g.owner)?.id === g.id ? g : "badLink";
  } catch {
    return "failed";
  }
}

export async function sendRsvp(token: string, attending: boolean, companions: number): Promise<RsvpResult> {
  const g = await guestOf(token);
  if (typeof g === "string") return { ok: false, error: g };
  try {
    const r = await saveRsvp(g.id, attending === true, companions);
    return { ok: true, attending: r.attending, companions: r.companions };
  } catch {
    return { ok: false, error: "failed" };
  }
}

export async function sendMessage(token: string, body: string): Promise<MessageResult> {
  const g = await guestOf(token);
  if (typeof g === "string") return { ok: false, error: g };
  try {
    await addMessage(g, String(body ?? ""));
    return { ok: true };
  } catch (e) {
    const code = e instanceof Error ? e.message : "";
    return { ok: false, error: code === "EMPTY" ? "empty" : code === "TOO_MANY" ? "tooMany" : "failed" };
  }
}

/** Called once per browser tab when a guest opens their link. The admin previewing a link is not counted. */
export async function markOpened(token: string): Promise<void> {
  const g = await guestOf(token);
  if (typeof g === "string" || (await isAdminOf(g.owner))) return;
  try {
    await recordOpen(g.id);
  } catch {
    // Tracking must never break the invite
  }
}
