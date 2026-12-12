/* Prepares display data (on the server) shared by every template, in the language being shown.
   A new template only needs to accept InviteView and handle its own layout and fixed strings (templates/<id>/text.ts). */
import { capitalize, initials, type Invite } from "./invite";
import { guestCall, guestLabel, guestNameEn, type Guest } from "./guest";
import { calendarEvent, googleCalendarUrl, icsPath } from "./calendar";
import { locale, type Lang } from "./i18n";

const TZ = "Asia/Ho_Chi_Minh";

export type InviteView = {
  lang: Lang;
  guest: {
    label: string; // "Anh Tuấn" (first letter capitalised) or "Bạn"; English: "Tuấn" or "Friend"
    raw: string; // "anh Tuấn" exactly as entered, suits handwriting; English: "Tuấn" or "friend"
    call: string; // "anh" / "Tuấn" / "bạn": used mid-sentence; English: "Tuấn" or "you"
    personal: boolean; // whether the link has a guest name
    number: string; // ticket number derived from the name, e.g. "024" (same in both languages)
  };
  graduate: Invite["graduate"];
  initials: string;
  date: {
    iso: string;
    weekday: string; // "Thứ Bảy" / "Saturday"
    day: string; // "16"
    month: string; // "01"
    monthName: string; // "tháng 1" / "January"
    year: string; // "2027"
    short: string; // "16/01/2027"
    stamp: string; // "'27 01 16" (film camera date stamp)
    time: string; // "08:30"
    daypart: string; // "sáng" / "trưa" / "chiều" / "tối"; English: "morning" / "noon" / "afternoon" / "evening"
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

/** English text if the admin filled it in, otherwise the Vietnamese text */
const pick = (lang: Lang, vi: string, en: string | undefined) => (lang === "en" && en?.trim() ? en : vi);

/** The invite with every admin-editable text in the given language (Vietnamese fallback) */
export function localizeInvite(invite: Invite, lang: Lang): Invite {
  if (lang === "vi") return invite;
  const en = invite.en;
  return {
    ...invite,
    graduate: { ...invite.graduate, degree: pick(lang, invite.graduate.degree, en.degree), school: pick(lang, invite.graduate.school, en.school) },
    event: {
      ...invite.event,
      title: pick(lang, invite.event.title, en.title),
      city: pick(lang, invite.event.city, en.city),
      venue: pick(lang, invite.event.venue, en.venue),
      address: pick(lang, invite.event.address, en.address),
    },
    message: pick(lang, invite.message, en.message),
    letter: pick(lang, invite.letter, en.letter),
    contactLabel: pick(lang, invite.contactLabel, en.contactLabel),
    shareTemplate: pick(lang, invite.shareTemplate, en.shareTemplate),
    photos: {
      ...invite.photos,
      gallery: invite.photos.gallery.map((p) => ({ ...p, caption: pick(lang, p.caption, p.captionEn) })),
    },
  };
}

/** owner = whose invite (lib/owner.ts); only changes the calendar file's address */
export function buildView(guest: Guest | null, source: Invite, lang: Lang = "vi", owner = "main"): InviteView {
  const invite = localizeInvite(source, lang);
  const { graduate: g, event: e } = invite;
  const start = new Date(e.start);
  const end = new Date(start.getTime() + e.durationMinutes * 60000);
  const part = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleString(locale(lang), { timeZone: TZ, ...o });
  const hm = (d: Date) => part(d, { hour: "2-digit", minute: "2-digit", hour12: false });
  const day = part(start, { day: "2-digit" });
  const month = part(start, { month: "2-digit" });
  const year = part(start, { year: "numeric" });
  const cal = calendarEvent(invite, lang);
  const viLabel = guestLabel(guest);
  const enName = guestNameEn(guest);
  const label = lang === "en" ? enName : viLabel;
  const fallback = lang === "en" ? "friend" : invite.fallbackGuest;
  const call = lang === "en" ? enName || "you" : guestCall(guest, invite.fallbackGuest);
  const h = (start.getUTCHours() + 7) % 24; // Vietnam time (UTC+7)
  const dayparts = lang === "en" ? ["morning", "noon", "afternoon", "evening"] : ["sáng", "trưa", "chiều", "tối"];

  return {
    lang,
    guest: {
      label: capitalize(label || fallback),
      raw: label || fallback,
      call,
      personal: !!viLabel,
      number: ticketNumber(viLabel || "khach"),
    },
    graduate: g,
    initials: initials(g.name),
    date: {
      iso: e.start,
      weekday: capitalize(part(start, { weekday: "long" })),
      day,
      month,
      monthName: part(start, { month: "long" }),
      year,
      short: `${day}/${month}/${year}`,
      stamp: `'${year.slice(2)} ${month} ${day}`,
      time: hm(start),
      daypart: dayparts[h < 11 ? 0 : h < 13 ? 1 : h < 18 ? 2 : 3],
      endTime: hm(end),
    },
    event: e,
    message: invite.message.replaceAll("{guest}", call),
    letter: invite.letter.replaceAll("{guest}", call),
    photos: invite.photos,
    links: {
      calendar: googleCalendarUrl(cal),
      ics: icsPath(cal, lang, owner),
      map: e.mapUrl || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(`${source.event.venue}, ${source.event.address}`),
      contact: invite.contactUrl,
      contactLabel: invite.contactLabel,
    },
  };
}
