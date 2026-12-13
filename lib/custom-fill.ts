/* Placeholders in an imported HTML design ({{khach}}, {{ngay}}...) and filling them in for one guest.
   Safe on the client too (the import screen previews with sample values). Every value is HTML-escaped, so a guest
   name can never add markup; {{qr}} is the only one that becomes HTML, and that HTML is built here. */

export const PLACEHOLDERS = [
  { key: "khach", vi: "Tên khách kèm xưng hô (anh Tuấn)", en: "Guest with honorific (anh Tuấn)" },
  { key: "Khach", vi: "Như trên, viết hoa chữ đầu (Anh Tuấn)", en: "Same, capitalised (Anh Tuấn)" },
  { key: "ten_khach", vi: "Chỉ tên khách (Tuấn)", en: "Guest's name only (Tuấn)" },
  { key: "xung_ho", vi: "Cách gọi khách giữa câu (anh)", en: "How to address the guest (anh)" },
  { key: "ten", vi: "Họ tên người tốt nghiệp", en: "Graduate's full name" },
  { key: "ten_goi", vi: "Tên gọi", en: "Graduate's short name" },
  { key: "truong", vi: "Trường", en: "School" },
  { key: "nganh", vi: "Ngành", en: "Degree" },
  { key: "ngay", vi: "Ngày (16/01/2027)", en: "Date (16/01/2027)" },
  { key: "thu", vi: "Thứ (Thứ Bảy)", en: "Weekday" },
  { key: "gio", vi: "Giờ (08:30)", en: "Time (08:30)" },
  { key: "dia_diem", vi: "Nơi tổ chức", en: "Venue" },
  { key: "dia_chi", vi: "Địa chỉ", en: "Address" },
  { key: "ban_do", vi: "Link Google Maps", en: "Google Maps link" },
  { key: "khoa", vi: "Khoá (2026)", en: "Class of" },
  { key: "loi_moi", vi: "Lời mời (đã điền tên khách)", en: "Invitation text (guest filled in)" },
  { key: "thu_ngo", vi: "Thư ngỏ (đã điền tên khách)", en: "Letter (guest filled in)" },
  { key: "qr", vi: "Mã QR mở thiệp của khách", en: "QR code of the guest's link" },
] as const;

/* Photo fields: used as an image address (<img src="{{anh_chan_dung}}">, background: url("{{anh_1}}")), filled
   with the photos from Invite content, so changing a photo there changes the HTML design too. */
export const PHOTO_FIELDS = [
  { key: "anh_chan_dung", vi: "Ảnh chân dung", en: "Portrait" },
  { key: "anh_tem", vi: "Ảnh tem", en: "Stamp photo" },
  ...Array.from({ length: 16 }, (_, i) => ({ key: `anh_${i + 1}`, vi: `Ảnh album ${i + 1}`, en: `Album photo ${i + 1}` })),
] as const;
export type PhotoKey = (typeof PHOTO_FIELDS)[number]["key"];

export type PlaceholderKey = (typeof PLACEHOLDERS)[number]["key"];
export type FillValues = Partial<Record<PlaceholderKey | PhotoKey | `anh_${number}`, string>>;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** The <img> for {{qr}}: an SVG QR code as a data: URI (allowed by the frame's CSP) */
export const qrImg = (svg: string) =>
  `<img src="data:image/svg+xml;base64,${typeof btoa === "function" ? btoa(unescape(encodeURIComponent(svg))) : Buffer.from(svg).toString("base64")}" alt="QR" style="display:inline-block;width:160px;max-width:100%;aspect-ratio:1;background:#fff;padding:8px;box-sizing:border-box">`;

/** Replace {{key}} with the escaped value. qrHtml (already built by qrImg) goes in as HTML. Unknown keys stay. */
export function fillCustom(html: string, values: FillValues, qrHtml = ""): string {
  return html.replace(/\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g, (m, key: string) => {
    if (key === "qr") return qrHtml;
    const v = values[key as keyof FillValues];
    return v === undefined ? m : esc(v);
  });
}

/** Shown where a photo field has no photo yet */
export const EMPTY_PHOTO =
  "data:image/svg+xml;base64," +
  (typeof btoa === "function" ? btoa : (x: string) => Buffer.from(x).toString("base64"))(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500"><rect width="400" height="500" fill="#e9eef3"/><path d="M150 300l50-60 40 45 25-30 45 45H130z" fill="#c3ccd6"/><circle cx="250" cy="200" r="18" fill="#c3ccd6"/></svg>',
  );

/** Which placeholders a design uses */
export const usedPlaceholders = (html: string) => [...new Set([...html.matchAll(/\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g)].map((m) => m[1]))];
