"use server";

/* Server actions guests use from the invite: RSVP, guestbook message, and "opened the link".
   Each one only works with a signed guest link of that invite (site = the invite's owner, lib/owner.ts) whose guest
   still exists on the server. */
import { isOwner } from "@/lib/auth";
import { guestOf, personOf } from "@/lib/guest-access";
import { signGuest } from "@/lib/guest-link";
import { addMessage, canStore, isOpenLink, joinOpenLink, listMessages, recordOpen, saveRsvp, unreadForGuest } from "@/lib/store";
import { toShown, type ShownMessage } from "@/lib/wishes";
import { isLang, type Lang } from "@/lib/i18n";
import { allow } from "@/lib/rate-limit";
import { signal } from "@/lib/live";
import { notifyOwner } from "@/lib/push";
import { guestLabel } from "@/lib/guest";

export type ReplyError = "badLink" | "noStore" | "empty" | "tooMany" | "slow" | "failed";
export type RsvpResult = { ok: true; attending: boolean; companions: number } | { ok: false; error: ReplyError };
export type MessageResult = { ok: true; wish: ShownMessage } | { ok: false; error: ReplyError };

export async function sendRsvp(token: string, site: string, attending: boolean, companions: number): Promise<RsvpResult> {
  const g = await personOf(token, site);
  if (typeof g === "string") return { ok: false, error: g };
  if (!(await allow("rsvp", g.id))) return { ok: false, error: "slow" };
  try {
    const r = await saveRsvp(g, attending === true, companions);
    signal(g.owner, ["admin"]);
    if (!(await isOwner(g.owner))) notifyOwner(g.owner, "rsvp", guestLabel({ prefix: g.prefix, name: g.name }), "", { yes: r.attending });
    return { ok: true, attending: r.attending, companions: r.companions };
  } catch {
    return { ok: false, error: "failed" };
  }
}

export async function sendMessage(token: string, site: string, body: string, lang: Lang = "vi"): Promise<MessageResult> {
  const g = await personOf(token, site);
  if (typeof g === "string") return { ok: false, error: g };
  if (!(await allow("wish", g.id))) return { ok: false, error: "slow" };
  try {
    const m = await addMessage(g, String(body ?? ""));
    signal(g.owner, ["wish", "admin"]);
    if (!(await isOwner(g.owner))) notifyOwner(g.owner, "book", guestLabel({ prefix: g.prefix, name: g.name }), m.body);
    return { ok: true, wish: toShown([m], isLang(lang) ? lang : "vi")[0] };
  } catch (e) {
    const code = e instanceof Error ? e.message : "";
    return { ok: false, error: code === "EMPTY" ? "empty" : code === "TOO_MANY" ? "tooMany" : "failed" };
  }
}

export type JoinResult = { ok: true; token: string } | { ok: false; error: ReplyError };

/** Someone answering through an open link: they become a guest of their own with their name and RSVP, and get their
    own signed link (the invite switches to it, so a later change updates the same answer instead of adding one).
    hp = a hidden field people never fill in; bots that fill every field are dropped quietly. */
export async function joinOpen(token: string, site: string, name: string, attending: boolean, companions: number, hp = ""): Promise<JoinResult> {
  const link = await guestOf(token, site);
  if (typeof link === "string") return { ok: false, error: link };
  if (!isOpenLink(link)) return { ok: false, error: "badLink" };
  if (String(hp ?? "").trim()) return { ok: false, error: "failed" };
  if (!String(name ?? "").trim()) return { ok: false, error: "empty" };
  if (!(await allow("join", link.id))) return { ok: false, error: "slow" };
  try {
    const g = await joinOpenLink(link, String(name), attending === true, companions);
    signal(g.owner, ["admin"]);
    if (!(await isOwner(g.owner))) notifyOwner(g.owner, "rsvp", g.name, "", { yes: attending === true });
    return { ok: true, token: signGuest({ ...g, template: g.template || undefined, lang: g.lang === "en" ? "en" : undefined, v: 1 }, g.owner) };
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

export type Ping = { ok: true; unread: number; wishes: ShownMessage[] } | { ok: false };

/** Checked every little while by the invite: new wishes (to float on the card) and, for a guest, how many of the
    owner's chat messages they haven't read. Works with a signed guest link, or for the owner on their own invite. */
export async function ping(site: string, token: string, lang: Lang, afterWish = 0): Promise<Ping> {
  if (!canStore()) return { ok: false };
  const g = token ? await guestOf(token, site) : "badLink";
  const owner = typeof g === "string" ? ((await isOwner(site)) ? site : null) : g.owner;
  if (!owner) return { ok: false };
  if (typeof g !== "string" && !(await allow("poll", g.id))) return { ok: false };
  try {
    const [rows, unread] = await Promise.all([
      listMessages(owner, { approvedOnly: true }),
      typeof g === "string" ? Promise.resolve(0) : unreadForGuest(owner, g.id),
    ]);
    const after = Math.max(0, Number(afterWish) || 0);
    return { ok: true, unread, wishes: toShown(rows.filter((m) => m.id > after), isLang(lang) ? lang : "vi") };
  } catch {
    return { ok: false };
  }
}
