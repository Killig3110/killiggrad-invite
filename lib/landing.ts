/* Public home page (app/Landing.tsx): shown at "/" and "/<username>" to visitors who have no guest link and aren't
   the owner. Text in Vietnamese and English, and the address that account requests are emailed to. */
import type { Lang } from "./i18n";

/** Where "Request an account" sends its email. ACCOUNT_REQUEST_EMAIL on Vercel overrides it. */
export const requestEmail = () => process.env.ACCOUNT_REQUEST_EMAIL?.trim() || "killig.3110@gmail.com";

export function requestMailto(lang: Lang) {
  const t = landingText[lang];
  return `mailto:${requestEmail()}?subject=${encodeURIComponent(t.mailSubject)}&body=${encodeURIComponent(t.mailBody)}`;
}

export const landingText = {
  vi: {
    meta: "Thiệp mời tốt nghiệp · mỗi khách một link riêng",
    metaDesc: "11 mẫu thiệp tốt nghiệp online: gửi mỗi khách một link có tên riêng, nhận xác nhận và lời chúc, check-in trong ngày lễ.",
    brand: "KilligGrad",
    login: "Đăng nhập",
    theme: "Giao diện trang",
    themeDefault: "Mặc định",
    eyebrow: "Thiệp mời tốt nghiệp online",
    title: "Mỗi khách một tấm thiệp, có tên riêng của họ",
    lead: "Chọn một trong 11 mẫu, điền thông tin và ảnh của bạn, rồi gửi cho từng người một link riêng. Khách xác nhận tham dự, gửi lời chúc và check-in ngay trên thiệp.",
    request: "Xin tài khoản",
    browse: "Xem các mẫu",
    note: "Bạn đang xem trang giới thiệu. Nếu được mời, hãy mở đúng link riêng đã nhận.",
    features: [
      ["Link riêng cho từng khách", "Thiệp gọi đúng tên và cách xưng hô của từng người. Link có chữ ký nên không ai sửa được tên."],
      ["Xác nhận và lời chúc", "Khách bấm xác nhận tham dự, gửi lời chúc hiện ngay trên thiệp, nhắn riêng cho bạn."],
      ["Trong ngày lễ", "Check-in bằng ảnh, xem điểm hẹn trên bản đồ, bảng ảnh chung của mọi người."],
      ["Quản lý dễ", "Sửa thiệp bằng cách bấm thẳng lên thiệp, xem ai đã mở link, ai sẽ đến, nhận thông báo khi có phản hồi."],
    ] as [string, string][],
    galleryTitle: "11 mẫu thiệp",
    gallerySub: "Bấm vào một mẫu để mở thử thiệp mẫu đầy đủ.",
    open: "Mở thiệp mẫu",
    ctaTitle: "Muốn có thiệp như vậy?",
    ctaText: "Gửi email xin tài khoản, kèm tên của bạn và ngày lễ. Mình sẽ tạo tài khoản và gửi lại cách đăng nhập.",
    mailSubject: "Xin tài khoản thiệp tốt nghiệp",
    mailBody: "Chào bạn,\n\nMình muốn xin một tài khoản để làm thiệp tốt nghiệp.\n\nHọ tên: \nTên đăng nhập mong muốn: \nTrường: \nNgày lễ tốt nghiệp: \n\nCảm ơn bạn!",
    tryTitle: "Thử với tên của bạn",
    tryHint: "Gõ tên để xem thiệp mẫu gọi đúng tên bạn. Không lưu lại gì.",
    tryPlaceholder: "Tên của bạn",
    tryGo: "Mở thiệp",
    demoBadge: "Thiệp mẫu",
    allTemplates: "Tất cả mẫu",
  },
  en: {
    meta: "Graduation invitations · a personal link for every guest",
    metaDesc: "11 online graduation invitation styles: send each guest a link with their own name, collect RSVPs and wishes, check in on the day.",
    brand: "KilligGrad",
    login: "Log in",
    theme: "Page look",
    themeDefault: "Default",
    eyebrow: "Online graduation invitations",
    title: "One invitation per guest, with their own name on it",
    lead: "Pick one of 11 styles, add your details and photos, then send everyone their own link. Guests RSVP, leave wishes and check in right on the card.",
    request: "Request an account",
    browse: "See the styles",
    note: "This is the introduction page. If you were invited, open the personal link you received.",
    features: [
      ["A link for every guest", "The card greets each person by name. Links are signed, so nobody can change the name."],
      ["RSVPs and wishes", "Guests confirm, send wishes that appear on the card at once, and message you privately."],
      ["On the day", "Photo check-in, meeting spots on a map, and a shared photo wall."],
      ["Easy to manage", "Edit by clicking on the card itself, see who opened their link and who is coming, get notified of replies."],
    ] as [string, string][],
    galleryTitle: "11 styles",
    gallerySub: "Tap a style to open the full sample invitation.",
    open: "Open sample",
    ctaTitle: "Want one like this?",
    ctaText: "Email to request an account with your name and ceremony date. You'll get an account and how to log in.",
    mailSubject: "Graduation invitation account request",
    mailBody: "Hi,\n\nI'd like an account to make a graduation invitation.\n\nName: \nPreferred username: \nSchool: \nCeremony date: \n\nThank you!",
    tryTitle: "Try it with your name",
    tryHint: "Type a name to see the sample card greet you. Nothing is saved.",
    tryPlaceholder: "Your name",
    tryGo: "Open card",
    demoBadge: "Sample",
    allTemplates: "All styles",
  },
} satisfies Record<Lang, unknown>;
