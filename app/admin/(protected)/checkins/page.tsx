import { adminLang } from "@/lib/admin-lang";
import { requireAdmin } from "@/lib/auth";
import { checkinWindow } from "@/lib/checkin";
import { getInvite } from "@/lib/content";
import { guestLabel } from "@/lib/guest";
import { canStore, listCheckins, listGuests } from "@/lib/store";
import Photos, { type Photo } from "./Photos";

export default async function Page() {
  const { owner } = await requireAdmin();
  const [lang, invite] = await Promise.all([adminLang(), getInvite(owner)]);
  let photos: Photo[] | null = null;
  if (canStore()) {
    try {
      const [rows, guests] = await Promise.all([listCheckins(owner), listGuests(owner)]);
      const names = new Map(guests.map((g) => [g.id, guestLabel({ prefix: g.prefix, name: g.name })]));
      photos = rows.map((c) => ({ id: c.id, who: names.get(c.guest_id) ?? "", at: c.created_at, caption: c.caption, shared: c.shared, approved: c.approved }));
    } catch {
      photos = null;
    }
  }
  return <Photos lang={lang} initial={photos} window={checkinWindow(invite.event.start)} />;
}
