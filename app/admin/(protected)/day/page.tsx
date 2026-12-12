/* Ceremony day: reminder messages, meeting spots on a map, who is where. */
import { adminLang } from "@/lib/admin-lang";
import { requireAdmin } from "@/lib/auth";
import { checkinWindow } from "@/lib/checkin";
import { canSave, getInvite, hasBlob } from "@/lib/content";
import { guestLabel } from "@/lib/guest";
import { signGuest } from "@/lib/guest-link";
import { isLang } from "@/lib/i18n";
import { invitePath } from "@/lib/owner";
import { canStore, listGuests, listRsvps } from "@/lib/store";
import DayAdmin, { type RemindGuest } from "./DayAdmin";

export const dynamic = "force-dynamic";

async function guestsToRemind(owner: string): Promise<RemindGuest[] | null> {
  if (!canStore()) return null;
  try {
    const [guests, rsvps] = await Promise.all([listGuests(owner), listRsvps(owner)]);
    const answer = new Map(rsvps.map((r) => [r.guest_id, r.attending]));
    return guests.map((g) => ({
      id: g.id,
      label: guestLabel({ prefix: g.prefix, name: g.name }),
      call: g.prefix || g.name,
      coming: answer.get(g.id) ?? null,
      token: signGuest({ ...g, template: g.template || undefined, lang: isLang(g.lang) ? g.lang : undefined }, owner),
    }));
  } catch {
    return null;
  }
}

export default async function Page() {
  const { owner } = await requireAdmin();
  const [lang, invite, guests] = await Promise.all([adminLang(), getInvite(owner), guestsToRemind(owner)]);
  return (
    <DayAdmin
      lang={lang}
      plan={invite.day}
      path={invitePath(owner)}
      guests={guests}
      window={checkinWindow(invite.event.start)}
      store={hasBlob() ? "blob" : canSave() ? "local" : "none"}
    />
  );
}
