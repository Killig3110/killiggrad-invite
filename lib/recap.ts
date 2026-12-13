/* After the ceremony: the recap page that replaces the invite (photos the owner uploads, guests' wishes, check-ins
   and RSVP numbers), part of the invite content (invite.recap). Safe on the client and the server.
   The photo files live in the PRIVATE "checkins" storage bucket under _recap/<owner>/ (lib/store.ts); only the path
   is kept here, and guests see them through app/api/recap/[id] with their signed link. */

import { templateOptions } from "./templates-meta";

export type RecapMode = "off" | "auto" | "on";

export type RecapPhoto = {
  /** Short random id, used in the photo's URL */
  id: string;
  /** File path inside the private bucket */
  path: string;
  caption: string;
  /** Kept but not shown to guests */
  hidden: boolean;
};

export type Recap = {
  /** off = never; auto = from the day after the ceremony, once at least one photo is up; on = now */
  mode: RecapMode;
  /** Thank-you note at the top. {guest} = how the guest is addressed */
  thanks: string;
  thanksEn: string;
  /** Show the names of guests who came (RSVP yes or a check-in) to other guests */
  showNames: boolean;
  /** Add guests' check-in photos from the shared photo wall (only those they chose to share and the owner approved) */
  wall: boolean;
  /** Look of the recap: a template id (each template has its own recap style), "" = the invite's template */
  style: string;
  /** Id of the cover photo; "" = the first one */
  cover: string;
  photos: RecapPhoto[];
};

export const MAX_RECAP_PHOTOS = 60;
export const MAX_RECAP_CAPTION = 80;
export const MAX_RECAP_BYTES = 4 * 1024 * 1024;
/** Folder inside the bucket. Guest ids never start with "_", so it can't clash with a guest's check-in folder. */
export const RECAP_DIR = "_recap";

export const defaultRecap = (): Recap => ({
  mode: "auto",
  thanks: "Cảm ơn {guest} đã đến chung vui trong ngày tốt nghiệp của tui. Đây là những khoảnh khắc của ngày hôm đó, cùng những lời chúc mọi người đã gửi.",
  thanksEn: "Thank you for celebrating my graduation day with me. Here are the moments from that day, and the wishes everyone sent.",
  showNames: false,
  wall: true,
  style: "",
  cover: "",
  photos: [],
});

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});
const text = (v: unknown, max: number, fallback = "") =>
  typeof v === "string"
    ? v
        .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
        .trim()
        .slice(0, max)
    : fallback;

export const isRecapId = (v: unknown): v is string => typeof v === "string" && /^[A-Za-z0-9]{6,16}$/.test(v);
/** A path this owner's upload could have made: _recap/<owner>/<name>.jpg|png|webp */
export const isRecapPath = (owner: string, v: unknown): v is string =>
  typeof v === "string" && v.startsWith(`${RECAP_DIR}/${owner}/`) && /^_recap\/[a-z0-9-]+\/[A-Za-z0-9-]{6,40}\.(jpg|png|webp)$/.test(v);

export function normalizeRecap(input: unknown, owner: string, d: Recap = defaultRecap()): Recap {
  if (input === undefined || input === null) return d;
  const r = obj(input);
  const seen = new Set<string>();
  const photos = (Array.isArray(r.photos) ? r.photos : [])
    .map(obj)
    .filter((p) => isRecapId(p.id) && isRecapPath(owner, p.path) && !seen.has(p.id as string) && seen.add(p.id as string))
    .slice(0, MAX_RECAP_PHOTOS)
    .map((p) => ({ id: p.id as string, path: p.path as string, caption: text(p.caption, MAX_RECAP_CAPTION), hidden: p.hidden === true }));
  const cover = isRecapId(r.cover) && photos.some((p) => p.id === r.cover) ? (r.cover as string) : "";
  return {
    mode: r.mode === "off" || r.mode === "on" || r.mode === "auto" ? r.mode : d.mode,
    thanks: text(r.thanks, 800, d.thanks),
    thanksEn: text(r.thanksEn, 800, d.thanksEn),
    showNames: typeof r.showNames === "boolean" ? r.showNames : d.showNames,
    wall: typeof r.wall === "boolean" ? r.wall : d.wall,
    style: typeof r.style === "string" && templateOptions.some((t) => t.id === r.style) ? r.style : "",
    cover,
    photos,
  };
}

const DAY = 24 * 60 * 60 * 1000;

/** When "auto" turns the recap on: midnight (Vietnam time) after the ceremony day */
export function recapFrom(eventStart: string) {
  const day = Date.parse(eventStart.slice(0, 10) + "T00:00:00+07:00");
  return Number.isNaN(day) ? null : day + DAY;
}

/** The recap style to use: the one picked, else the invite's template */
export const recapStyle = (recap: Recap, template: string) => recap.style || template;

/** Whether guests' links open the recap instead of the invite */
export function recapActive(recap: Recap, eventStart: string, now = Date.now()) {
  if (recap.mode === "on") return true;
  if (recap.mode === "off") return false;
  const from = recapFrom(eventStart);
  return from !== null && now >= from && recap.photos.some((p) => !p.hidden);
}

/** Photos guests see, cover first */
export function shownPhotos(recap: Recap) {
  const list = recap.photos.filter((p) => !p.hidden);
  const i = list.findIndex((p) => p.id === recap.cover);
  return i > 0 ? [list[i], ...list.slice(0, i), ...list.slice(i + 1)] : list;
}
