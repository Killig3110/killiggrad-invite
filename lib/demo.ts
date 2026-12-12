/* Sample content for the public template gallery (app/Landing.tsx, app/demo/[template]): a made-up graduate and
   flat illustrated "photos", so visitors see every style without anyone's real name or pictures. */
import { blankInvite, type Invite } from "./invite";

const SCENES: [string, string, string][] = [
  // background, ground / accent, figure
  ["#cfe3f2", "#7fb08a", "#3d4a5c"],
  ["#f6dfc6", "#e39b6b", "#47362c"],
  ["#dcd6f2", "#8f84c9", "#2f2a45"],
  ["#d4ecd9", "#5f9e72", "#2c3b31"],
  ["#f3d9de", "#d07c8c", "#4a2f36"],
  ["#e7e2d6", "#b49a6a", "#3b3428"],
  ["#d3e7ee", "#4f8fa6", "#23343b"],
  ["#f2e6c9", "#d6a640", "#3f3420"],
  ["#e1e4ea", "#8a94a6", "#272c35"],
];

const uri = (svg: string) => "data:image/svg+xml," + encodeURIComponent(svg);

/** A flat picture of a person outdoors (no text, no gradients) */
function scene(i: number, wide = false) {
  const [bg, ground, fig] = SCENES[i % SCENES.length];
  const w = wide ? 1200 : 800;
  const x = w / 2 + (i % 3 - 1) * 90;
  return uri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="800" viewBox="0 0 ${w} 800">` +
      `<rect width="${w}" height="800" fill="${bg}"/>` +
      `<circle cx="${w * 0.78}" cy="170" r="70" fill="#fff" opacity=".55"/>` +
      `<path d="M0 560 Q ${w * 0.3} 470 ${w * 0.55} 540 T ${w} 520 V800 H0Z" fill="${ground}"/>` +
      `<circle cx="${x}" cy="420" r="62" fill="${fig}"/>` +
      `<path d="M${x - 120} 800 Q ${x - 110} 520 ${x} 515 Q ${x + 110} 520 ${x + 120} 800Z" fill="${fig}"/>` +
      `</svg>`,
  );
}

/** The graduate in a gown and cap */
function portrait() {
  return uri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000">` +
      `<rect width="800" height="1000" fill="#e9edf3"/>` +
      `<circle cx="400" cy="400" r="150" fill="#e2b896"/>` +
      `<path d="M150 1000 Q 160 640 400 610 Q 640 640 650 1000Z" fill="#1f2a44"/>` +
      `<path d="M330 610 L400 760 L470 610Z" fill="#fff"/>` +
      `<path d="M320 640 L400 700 L480 640 L470 610 L400 660 L330 610Z" fill="#b8323b"/>` +
      `<path d="M190 270 L400 190 L610 270 L400 350Z" fill="#1b1f2a"/>` +
      `<rect x="300" y="280" width="200" height="60" fill="#1b1f2a"/>` +
      `<path d="M560 285 V400" stroke="#d6a640" stroke-width="10"/>` +
      `<circle cx="345" cy="410" r="12" fill="#3a2a20"/><circle cx="455" cy="410" r="12" fill="#3a2a20"/>` +
      `<path d="M355 480 Q 400 515 445 480" stroke="#3a2a20" stroke-width="10" fill="none" stroke-linecap="round"/>` +
      `</svg>`,
  );
}

const CAPTIONS: [string, string][] = [
  ["Buổi sáng ở trường", "Morning on campus"],
  ["Mùa thi", "Exam season"],
  ["Cả nhóm", "The whole gang", ],
  ["Chiều thư viện", "Library afternoon"],
  ["Đi chơi xa", "Road trip"],
  ["Ngày bảo vệ", "Thesis day"],
  ["Cười lên nào", "Smile!"],
  ["Góc quen", "Our spot"],
  ["Lần cuối áo trắng", "Last day in uniform"],
];

export function demoInvite(template: string): Invite {
  return {
    ...blankInvite,
    template,
    graduate: { name: "Nguyễn Minh Anh", shortName: "Minh Anh", selfPronoun: "mình", degree: "Cử nhân Thiết kế đồ hoạ", school: "Trường Đại học Mỹ thuật", classOf: "2026" },
    event: { ...blankInvite.event, title: "Lễ tốt nghiệp", city: "Hà Nội", venue: "Hội trường lớn", address: "42 Đường Hoa Phượng, Hà Nội" },
    photos: {
      portrait: { src: portrait(), position: "50% 30%" },
      stamp: scene(1),
      gallery: CAPTIONS.map(([vi, en], i) => ({ src: scene(i, i === 2), caption: vi, captionEn: en, wide: i === 2 })),
    },
    en: {
      ...blankInvite.en,
      on: true,
      degree: "BA in Graphic Design",
      school: "University of Fine Arts",
      city: "Hanoi",
      venue: "Main hall",
      address: "42 Flame Tree Street, Hanoi",
    },
  };
}

/** A visitor's name typed on the home page ("Try it with your name"), for the sample invitation only.
    Letters, spaces and a few name marks, at most 24 characters, so the public demo can't be used to put
    arbitrary text (links, messages) on this domain. Returns "" when nothing usable is left. */
export function demoGuestName(raw: unknown) {
  return String(Array.isArray(raw) ? raw[0] : raw ?? "")
    .normalize("NFC")
    .replace(/[^\p{L}\p{M} '.-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 24)
    .trim();
}
