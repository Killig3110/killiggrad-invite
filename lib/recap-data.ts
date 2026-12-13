/* Everything the recap page shows (app/Recap.tsx), gathered on the server: numbers, photos, wishes, who came, and
   the guest's own part. Only built for a signed guest link or the owner. Server only. */
import "server-only";
import type { Invite } from "./invite";
import type { Lang } from "./i18n";
import { guestLabel, guestNameEn } from "./guest";
import { MAIN_OWNER } from "./owner";
import { shownPhotos } from "./recap";
import { toShown, type ShownMessage } from "./wishes";
import { canStore, listCheckins, listGuests, listMessages, listOpens, listRsvps } from "./store";

export type RecapPic = {
  /** For an <img> (may redirect to a short-lived link) */
  src: string;
  /** Same photo as bytes from this site, for the video's canvas */
  raw: string;
  caption: string;
  /** Guest who took it (check-in photos); "" for the owner's photos */
  who: string;
};

export type RecapStats = { invited: number; opened: number; coming: number; people: number; checkedIn: number; wishes: number; photos: number };

export type RecapData = {
  stats: RecapStats | null;
  photos: RecapPic[];
  wishes: ShownMessage[];
  /** Names of guests who came or said they would; [] when the owner hides them */
  came: string[];
  /** The guest's own photos and wishes; null for the owner's preview */
  mine: { photos: RecapPic[]; wishes: string[]; came: boolean } | null;
};

export async function loadRecap(owner: string, invite: Invite, lang: Lang, guestId: string | undefined, token: string): Promise<RecapData> {
  const q = new URLSearchParams();
  if (owner !== MAIN_OWNER) q.set("u", owner);
  if (guestId && token) q.set("to", token);
  const qs = q.size ? `?${q}` : "";
  const raw = (src: string) => `${src}${src.includes("?") ? "&" : "?"}raw=1`;
  const own: RecapPic[] = shownPhotos(invite.recap).map((p) => {
    const src = `/api/recap/${p.id}${qs}`;
    return { src, raw: raw(src), caption: p.caption, who: "" };
  });
  const empty: RecapData = { stats: null, photos: own, wishes: [], came: [], mine: null };
  if (!canStore()) return empty;
  try {
    const [guests, opens, rsvps, checkins, messages] = await Promise.all([
      listGuests(owner),
      listOpens(owner),
      listRsvps(owner),
      listCheckins(owner),
      listMessages(owner, { approvedOnly: true }),
    ]);
    const nameOf = new Map(guests.map((g) => [g.id, lang === "en" ? guestNameEn({ prefix: g.prefix, name: g.name }) : guestLabel({ prefix: g.prefix, name: g.name })]));
    const yes = rsvps.filter((r) => r.attending && nameOf.has(r.guest_id));
    const checkedIn = new Set(checkins.map((c) => c.guest_id).filter((id) => nameOf.has(id)));
    const cameIds = new Set([...yes.map((r) => r.guest_id), ...checkedIn]);
    const checkinPic = (c: (typeof checkins)[number]): RecapPic => {
      const src = guestId && token ? `/api/photo/${c.id}${qs}` : `/admin/api/checkin/${c.id}`;
      return { src, raw: raw(src), caption: c.caption, who: nameOf.get(c.guest_id) ?? "" };
    };
    // Guests' photos only when they chose to share them and the owner approved them for the wall
    const wall = invite.recap.wall ? checkins.filter((c) => c.shared && c.approved).map(checkinPic) : [];
    const photos = [...own, ...wall];
    const wishes = toShown(messages, lang);
    return {
      stats: {
        invited: guests.length,
        opened: opens.filter((o) => nameOf.has(o.guest_id)).length,
        coming: yes.length,
        people: yes.reduce((n, r) => n + 1 + (r.companions || 0), 0),
        checkedIn: checkedIn.size,
        wishes: wishes.length,
        photos: photos.length,
      },
      photos,
      wishes,
      came: invite.recap.showNames ? [...cameIds].map((id) => nameOf.get(id)!).filter(Boolean) : [],
      mine: guestId
        ? {
            photos: checkins.filter((c) => c.guest_id === guestId).map(checkinPic),
            wishes: messages.filter((m) => m.guest_id === guestId).map((m) => m.body),
            came: cameIds.has(guestId),
          }
        : null,
    };
  } catch {
    return empty; // storage down: the photos still show
  }
}
