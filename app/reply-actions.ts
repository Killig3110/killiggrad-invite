"use server";

/* Server actions guests use from the invite: RSVP, guestbook message, and "opened the link".
   Each one only works with a signed guest link of that invite (site = the invite's owner, lib/owner.ts) whose guest
   still exists on the server. */
import { isOwner } from "@/lib/auth";
import { guestOf } from "@/lib/guest-access";
import { addMessage, recordOpen, saveRsvp } from "@/lib/store";

export type ReplyError = "badLink" | "noStore" | "empty" | "tooMany" | "failed";
export type RsvpResult = { ok: true; attending: boolean; companions: number } | { ok: false; error: ReplyError };
export type MessageResult = { ok: true } | { ok: false; error: ReplyError };

export async function sendRsvp(token: string, site: string, attending: boolean, companions: number): Promise<RsvpResult> {
  const g = await guestOf(token, site);
  if (typeof g === "string") return { ok: false, error: g };
  try {
    const r = await saveRsvp(g, attending === true, companions);
    return { ok: true, attending: r.attending, companions: r.companions };
  } catch {
    return { ok: false, error: "failed" };
  }
}

export async function sendMessage(token: string, site: string, body: string): Promise<MessageResult> {
  const g = await guestOf(token, site);
  if (typeof g === "string") return { ok: false, error: g };
  try {
    await addMessage(g, String(body ?? ""));
    return { ok: true };
  } catch (e) {
    const code = e instanceof Error ? e.message : "";
    return { ok: false, error: code === "EMPTY" ? "empty" : code === "TOO_MANY" ? "tooMany" : "failed" };
  }
}

/** Called once per browser tab when a guest opens their link. The invite's owner previewing a link is not counted. */
export async function markOpened(token: string, site: string): Promise<void> {
  const g = await guestOf(token, site);
  if (typeof g === "string" || (await isOwner(g.owner))) return;
  try {
    await recordOpen(g);
  } catch {
    // Tracking must never break the invite
  }
}
