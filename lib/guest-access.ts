/* Who a guest is, from their signed link and the invite they opened (site = the invite's owner, lib/owner.ts).
   Used by every guest action: the link must be signed for that invite, the invite's account must be active,
   and the guest must still exist on the server and belong to that invite. Server only. */
import "server-only";
import { cache } from "react";
import type { Guest } from "./guest";
import { ownerActive } from "./accounts";
import { verifyGuestToken, type SignedGuest } from "./guest-link";
import { MAIN_OWNER, ownerFromSegment } from "./owner";
import { canStore, getGuest, isOpenLink, type StoredGuest } from "./store";

export type AccessError = "badLink" | "noStore" | "failed";

export async function guestOf(token: unknown, site: unknown): Promise<StoredGuest | AccessError> {
  if (!canStore()) return "noStore";
  const owner = site === MAIN_OWNER ? MAIN_OWNER : ownerFromSegment(String(site ?? ""));
  if (!owner) return "badLink";
  const g = verifyGuestToken(String(token ?? ""), owner);
  if (!g) return "badLink";
  try {
    if (!(await ownerActive(owner))) return "badLink";
    const stored = await getGuest(g.id);
    // deleted guests and revoked links (an older link version) can't reply
    return stored && stored.owner === owner && (stored.link_v ?? 1) === (g.v ?? 1) ? stored : "badLink";
  } catch {
    return "failed";
  }
}

/** The stored guest's template ("" = the invite's default) and whether it is an open link, when the link is live;
    false when it was deleted or revoked */
const linkLive = cache(async (id: string, v: number, owner: string): Promise<{ template: string; open: boolean } | false | null> => {
  try {
    const stored = await getGuest(id);
    return !!stored && stored.owner === owner && (stored.link_v ?? 1) === v ? { template: stored.template ?? "", open: isOpenLink(stored) } : false;
  } catch {
    return null; // storage down: don't break invites already sent; replies are still checked by guestOf
  }
});

/** The guest of a signed link, or null when that guest was deleted or the link was revoked (then the invite shows
    the generic greeting). The template comes from the stored guest, so changing it in admin also changes links
    already sent. Unsigned dev links pass through. Read once per request. */
export async function liveGuest<G extends SignedGuest | Guest | null>(g: G, owner: string): Promise<G | null> {
  if (!g || !("id" in g) || !g.id || !canStore()) return g;
  const live = await linkLive(g.id, (g as SignedGuest).v ?? 1, owner);
  if (live === false) return null;
  if (live === null) return g;
  return { ...g, template: live.template || undefined };
}

/** Whether a signed link is an open link (many people answer through it, each with their own name) */
export async function isOpenGuest(g: SignedGuest | Guest | null, owner: string): Promise<boolean> {
  if (!g || !("id" in g) || !g.id || !canStore()) return false;
  const live = await linkLive(g.id, (g as SignedGuest).v ?? 1, owner);
  return !!live && live.open;
}

/** guestOf for actions that belong to one person (wishes, chat, "I'm at", photos): an open link isn't a person */
export async function personOf(token: unknown, site: unknown): Promise<StoredGuest | AccessError> {
  const g = await guestOf(token, site);
  return typeof g !== "string" && isOpenLink(g) ? "badLink" : g;
}
