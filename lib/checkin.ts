/* When guests can send check-in photos: from midnight (Vietnam time) on the day of the ceremony until the end of the
   next day. The admin can always try it, to test before the day. */
const DAY = 24 * 60 * 60 * 1000;

export function checkinWindow(eventStart: string) {
  const from = Date.parse(eventStart.slice(0, 10) + "T00:00:00+07:00");
  return Number.isNaN(from) ? null : { from, to: from + 2 * DAY };
}

export function checkinOpen(eventStart: string, now = Date.now()) {
  const w = checkinWindow(eventStart);
  return !!w && now >= w.from && now < w.to;
}

/** Error codes the upload route returns; the invite shows them in the guest's language */
export type CheckinError = "badLink" | "noStore" | "closed" | "badPhoto" | "tooBig" | "tooMany" | "slow" | "failed";
