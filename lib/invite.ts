/* =========================================================
   DEFAULT INVITE CONTENT. Normally edited at /admin/content; this file is only used when nothing has been saved there.
   The date and time below are still PLACEHOLDERS. Photos use the test set (public/photos/test/).
   ========================================================= */
import type { DayPlan } from "./day";
import { defaultRecap } from "./recap";

export const invite = {
  // Default template: an id from lib/templates-meta.ts, e.g. "film", "diary", "schoolyard".
  // Each guest can be assigned their own template on the /admin page.
  template: "film",

  graduate: {
    name: "Huỳnh Thanh Duy", // Graduate's full name
    shortName: "Thanh Duy", // Short, friendly name (signature, invitation text)
    selfPronoun: "tui", // How the graduate refers to themselves in Vietnamese: mình / tớ / tui / em...
    degree: "Ngành Công nghệ thông tin", // Class 22110CLST
    school: "Trường ĐH Công nghệ Kỹ thuật TP.HCM (HCMUTE)",
    classOf: "2026",
  },
  event: {
    title: "Lễ tốt nghiệp",
    start: "2027-01-08T08:00:00+07:00", // PLACEHOLDER: the school hasn't announced the schedule. Start time (keep the +07:00 suffix for Vietnam time)
    durationMinutes: 180,
    city: "Sài Gòn", // Printed on the envelope's postmark
    venue: "Trường ĐH Công nghệ Kỹ thuật TP.HCM",
    address: "01 Võ Văn Ngân, Thủ Đức, TP.HCM",
    mapUrl: "", // Paste a Google Maps link if you have one; empty = search by address
  },

  // Short invitation right under the guest's name. {guest} = how the guest is addressed (anh, chị, or their name)
  message:
    "Bốn năm, vô số đêm chạy deadline và không ít gói mì. Ngày tui khoác áo tốt nghiệp sẽ trọn vẹn hơn nhiều nếu có {guest} ở đó.",
  // Handwritten letter at the end of the card
  letter:
    "Cuộc đời không có lần sau, nên là hãy thương mình nhiều hơn một chút và trân trọng những người còn ở bên cạnh, bạn nhé! Cảm ơn {guest} vì đã ở bên tui suốt những năm tháng sinh viên. Hẹn gặp ở trường nha, nhớ cười thật tươi để tui chụp lại.",

  /* PHOTOS: put files in public/photos/ and write the path here, e.g. "/photos/portrait.jpg".
     Leave "" to show a placeholder frame.
     position (optional) = the part of the photo kept when cropping, e.g. "50% 30%" keeps the upper part. */
  photos: {
    portrait: { src: "/photos/chan-dung-tot-nghiep.jpg", position: "50% 30%" }, // Main photo
    stamp: "/photos/test/p0277.jpg", // Small photo on the envelope's stamp
    // Order = order on the film strip. The "Film roll" template uses the first 5 photos for the polaroid board
    // (photos with wide: true span the whole row) and photos 6 to 9 as side decorations on desktop.
    gallery: [
      { src: "/photos/test/p0281.jpg", caption: "Bên dòng suối", captionEn: "By the stream" },
      { src: "/photos/test/p0414.jpg", caption: "Selfie mỗi sáng", captionEn: "Morning selfie" },
      { src: "/photos/test/p0277.jpg", caption: "Góc sách cũ", captionEn: "Old book corner", wide: true },
      { src: "/photos/test/p0279.jpg", caption: "Một tối se lạnh", captionEn: "A chilly evening" },
      { src: "/photos/test/p0361.jpg", caption: "Giữa biển người", captionEn: "In the crowd" },
      { src: "/photos/test/p0336.jpg", caption: "Nghĩ gì đó", captionEn: "Lost in thought" },
      { src: "/photos/test/p0278.jpg", caption: "Cười lên nào", captionEn: "Smile!" },
      { src: "/photos/test/p0327.jpg", caption: "Đi mua đồ", captionEn: "Shopping run" },
      { src: "/photos/test/p0282.jpg", caption: "Like cái nha", captionEn: "Give it a like" },
    ] as { src: string; caption: string; captionEn?: string; position?: string; wide?: boolean }[],
  },

  // "Let me know" button: a Zalo link (https://zalo.me/09xxxxxxxx) or Messenger (https://m.me/facebook.name). Empty = hide the button.
  contactUrl: "",
  contactLabel: "Báo tui biết",
  // Contact buttons in the guest's Reply sheet (signed links only): Zalo (phone number or zalo.me link),
  // Messenger (Facebook username or m.me link), phone number to call. Empty = hidden. Edited at /admin/content.
  contacts: { zalo: "", messenger: "", phone: "" },
  // Ceremony day: meeting spots, a map picture of the venue with pins, a short note (edited at /admin/day)
  day: { mapImage: "", welcome: "", spots: [] } as DayPlan,
  // After the ceremony: the recap page that replaces the invite (photos, wishes, numbers). Edited at /admin/recap
  recap: defaultRecap(),
  // How to address the guest when the link has no name
  fallbackGuest: "bạn",
  // Suggested message on the link generator page. {guest} = honorific + name, {call} = honorific (or name), {link} = the link
  shareTemplate: "Gửi {guest}, mời {call} đến chung vui ngày tốt nghiệp của tui nha 🎓 {link}",

  /* ENGLISH versions of the texts above, shown when the card is read in English.
     An empty "" falls back to the Vietnamese text. Names, dates and photos are shared.
     In English, {guest} becomes the guest's name (no Vietnamese honorific), or "you" when the link has no name. */
  en: {
    on: true, // false = no English version: guests don't get a language button, the invite is always in Vietnamese
    degree: "Information Technology",
    school: "Ho Chi Minh City University of Technology and Engineering (HCMUTE)",
    title: "Graduation Ceremony",
    city: "Saigon",
    venue: "Ho Chi Minh City University of Technology and Engineering",
    address: "01 Vo Van Ngan, Thu Duc, Ho Chi Minh City",
    message:
      "Four years, countless late-night deadlines and more than a few packs of instant noodles. My graduation day would mean so much more with {guest} there.",
    letter:
      "Life has no second time, so love yourself a little more and cherish the people who are still by your side! Thank you for being with me through all my student years. See you at school, and remember to smile big so I can take your picture.",
    contactLabel: "Let me know",
    // {guest} = name, {call} = name (or "you"), {link} = the link
    shareTemplate: "Hi {guest}, I'd love for you to come celebrate my graduation 🎓 {link}",
  },
};

export type Invite = typeof invite;

/* Starting content for a friend's account (lib/owner.ts) before they save their own at /admin/content:
   placeholders to replace, no photos, nothing personal from the main invite. */
export const blankInvite: Invite = {
  template: "film",
  graduate: { name: "Tên của bạn", shortName: "Tên gọi", selfPronoun: "mình", degree: "Ngành học", school: "Tên trường", classOf: "2026" },
  event: {
    title: "Lễ tốt nghiệp",
    start: invite.event.start,
    durationMinutes: 180,
    city: "Sài Gòn",
    venue: "Nơi tổ chức",
    address: "Địa chỉ",
    mapUrl: "",
  },
  message: "Bốn năm đại học sắp khép lại. Ngày mình khoác áo tốt nghiệp sẽ trọn vẹn hơn nhiều nếu có {guest} ở đó.",
  letter: "Cảm ơn {guest} vì đã ở bên mình suốt những năm tháng sinh viên. Hẹn gặp ở buổi lễ nha, nhớ cười thật tươi để mình chụp lại.",
  photos: { portrait: { src: "", position: "50% 50%" }, stamp: "", gallery: [] },
  contactUrl: "",
  contactLabel: "Báo mình biết",
  contacts: { zalo: "", messenger: "", phone: "" },
  day: { mapImage: "", welcome: "", spots: [] },
  recap: {
    ...defaultRecap(),
    thanks: "Cảm ơn {guest} đã đến chung vui trong ngày tốt nghiệp của mình. Đây là những khoảnh khắc của ngày hôm đó, cùng những lời chúc mọi người đã gửi.",
  },
  fallbackGuest: "bạn",
  shareTemplate: "Gửi {guest}, mời {call} đến chung vui ngày tốt nghiệp của mình nha 🎓 {link}",
  en: {
    on: false, // English is optional: turned on at /admin/content
    // Empty = the Vietnamese text is shown in English too, so the friend's own school and venue show up
    degree: "",
    school: "",
    title: "Graduation Ceremony",
    city: "",
    venue: "",
    address: "",
    message: "My university years are coming to an end. My graduation day would mean so much more with {guest} there.",
    letter: "Thank you for being with me through all my student years. See you at the ceremony, and remember to smile big so I can take your picture.",
    contactLabel: "Let me know",
    shareTemplate: "Hi {guest}, I'd love for you to come celebrate my graduation 🎓 {link}",
  },
};

export function initials(name: string) {
  const w = name.trim().split(/\s+/).filter(Boolean);
  if (!w.length) return "";
  return (w.length > 1 ? w[w.length - 2][0] + w[w.length - 1][0] : w[0][0]).toUpperCase();
}

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
