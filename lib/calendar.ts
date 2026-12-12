/* Thông tin sự kiện để khách "Thêm vào lịch": link Google Calendar và file .ics
   (Lịch iPhone/iPad, Outlook, lịch Samsung...). Cả hai dựng từ cùng nội dung admin đã lưu,
   nên đổi ngày giờ ở /admin/thong-tin là lịch của khách mới thêm cũng đổi theo. */
import type { Invite } from "./invite";

export type CalendarEvent = {
  title: string;
  start: Date;
  end: Date;
  location: string;
  details: string;
};

export function calendarEvent(invite: Invite): CalendarEvent {
  const { graduate: g, event: e } = invite;
  const start = new Date(e.start);
  const end = new Date(start.getTime() + e.durationMinutes * 60000);
  return {
    title: `${e.title} của ${g.shortName} 🎓`,
    start,
    end,
    location: [e.venue, e.address].filter(Boolean).join(", "),
    details: [g.degree, g.school].filter(Boolean).join(" · "),
  };
}

/** 2027-01-08T01:00:00.000Z -> 20270108T010000Z (giờ UTC, lịch nào cũng tự đổi sang giờ máy) */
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

/** Đường dẫn file .ics. Gắn mốc giờ bắt đầu để đổi ngày ở admin thì trình duyệt không dùng file cũ. */
export function icsPath(ev: CalendarEvent) {
  return `/lich.ics?v=${Math.floor(ev.start.getTime() / 1000).toString(36)}`;
}

/** Thoát ký tự theo RFC 5545: \ ; , và xuống dòng */
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Gấp dòng dài hơn 75 byte (UTF-8), không cắt giữa một ký tự có dấu */
function fold(line: string) {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = "";
  let bytes = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    const limit = out.length ? 74 : 75; // dòng tiếp theo bắt đầu bằng một dấu cách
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

export function buildIcs(ev: CalendarEvent, opts: { url?: string; now?: Date } = {}) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//KilligGrad//Thiep tot nghiep//VI",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    // UID cố định: thêm lại lần nữa thì lịch cập nhật sự kiện cũ thay vì tạo bản trùng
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
    `DESCRIPTION:${esc(`Ngày mai: ${ev.title}`)}`,
    "TRIGGER:-P1D",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}
