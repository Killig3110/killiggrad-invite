/* Ceremony day plan, part of the invite content (invite.day): meeting spots and an optional map picture of the venue
   (e.g. a campus map) with a pin per spot. Also the day "status" a guest or the owner can pick ("I'm at ...").
   Safe on the client and the server. */

export type Spot = {
  /** Short stable id (letters, digits, "-"), used by "I'm at" */
  id: string;
  name: string;
  note: string;
  /** Optional Google Maps (or any http) link for directions */
  mapUrl: string;
  /** Pin on the map picture, in % of its width and height; null = not placed */
  x: number | null;
  y: number | null;
};

export type DayPlan = {
  /** Map picture of the venue: a file in public/ or an uploaded Blob image; "" = none */
  mapImage: string;
  /** Short note shown on the day, e.g. "Mình ở sảnh A từ 7h30, gặp nhau chụp ảnh nha!" */
  welcome: string;
  spots: Spot[];
};

export const MAX_SPOTS = 12;
/** Statuses that aren't a spot */
export const WAY = "way";
export const LEFT = "left";

export const emptyDay = (): DayPlan => ({ mapImage: "", welcome: "", spots: [] });

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});
const text = (v: unknown, max: number) =>
  typeof v === "string"
    ? v
        .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
        .trim()
        .slice(0, max)
    : "";
const pct = (v: unknown) => {
  const n = Number(v);
  return v === null || v === undefined || v === "" || !Number.isFinite(n) ? null : Math.round(Math.min(100, Math.max(0, n)) * 10) / 10;
};
const link = (v: unknown) => {
  const s = text(v, 500);
  if (!s) return "";
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : "";
  } catch {
    return "";
  }
};
export const spotId = (v: unknown) =>
  String(v ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "")
    .slice(0, 24);

/** Clean a day plan; isPhoto decides which map pictures are allowed (same rule as the other photos) */
export function normalizeDay(input: unknown, isPhoto: (s: string) => boolean): DayPlan {
  const d = obj(input);
  const seen = new Set<string>([WAY, LEFT]);
  const spots: Spot[] = [];
  for (const raw of Array.isArray(d.spots) ? d.spots : []) {
    const s = obj(raw);
    const name = text(s.name, 60);
    if (!name) continue;
    let id = spotId(s.id) || "s" + (spots.length + 1);
    while (seen.has(id)) id = id.slice(0, 20) + "-" + Math.floor(Math.random() * 1000);
    seen.add(id);
    const x = pct(s.x);
    const y = pct(s.y);
    spots.push({ id, name, note: text(s.note, 200), mapUrl: link(s.mapUrl), x: x !== null && y !== null ? x : null, y: x !== null && y !== null ? y : null });
    if (spots.length >= MAX_SPOTS) break;
  }
  const img = text(d.mapImage, 500);
  return { mapImage: img && isPhoto(img) ? img : "", welcome: text(d.welcome, 300), spots };
}

/** A new spot id that isn't used yet */
export function newSpotId(spots: Spot[]) {
  let i = spots.length + 1;
  while (spots.some((s) => s.id === "s" + i)) i++;
  return "s" + i;
}
