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
  { key: "qr", vi: "Mã QR mở thiệp của khách", en: "QR code of the guest's link" },
] as const;

export type PlaceholderKey = (typeof PLACEHOLDERS)[number]["key"];
export type FillValues = Partial<Record<PlaceholderKey, string>>;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** The <img> for {{qr}}: an SVG QR code as a data: URI (allowed by the frame's CSP) */
export const qrImg = (svg: string) =>
  `<img src="data:image/svg+xml;base64,${typeof btoa === "function" ? btoa(unescape(encodeURIComponent(svg))) : Buffer.from(svg).toString("base64")}" alt="QR" style="display:inline-block;width:160px;max-width:100%;aspect-ratio:1;background:#fff;padding:8px;box-sizing:border-box">`;

/** Replace {{key}} with the escaped value. qrHtml (already built by qrImg) goes in as HTML. Unknown keys stay. */
export function fillCustom(html: string, values: FillValues, qrHtml = ""): string {
  return html.replace(/\{\{\s*([A-Za-z_]+)\s*\}\}/g, (m, key: string) => {
    if (key === "qr") return qrHtml;
    const v = values[key as PlaceholderKey];
    return v === undefined ? m : esc(v);
  });
}

/** Which placeholders a design uses */
export const usedPlaceholders = (html: string) => [...new Set([...html.matchAll(/\{\{\s*([A-Za-z_]+)\s*\}\}/g)].map((m) => m[1]))];
