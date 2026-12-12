"use server";

/* What happened on the owner's invite since they last looked, for the badges in the admin menu and the
   browser notifications (AdminNav polls this every 30 seconds while the admin is open).
   since = when the owner last opened each page, kept on their browser (ISO times; missing = count nothing). */
import { requireAdmin } from "@/lib/auth";
import { guestLabel } from "@/lib/guest";
import { canStore, listAllChats, listCheckins, listGuests, listMessages, listRsvps } from "@/lib/store";

export type ActivityKind = "rsvp" | "book" | "checkins" | "chat";
export type ActivityItem = { kind: ActivityKind; who: string; text: string; at: string; yes?: boolean };
export type Activity = { counts: Record<ActivityKind, number>; latest: ActivityItem[] };

const after = (at: string, since?: string) => !!since && at > since;

export async function adminActivity(since: Partial<Record<"rsvp" | "book" | "checkins", string>>): Promise<Activity | null> {
  const { owner } = await requireAdmin();
  if (!canStore()) return null;
  try {
    const [guests, rsvps, book, checkins, chats] = await Promise.all([
      listGuests(owner),
      listRsvps(owner),
      listMessages(owner),
      listCheckins(owner),
      listAllChats(owner),
    ]);
    const name = new Map(guests.map((g) => [g.id, guestLabel({ prefix: g.prefix, name: g.name })]));
    const who = (id: string) => name.get(id) ?? "";
    const unread = chats.filter((c) => !c.from_owner && !c.seen);
    const newRsvps = rsvps.filter((r) => after(r.updated_at, since.rsvp));
    const newBook = book.filter((m) => after(m.created_at, since.book));
    const newCheckins = checkins.filter((c) => after(c.created_at, since.checkins));
    const latest: ActivityItem[] = [
      ...newRsvps.map((r) => ({ kind: "rsvp" as const, who: who(r.guest_id), text: "", at: r.updated_at, yes: r.attending })),
      ...newBook.map((m) => ({ kind: "book" as const, who: guestLabel({ prefix: m.prefix, name: m.name }), text: m.body, at: m.created_at })),
      ...newCheckins.map((c) => ({ kind: "checkins" as const, who: who(c.guest_id), text: c.caption, at: c.created_at })),
      ...unread.map((c) => ({ kind: "chat" as const, who: who(c.guest_id), text: c.body, at: c.created_at })),
    ]
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, 10);
    return { counts: { rsvp: newRsvps.length, book: newBook.length, checkins: newCheckins.length, chat: unread.length }, latest };
  } catch {
    return null;
  }
}
