/** Kinds of live update (see rt_notify in supabase/schema.sql):
    wish = guestbook changed, day = check-in photos or "I'm at" changed, guest = this guest's chat changed,
    admin = anything the owner's admin menu counts (RSVP, wishes, photos, chat) */
export type LiveKind = "wish" | "day" | "guest" | "admin";
export type LiveConfig = { url: string; key: string; topics: Partial<Record<LiveKind, string>> } | null;
