/* Turns an owner's saved design into the page one guest sees: cleaned again (lib/custom-html.ts), placeholders
   filled in (lib/custom-fill.ts), the guest's QR code, and the open-tracking note guests are always told about.
   Server only. */
import "server-only";
import QRCode from "qrcode";
import { guestCall, guestLabel, type Guest } from "./guest";
import type { Invite } from "./invite";
import { capitalize } from "./invite";
import { buildView } from "./view";
import { cleanCustomHtml } from "./custom-html";
import { EMPTY_PHOTO, fillCustom, qrImg, type FillValues } from "./custom-fill";
import { invitePath } from "./owner";
import { siteUrl } from "./site";
import { common } from "./i18n";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** A photo from Invite content: our Blob, or a path on this site ("/photos/..."), which the frame loads from its own
    address ('self' in its CSP), so it works on preview deployments too */
const photoUrl = (src: string) => src || EMPTY_PHOTO;

export function customValues(guest: Guest | null, invite: Invite, owner: string): FillValues {
  const v = buildView(guest, invite, "vi", owner);
  const label = guestLabel(guest) || invite.fallbackGuest;
  const photos: FillValues = { anh_chan_dung: photoUrl(invite.photos.portrait.src), anh_tem: photoUrl(invite.photos.stamp) };
  for (let i = 0; i < 16; i++) photos[`anh_${i + 1}`] = photoUrl(invite.photos.gallery[i]?.src ?? "");
  return {
    ...photos,
    khoa: invite.graduate.classOf,
    loi_moi: v.message,
    thu_ngo: v.letter,
    khach: label,
    Khach: capitalize(label),
    ten_khach: guest?.name || invite.fallbackGuest,
    xung_ho: guestCall(guest, invite.fallbackGuest),
    ten: invite.graduate.name,
    ten_goi: invite.graduate.shortName,
    truong: invite.graduate.school,
    nganh: invite.graduate.degree,
    ngay: v.date.short,
    thu: v.date.weekday,
    gio: v.date.time,
    dia_diem: invite.event.venue,
    dia_chi: invite.event.address,
    ban_do: v.links.map,
  };
}

/** The full HTML document for one guest. token = their signed link token ("" for the owner's own preview). */
export async function renderCustom(html: string, guest: Guest | null, invite: Invite, owner: string, token: string, tracked: boolean, scripts: boolean) {
  const link = new URL(invitePath(owner), siteUrl);
  if (token) link.searchParams.set("to", token);
  const qr = html.includes("{{") ? qrImg(await QRCode.toString(link.toString(), { type: "svg", margin: 1, errorCorrectionLevel: "M" })) : "";
  const clean = cleanCustomHtml(html, { scripts });
  let page = fillCustom(clean.html, customValues(guest, invite, owner), qr);
  if (tracked) {
    const note = `<p style="margin:0;padding:18px 16px 96px;text-align:center;font:12px/1.5 system-ui,sans-serif;color:#888">${esc(common.vi.reply.openNote(invite.graduate.shortName))}</p>`;
    page = /<\/body>/i.test(page) ? page.replace(/<\/body>(?![\s\S]*<\/body>)/i, `${note}</body>`) : page + note;
  } else if (!/<\/body>/i.test(page)) page += `<div style="height:96px"></div>`;
  return { body: "<!doctype html>\n" + page, scripts: clean.scripts };
}
