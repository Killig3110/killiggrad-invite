import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import QRCode from "qrcode";
import { capitalize, initials } from "@/lib/invite";
import { getInvite } from "@/lib/content";
import { guestLabel } from "@/lib/guest";
import { verifyGuestToken } from "@/lib/guest-link";
import { liveGuest } from "@/lib/guest-access";
import { common, pickLang } from "@/lib/i18n";
import { buildView } from "@/lib/view";
import { normalizeTemplateId } from "@/lib/templates-meta";
import { adminText } from "@/lib/admin-dict";
import { MAIN_OWNER, ownerFromSegment } from "@/lib/owner";
import { isOwner } from "@/lib/auth";
import { loadFonts, loadPhoto } from "../assets";
import { H, W, storyImage, type StoryCtx } from "./styles";

/* A 1080×1920 (9:16, phone screen / story size) invitation image for one guest, in their template, with a QR code
   that opens their personal link. Made for the admin "Export" dialog only: the owner of the invite must be logged in,
   and the image is never cached (it holds the guest's link). Same parameters as /og: to, t, lang, u. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const sp = url.searchParams;
  const u = sp.get("u");
  const owner = u ? ownerFromSegment(u) : MAIN_OWNER;
  if (!owner) return new Response("Not found", { status: 404 });
  if (!(await isOwner(owner))) return new Response("Login required", { status: 401 });
  const to = sp.get("to") ?? "";
  const guest = await liveGuest(to ? verifyGuestToken(to, owner) : null, owner);
  if (!guest) return new Response("Unknown guest", { status: 404 });

  const lang = pickLang(sp.get("lang"), guest.lang);
  const invite = await getInvite(owner);
  const view = buildView(guest, invite, lang, owner);
  const g = invite.graduate;
  const id = normalizeTemplateId(sp.get("t") || undefined) ?? "";
  const template = id || guest.template || invite.template;
  // The same link the admin page copies for this guest (Generator.tsx linkFor)
  const link = `${url.origin}${u ? `/${u}` : "/"}?to=${to}`;
  const [fonts, photo, qr, logo] = await Promise.all([
    loadFonts(),
    loadPhoto(invite.photos.portrait.src),
    QRCode.toDataURL(link, { errorCorrectionLevel: "H", margin: 1, width: 600, color: { dark: "#000000", light: "#ffffff" } }),
    readFile(join(process.cwd(), "app", "icon.png"))
      .then((b) => `data:image/png;base64,${b.toString("base64")}`)
      .catch(() => null),
  ]);
  const en = lang === "en";
  const ctx: StoryCtx = {
    lang,
    heading: common[lang].og.heading,
    dear: common[lang].og.dear,
    name: en ? view.guest.label : capitalize(guestLabel(guest) || invite.fallbackGuest),
    line: en ? `${g.shortName} invites you to celebrate` : `${g.shortName} mời ${view.guest.call} đến chung vui`,
    host: g.shortName,
    initials: initials(g.name),
    school: [view.graduate.degree, view.graduate.school].filter(Boolean).join(" · "),
    date: { weekday: view.date.weekday, day: view.date.day, month: view.date.month, year: view.date.year, time: view.date.time, daypart: view.date.daypart },
    venue: view.event.venue,
    address: view.event.address,
    photo,
    qr,
    logo,
    scan: adminText[lang].qr.scan,
  };
  return new ImageResponse(storyImage(ctx, template), { width: W, height: H, fonts, headers: { "Cache-Control": "private, no-store" } });
}
