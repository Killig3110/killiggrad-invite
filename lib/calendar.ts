/* Event details for guests to "Add to calendar": a Google Calendar link and an .ics file
   (iPhone/iPad Calendar, Outlook, Samsung Calendar...). Both are built from the same content the admin saved,
   so changing the date at /admin/content also changes the calendar entry for guests who add it afterwards. */
import type { Invite } from "./invite";
import { common, type Lang } from "./i18n";

export type CalendarEvent = {
  title: string;
  start: Date;
  end: Date;
  location: string;
  details: string;
};

/** invite should already be in the target language (see localizeInvite in lib/view.ts) */
export function calendarEvent(invite: Invite, lang: Lang = "vi"): CalendarEvent {
  const { graduate: g, event: e } = invite;
  const start = new Date(e.start);
  const end = new Date(start.getTime() + e.durationMinutes * 60000);
  return {
    title: common[lang].calendar.eventTitle(e.title, g.shortName),
    start,
    end,
    location: [e.venue, e.address].filter(Boolean).join(", "),
    details: [g.degree, g.school].filter(Boolean).join(" · "),
  };
}

/** 2027-01-08T01:00:00.000Z -> 20270108T010000Z (UTC; every calendar converts to local time) */
const utc = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export function googleCalendarUrl(ev: CalendarEvent) {
  return (
    "https://calendar.google.com/calendar/render?" +
    new URLSearchParams({
      action: "TEMPLATE",
      text: ev.title,
      dates: `${utc(ev.start)}/${utc(ev.end)}`,
      location: ev.location,
      details: ev.details,
    })
  );
}

/** Path of the .ics file. Includes the start time so browsers don't reuse an old file after the date changes in admin. */
/** Address of the .ics file; owner = whose invite (lib/owner.ts), left out for the main admin's */
export function icsPath(ev: CalendarEvent, lang: Lang = "vi", owner = "main") {
  return `/calendar.ics?v=${Math.floor(ev.start.getTime() / 1000).toString(36)}${lang === "vi" ? "" : `&lang=${lang}`}${owner === "main" ? "" : `&u=${encodeURIComponent(owner)}`}`;
}

/** Escape characters per RFC 5545: \ ; , and newlines */
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Fold lines longer than 75 bytes (UTF-8) without splitting a multi-byte character */
function fold(line: string) {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = "";
  let bytes = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    const limit = out.length ? 74 : 75; // continuation lines start with a space
    if (bytes + n > limit) {
      out.push(cur);
      cur = "";
      bytes = 0;
    }
    cur += ch;
    bytes += n;
  }
  out.push(cur);
  return out.join("\r\n ");
}

export function buildIcs(ev: CalendarEvent, opts: { url?: string; now?: Date; lang?: Lang } = {}) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//KilligGrad//Thiep tot nghiep//VI",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    // Stable UID: adding it again updates the existing event instead of creating a duplicate
    "UID:le-tot-nghiep@killiggrad-invite",
    `DTSTAMP:${utc(opts.now ?? new Date())}`,
    `DTSTART:${utc(ev.start)}`,
    `DTEND:${utc(ev.end)}`,
    `SUMMARY:${esc(ev.title)}`,
    `LOCATION:${esc(ev.location)}`,
    `DESCRIPTION:${esc(ev.details)}`,
    ...(opts.url ? [`URL:${opts.url}`] : []),
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${esc(common[opts.lang ?? "vi"].calendar.reminder(ev.title))}`,
    "TRIGGER:-P1D",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}
