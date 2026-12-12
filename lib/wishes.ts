/* Guestbook wishes as shown on the invite: the guest's name in the page's language, the text, the time. */
import { guestLabel, guestNameEn } from "./guest";
import type { Lang } from "./i18n";
import type { Message } from "./store";

export type ShownMessage = { id: number; who: string; body: string; at: string };

export const MAX_SHOWN_WISHES = 100;

export function toShown(rows: Message[], lang: Lang): ShownMessage[] {
  return rows.slice(0, MAX_SHOWN_WISHES).map((m) => ({
    id: m.id,
    who: lang === "en" ? guestNameEn({ prefix: m.prefix, name: m.name }) : guestLabel({ prefix: m.prefix, name: m.name }),
    body: m.body,
    at: m.created_at,
  }));
}
