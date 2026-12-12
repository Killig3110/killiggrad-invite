/* Languages for everything people see on the site. Vietnamese is the default; English is the alternative.
   The language is chosen by, in order: ?lang= in the URL > the "lang" cookie (set by the language switch)
   > the language stored in the guest's link > Vietnamese.
   Shared strings live here; each template keeps its own strings in templates/<id>/text.ts. */
export type Lang = "vi" | "en";

export const LANGS: Lang[] = ["vi", "en"];
export const DEFAULT_LANG: Lang = "vi";
export const LANG_COOKIE = "lang";

export const isLang = (v: unknown): v is Lang => v === "vi" || v === "en";

export function pickLang(...candidates: unknown[]): Lang {
  for (const c of candidates) if (isLang(c)) return c;
  return DEFAULT_LANG;
}

/** BCP 47 locale for dates and numbers */
export const locale = (lang: Lang) => (lang === "en" ? "en-GB" : "vi-VN");

/** A pair of strings, one per language */
export type Text = Record<Lang, string>;
/** Pick the right language from an object shaped { vi: {...}, en: {...} } */
export const tr = <T>(dict: Record<Lang, T>, lang: Lang): T => dict[lang] ?? dict[DEFAULT_LANG];

export const common = {
  vi: {
    langName: "Tiếng Việt",
    switchTo: "English",
    switchShort: "EN",
    switchLabel: "Switch to English",
    changeTemplate: "Đổi mẫu",
    pickTemplate: "Chọn kiểu thiệp bạn thích",
    pickTemplateNote: "Thiệp vẫn ghi đúng tên bạn, chỉ đổi cách trình bày.",
    countdown: ["ngày", "giờ", "phút", "giây"],
    photoComing: "Ảnh sẽ cập nhật",
    calendar: {
      heading: "Thêm vào lịch của bạn",
      close: "Đóng",
      googleSub: "Điện thoại Android, máy tính",
      apple: "Lịch iPhone / iPad",
      appleSub: "Ứng dụng Lịch của Apple",
      other: "Outlook, lịch khác",
      otherSub: "Tải file .ics rồi mở bằng ứng dụng lịch",
      suggested: "Hợp với máy bạn",
      inApp: "Đang mở trong Zalo hay Messenger? Nếu bấm không thêm được, chọn nút ⋯ ở góc rồi “Mở bằng trình duyệt” (Safari, Chrome) và thử lại.",
      fileName: "le-tot-nghiep.ics",
      eventTitle: (title: string, name: string) => `${title} của ${name} 🎓`,
      reminder: (title: string) => `Ngày mai: ${title}`,
    },
    meta: {
      titleGuest: (guest: string, name: string) => `Thư mời ${guest} · Tốt nghiệp ${name} 🎓`,
      title: (name: string) => `Thư mời tốt nghiệp · ${name} 🎓`,
      descGuest: (guest: string, name: string, call: string) => `${guest} ơi, ${name} mời ${call} đến chung vui ngày tốt nghiệp. Mở thư nhé!`,
      desc: (name: string) => `${name} mời bạn đến chung vui ngày tốt nghiệp. Mở thư nhé!`,
    },
    og: {
      heading: "LỄ TỐT NGHIỆP",
      dear: "Thân gửi",
      line: (name: string, call: string, date: string) => `${name} mời ${call} đến chung vui · ${date}`,
    },
  },
  en: {
    langName: "English",
    switchTo: "Tiếng Việt",
    switchShort: "VI",
    switchLabel: "Chuyển sang tiếng Việt",
    changeTemplate: "Change style",
    pickTemplate: "Pick the card style you like",
    pickTemplateNote: "The card still has your name; only the look changes.",
    countdown: ["days", "hrs", "min", "sec"],
    photoComing: "Photo coming soon",
    calendar: {
      heading: "Add to your calendar",
      close: "Close",
      googleSub: "Android phones, computers",
      apple: "iPhone / iPad Calendar",
      appleSub: "Apple's Calendar app",
      other: "Outlook, other calendars",
      otherSub: "Download the .ics file and open it in your calendar app",
      suggested: "Best for your device",
      inApp: "Opened inside Zalo or Messenger? If adding doesn't work, tap the ⋯ button in the corner, choose “Open in browser” (Safari, Chrome) and try again.",
      fileName: "graduation.ics",
      eventTitle: (title: string, name: string) => `${name}'s ${title} 🎓`,
      reminder: (title: string) => `Tomorrow: ${title}`,
    },
    meta: {
      titleGuest: (guest: string, name: string) => `Invitation for ${guest} · ${name}'s graduation 🎓`,
      title: (name: string) => `Graduation invitation · ${name} 🎓`,
      descGuest: (guest: string, name: string, _call: string) => `Hi ${guest}, ${name} would love you to celebrate their graduation. Open your invitation!`,
      desc: (name: string) => `${name} would love you to celebrate their graduation. Open your invitation!`,
    },
    og: {
      heading: "GRADUATION",
      dear: "Dear",
      line: (name: string, _call: string, date: string) => `${name} invites you to celebrate · ${date}`,
    },
  },
};
