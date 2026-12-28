/* What an invite must have before it can be saved, and before a template can be used for a guest.
   Each template shows a fixed set of things (main photo, stamp, a number of album photos...). An invite is
   "ready" for a template when nothing that template shows would appear empty ("Photo coming soon"). */
import { blankInvite, type Invite } from "./invite";
import { templateOptions } from "./templates-meta";

/** Fields the editor knows; also the keys the "edit on the card" preview tags elements with */
export type NeedKey =
  | "graduate.name"
  | "graduate.shortName"
  | "graduate.selfPronoun"
  | "graduate.degree"
  | "graduate.school"
  | "graduate.classOf"
  | "event.venue"
  | "event.address"
  | "event.city"
  | "message"
  | "letter"
  | "photo:portrait"
  | "photo:stamp"
  | "photos";

type Needs = { portrait: boolean; stamp: boolean; photos: number; city: boolean };

/** Album photos each template shows (counted in the template code: gallery.slice(0, n)) */
export const TEMPLATE_NEEDS: Record<string, Needs> = {
  film: { portrait: true, stamp: true, photos: 5, city: true },
  diary: { portrait: true, stamp: false, photos: 6, city: false },
  mixtape: { portrait: false, stamp: false, photos: 5, city: false },
  terminal: { portrait: true, stamp: false, photos: 6, city: false },
  boarding: { portrait: true, stamp: false, photos: 6, city: false },
  schoolyard: { portrait: true, stamp: false, photos: 6, city: false },
  timetable: { portrait: true, stamp: false, photos: 4, city: false },
  cute: { portrait: true, stamp: false, photos: 6, city: false },
  trailer: { portrait: true, stamp: false, photos: 5, city: false },
  viewfinder: { portrait: true, stamp: false, photos: 6, city: false },
  neon: { portrait: true, stamp: false, photos: 6, city: false },
  telegram: { portrait: true, stamp: false, photos: 4, city: false },
  album: { portrait: true, stamp: false, photos: 4, city: false },
  vinyl: { portrait: true, stamp: false, photos: 4, city: false },
  typewriter: { portrait: true, stamp: false, photos: 4, city: false },
  library: { portrait: true, stamp: false, photos: 4, city: false },
  ticket: { portrait: true, stamp: false, photos: 4, city: false },
  clapper: { portrait: true, stamp: false, photos: 4, city: false },
  silent: { portrait: true, stamp: false, photos: 4, city: false },
  drivein: { portrait: true, stamp: false, photos: 4, city: false },
  storyboard: { portrait: true, stamp: false, photos: 4, city: false },
  ide: { portrait: true, stamp: false, photos: 4, city: false },
  pixel: { portrait: true, stamp: false, photos: 4, city: false },
  blueprint: { portrait: true, stamp: false, photos: 4, city: false },
  retroos: { portrait: true, stamp: false, photos: 4, city: false },
  circuit: { portrait: true, stamp: false, photos: 4, city: false },
  waxseal: { portrait: true, stamp: false, photos: 4, city: false },
  stamps: { portrait: true, stamp: false, photos: 4, city: false },
  darkroom: { portrait: true, stamp: false, photos: 4, city: false },
  award: { portrait: true, stamp: false, photos: 4, city: false },
  chat: { portrait: true, stamp: false, photos: 4, city: false },
};
const DEFAULT_NEEDS: Needs = { portrait: true, stamp: false, photos: 6, city: false };
export const needsOf = (template: string): Needs => TEMPLATE_NEEDS[template] ?? DEFAULT_NEEDS;

/** Texts every template shows */
const TEXTS: NeedKey[] = [
  "graduate.name",
  "graduate.shortName",
  "graduate.selfPronoun",
  "graduate.degree",
  "graduate.school",
  "graduate.classOf",
  "event.venue",
  "event.address",
  "message",
  "letter",
];

export function textOf(inv: Invite, key: NeedKey): string {
  switch (key) {
    case "message":
    case "letter":
      return inv[key];
    case "photo:portrait":
      return inv.photos.portrait.src;
    case "photo:stamp":
      return inv.photos.stamp;
    case "photos":
      return "";
  }
  const [a, b] = key.split(".") as ["graduate" | "event", string];
  return String((inv[a] as Record<string, unknown>)[b] ?? "");
}

/** The starting texts of a new friend account ("Tên của bạn", "Nơi tổ chức"...) still count as empty */
export function isEmpty(inv: Invite, key: NeedKey): boolean {
  const v = textOf(inv, key).trim();
  if (!v) return true;
  if (key.startsWith("photo") || key === "message" || key === "letter") return false;
  return v === textOf(blankInvite, key).trim() && key !== "graduate.selfPronoun" && key !== "graduate.classOf" && key !== "event.city";
}

export type Gap = { key: NeedKey; have?: number; need?: number };

/** What is still missing for this invite to show fully in the given template */
export function gapsFor(inv: Invite, template: string): Gap[] {
  const n = needsOf(template);
  const gaps: Gap[] = TEXTS.filter((k) => isEmpty(inv, k)).map((key) => ({ key }));
  if (n.city && isEmpty(inv, "event.city")) gaps.push({ key: "event.city" });
  if (n.portrait && !inv.photos.portrait.src) gaps.push({ key: "photo:portrait" });
  if (n.stamp && !inv.photos.stamp) gaps.push({ key: "photo:stamp" });
  const have = inv.photos.gallery.filter((p) => p.src).length;
  if (have < n.photos) gaps.push({ key: "photos", have, need: n.photos });
  return gaps;
}

/** Templates this invite can be shown in without empty spots, in rotation order */
export const readyTemplates = (inv: Invite) => templateOptions.map((o) => o.id).filter((id) => !gapsFor(inv, id).length);
