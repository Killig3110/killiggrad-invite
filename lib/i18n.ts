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
    reply: {
      open: "Phản hồi",
      heading: "Phản hồi lời mời",
      close: "Đóng",
      rsvpQ: "Bạn có đến được không?",
      yes: "Mình sẽ đến",
      no: "Tiếc quá, không đến được",
      companions: "Số người đi cùng bạn",
      less: "Bớt một người",
      more: "Thêm một người",
      save: "Gửi xác nhận",
      saving: "Đang gửi…",
      savedYes: (n: number) => (n ? `Bạn đã báo sẽ đến, đi cùng ${n} người.` : "Bạn đã báo sẽ đến."),
      savedNo: "Bạn đã báo không đến được.",
      changeHint: "Đổi ý thì chọn lại rồi gửi nhé.",
      thanks: "Đã lưu, cảm ơn bạn!",
      book: "Lưu bút",
      placeholder: (owner: string) => `Viết vài dòng cho ${owner}…`,
      send: "Gửi lời nhắn",
      sending: "Đang gửi…",
      sent: (owner: string) => `Đã gửi! Lời nhắn sẽ hiện ở đây sau khi ${owner} duyệt.`,
      pending: (n: number) => `Bạn có ${n} lời nhắn đang chờ duyệt.`,
      noMessages: "Chưa có lời nhắn nào. Bạn viết đầu tiên nhé!",
      openNote: (owner: string) => `Thiệp có ghi lại lúc bạn mở link để ${owner} biết bạn đã xem.`,
      contact: (owner: string) => `Liên hệ ${owner}`,
      zalo: "Zalo",
      messenger: "Messenger",
      phone: "Gọi điện",
      checkin: "Check-in hôm nay",
      checkinIntro: (owner: string) => `Chụp một tấm ở buổi lễ gửi ${owner} nhé. Ảnh chỉ ${owner} xem được.`,
      takePhoto: "Chụp hoặc chọn ảnh",
      uploading: "Đang gửi ảnh…",
      uploaded: "Đã gửi ảnh, cảm ơn bạn!",
      photoCount: (n: number) => `Bạn đã gửi ${n} ảnh.`,
      checkinErrors: {
        badLink: "Link này không gửi ảnh được.",
        noStore: "Phần check-in chưa bật.",
        closed: "Check-in chỉ mở vào ngày diễn ra buổi lễ.",
        badPhoto: "Không đọc được ảnh này, bạn thử ảnh khác nhé.",
        tooBig: "Ảnh lớn quá, bạn thử ảnh khác nhé.",
        tooMany: "Bạn đã gửi đủ 10 ảnh rồi.",
        failed: "Chưa gửi được, bạn thử lại sau nhé.",
      },
      errors: {
        badLink: "Link này không gửi phản hồi được. Bạn nhắn trực tiếp giúp mình nhé.",
        noStore: "Phần phản hồi chưa bật. Bạn nhắn trực tiếp giúp mình nhé.",
        empty: "Bạn chưa viết gì.",
        tooMany: "Bạn đã gửi đủ 5 lời nhắn rồi.",
        failed: "Chưa gửi được, bạn thử lại sau nhé.",
      },
    },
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
    reply: {
      open: "Reply",
      heading: "Reply to the invitation",
      close: "Close",
      rsvpQ: "Can you come?",
      yes: "I'll be there",
      no: "Sorry, I can't make it",
      companions: "People coming with you",
      less: "One person fewer",
      more: "One more person",
      save: "Send reply",
      saving: "Sending…",
      savedYes: (n: number) => (n ? `You said you're coming, with ${n} more.` : "You said you're coming."),
      savedNo: "You said you can't make it.",
      changeHint: "Changed your mind? Pick again and send.",
      thanks: "Saved, thank you!",
      book: "Guestbook",
      placeholder: (owner: string) => `Write a few words to ${owner}…`,
      send: "Send message",
      sending: "Sending…",
      sent: (owner: string) => `Sent! Your message will show here once ${owner} approves it.`,
      pending: (n: number) => `You have ${n} message${n === 1 ? "" : "s"} waiting for approval.`,
      noMessages: "No messages yet. Be the first!",
      openNote: (owner: string) => `This card notes when you open your link, so ${owner} knows you've seen it.`,
      contact: (owner: string) => `Contact ${owner}`,
      zalo: "Zalo",
      messenger: "Messenger",
      phone: "Call",
      checkin: "Check in today",
      checkinIntro: (owner: string) => `Take a photo at the ceremony and send it to ${owner}. Only ${owner} can see it.`,
      takePhoto: "Take or choose a photo",
      uploading: "Sending photo…",
      uploaded: "Photo sent, thank you!",
      photoCount: (n: number) => `You've sent ${n} photo${n === 1 ? "" : "s"}.`,
      checkinErrors: {
        badLink: "Photos can't be sent with this link.",
        noStore: "Check-in isn't switched on yet.",
        closed: "Check-in only opens on the day of the ceremony.",
        badPhoto: "Couldn't read this photo. Please try another one.",
        tooBig: "This photo is too large. Please try another one.",
        tooMany: "You've already sent 10 photos.",
        failed: "Couldn't send. Please try again later.",
      },
      errors: {
        badLink: "Replies don't work with this link. Please message directly instead.",
        noStore: "Replies aren't switched on yet. Please message directly instead.",
        empty: "Your message is empty.",
        tooMany: "You've already sent 5 messages.",
        failed: "Couldn't send. Please try again later.",
      },
    },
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
