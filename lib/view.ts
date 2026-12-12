/* Prepares display data (on the server) shared by every template.
   A new template only needs to accept InviteView and handle its own layout. */
import { capitalize, initials, type Invite } from "./invite";
import { guestCall, guestLabel, type Guest } from "./guest";
import { calendarEvent, googleCalendarUrl, icsPath } from "./calendar";

const TZ = "Asia/Ho_Chi_Minh";

export type InviteView = {
  guest: {
    label: string; // "Anh Tuấn" (first letter capitalised) or "Bạn"
    raw: string; // "anh Tuấn" exactly as entered, suits handwriting
    call: string; // "anh" / "Tuấn" / "bạn": used mid-sentence
    personal: boolean; // whether the link has a guest name
    number: string; // ticket number derived from the name, e.g. "024"
  };
  graduate: Invite["graduate"];
  initials: string;
  date: {
    iso: string;
    weekday: string; // "Thứ Bảy" (Saturday)
    day: string; // "16"
    month: string; // "01"
    year: string; // "2027"
    short: string; // "16/01/2027"
    stamp: string; // "'27 01 16" (film camera date stamp)
    time: string; // "08:30"
    daypart: string; // "sáng" / "trưa" / "chiều" / "tối" (morning / noon / afternoon / evening)
    endTime: string; // "11:30"
  };
  event: Invite["event"];
  message: string;
  letter: string;
  photos: Invite["photos"];
  links: {
    calendar: string; // Google Calendar (Android, desktop)
    ics: string; // .ics file (iPhone Calendar, Outlook, others). Used via templates/shared/AddToCalendar
    map: string;
    contact: string;
    contactLabel: string;
  };
};

function ticketNumber(s: string) {
  let h = 7;
  for (const ch of s) h = (h * 31 + ch.codePointAt(0)!) % 997;
  return String(h + 1).padStart(3, "0");
}

export function buildView(guest: Guest | null, invite: Invite): InviteView {
  const { graduate: g, event: e } = invite;
  const start = new Date(e.start);
  const end = new Date(start.getTime() + e.durationMinutes * 60000);
  const part = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleString("vi-VN", { timeZone: TZ, ...o });
  const hm = (d: Date) => part(d, { hour: "2-digit", minute: "2-digit", hour12: false });
  const day = part(start, { day: "2-digit" });
  const month = part(start, { month: "2-digit" });
  const year = part(start, { year: "numeric" });
  const cal = calendarEvent(invite);
  const label = guestLabel(guest);
  const call = guestCall(guest, invite.fallbackGuest);

  return {
    guest: {
      label: capitalize(label || invite.fallbackGuest),
      raw: label || invite.fallbackGuest,
      call,
      personal: !!label,
      number: ticketNumber(label || "khach"),
    },
    graduate: g,
    initials: initials(g.name),
    date: {
      iso: e.start,
      weekday: capitalize(part(start, { weekday: "long" })),
      day,
      month,
      year,
      short: `${day}/${month}/${year}`,
      stamp: `'${year.slice(2)} ${month} ${day}`,
      time: hm(start),
      daypart: (() => {
        const h = (start.getUTCHours() + 7) % 24; // Vietnam time (UTC+7)
        return h < 11 ? "sáng" : h < 13 ? "trưa" : h < 18 ? "chiều" : "tối";
      })(),
      endTime: hm(end),
    },
    event: e,
    message: invite.message.replaceAll("{guest}", call),
    letter: invite.letter.replaceAll("{guest}", call),
    photos: invite.photos,
    links: {
      calendar: googleCalendarUrl(cal),
      ics: icsPath(cal),
      map: e.mapUrl || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(`${e.venue}, ${e.address}`),
      contact: invite.contactUrl,
      contactLabel: invite.contactLabel,
    },
  };
}
