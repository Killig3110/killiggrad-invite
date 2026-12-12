/* Who a guest is, from their signed link and the invite they opened (site = the invite's owner, lib/owner.ts).
   Used by every guest action: the link must be signed for that invite, the invite's account must be active,
   and the guest must still exist on the server and belong to that invite. Server only. */
import "server-only";
import { ownerActive } from "./accounts";
import { verifyGuestToken } from "./guest-link";
import { MAIN_OWNER, ownerFromSegment } from "./owner";
import { canStore, getGuest, type StoredGuest } from "./store";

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
    return stored && stored.owner === owner ? stored : "badLink"; // deleted guests can't reply
  } catch {
    return "failed";
  }
}
