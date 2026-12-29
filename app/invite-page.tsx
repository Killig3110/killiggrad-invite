/* The invite page, shared by "/" (the main admin's invite) and "/<username>" (a friend's invite, app/[user]/page.tsx).
   owner = whose invite it is (lib/owner.ts): their content, and only guest links signed for that invite. */
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { capitalize, type Invite } from "@/lib/invite";
import { getInvite } from "@/lib/content";
import { guestLabel, guestCall, guestNameEn, clean, type Guest } from "@/lib/guest";
import { guestFromParams } from "@/lib/guest-link";
import { isOpenGuest, liveGuest } from "@/lib/guest-access";
import { canStore, getRsvp, listCheckins, listMessages } from "@/lib/store";
import { contactLinks } from "@/lib/contact";
import { checkinOpen } from "@/lib/checkin";
import { isOwner } from "@/lib/auth";
import { MAIN_OWNER, invitePath } from "@/lib/owner";
import { requestOrigin } from "@/lib/site";
import { buildView } from "@/lib/view";
import { common, LANG_COOKIE, pickLang, type Lang } from "@/lib/i18n";
import { getTemplate } from "@/templates";
import { gapsFor } from "@/lib/requirements";
import { normalizeTemplateId } from "@/lib/templates-meta";
import { guestTheme } from "@/lib/guest-theme";
import { toShown, type ShownMessage } from "@/lib/wishes";
import { liveConfig } from "@/lib/live";
import type { Replies } from "./ReplySheet";
import GuestLayer from "./GuestLayer";
import ShotHelper from "./ShotHelper";
import Landing from "./Landing";
import CustomFrame from "./CustomFrame";
import { getCustom } from "@/lib/custom-store";
import { landingText } from "@/lib/landing";
import r from "./reply.module.css";
import { Inter } from "next/font/google";
import { recapActive, recapStyle } from "@/lib/recap";
import { loadRecap } from "@/lib/recap-data";
import { recapText } from "@/lib/recap-text";
import Recap from "./Recap";
import { themeFonts } from "./theme-fonts";
import "./themes.css";

const sans = Inter({ subsets: ["latin", "vietnamese"], weight: ["400", "500", "600", "700"], variable: "--font-sans", preload: false });

export type Params = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => clean(Array.isArray(v) ? v[0] : v);

/** Template: the one stored in the guest's link, if the invite has everything it shows; otherwise the default.
    Guests can't change it. The owner, logged in, can try any with ?m=<id>. */
async function pickTemplate(owner: string, invite: Invite, p: Params, guestTemplate?: string) {
  const tryOut = one(p.m) || one(p.mau);
  if (tryOut && (await isOwner(owner))) return getTemplate(tryOut, invite.template);
  const id = normalizeTemplateId(guestTemplate);
  return getTemplate(id && !gapsFor(invite, id).length ? id : undefined, invite.template);
}

/** The owner's imported HTML design, when it is turned on and the owner isn't trying a built-in style with ?m= */
async function customSrc(owner: string, p: Params, token: string) {
  if ((one(p.m) || one(p.mau)) && (await isOwner(owner))) return null;
  const design = await getCustom(owner);
  if (!design?.enabled || !design.html) return null;
  const q = new URLSearchParams();
  if (owner !== MAIN_OWNER) q.set("u", owner);
  if (token) q.set("to", token);
  return { src: `/frame${q.size ? `?${q}` : ""}`, scripts: design.scripts };
}

/** Language: ?lang= > the switch's cookie > language stored in the guest's link > Vietnamese.
    An invite without an English version (en.on off) is always in Vietnamese. */
async function pickPageLang(p: Params, guest: Guest | null, invite: Invite): Promise<Lang> {
  if (!invite.en.on) return "vi";
  const jar = await cookies();
  return pickLang(one(p.lang), jar.get(LANG_COOKIE)?.value, guest?.lang);
}

/** No guest link (or one that doesn't verify) and not the owner: the public home page instead of the invite */
async function showLanding(owner: string, guest: Guest | null) {
  return !guest && !(await isOwner(owner));
}

/** Landing language: ?lang= > the switch's cookie > Vietnamese (the invite's English setting doesn't apply) */
async function landingLang(p: Params) {
  const jar = await cookies();
  return pickLang(one(p.lang), jar.get(LANG_COOKIE)?.value, undefined);
}

export async function inviteMetadata(owner: string, p: Params): Promise<Metadata> {
  const invite = await getInvite(owner);
  const guest = await liveGuest(guestFromParams(p, owner), owner);
  if (await showLanding(owner, guest)) {
    const l = landingText[await landingLang(p)];
    return { title: l.meta, description: l.metaDesc, robots: { index: true, follow: true }, openGraph: { type: "website", title: l.meta, description: l.metaDesc } };
  }
  const lang = await pickPageLang(p, guest, invite);
  const m = common[lang].meta;
  const g = invite.graduate;
  const label = lang === "en" ? guestNameEn(guest) : guestLabel(guest);
  const tpl = await pickTemplate(owner, invite, p, guest?.template);
  const plain = label ? m.titleGuest(label, g.shortName) : m.title(g.shortName);
  const title = (await showRecap(owner, invite, p)).on ? `Recap · ${recapText[lang].title(g.shortName)}` : plain;
  const description = label ? m.descGuest(capitalize(label), g.shortName, guestCall(guest, invite.fallbackGuest)) : m.desc(g.shortName);
  const q = new URLSearchParams({ t: tpl.id });
  // The preview image reuses the guest's signed token; an invalid token gets the generic greeting
  const to = (Array.isArray(p.to) ? p.to[0] : p.to) ?? "";
  if (guest && to) q.set("to", to);
  if (lang !== "vi") q.set("lang", lang);
  if (owner !== MAIN_OWNER) q.set("u", owner);
  const origin = await requestOrigin(); // same domain as the link, see requestOrigin
  const image = `${origin}/og?${q}`;
  // og:url = this guest's link as sent (Facebook's debugger asks for it)
  const url = `${origin}${invitePath(owner)}${guest && to ? `?${new URLSearchParams({ to })}` : ""}`;
  return {
    title,
    description,
    openGraph: { type: "website", url, locale: lang === "en" ? "en_GB" : "vi_VN", title, description, images: [{ url: image, width: 1200, height: 630, type: "image/jpeg" }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

/** Ceremony-day sheet: during the check-in window, or any time for the invite's owner (a preview, to test).
    photos = check-in photos this guest sent (null when photos can't be stored). */
async function loadDay(owner: string, guestId: string | undefined, eventStart: string) {
  if (!guestId || !canStore()) return null;
  const open = checkinOpen(eventStart);
  if (!open && !(await isOwner(owner))) return null;
  try {
    return { preview: !open, photos: (await listCheckins(owner, guestId)).length };
  } catch {
    return null;
  }
}

/** RSVP and wishes for a signed guest link; null when replies aren't available.
    Wishes go up without approval (the owner can hide or delete them in admin). */
async function loadReplies(owner: string, guestId: string | undefined, lang: Lang): Promise<Replies | null> {
  if (!guestId || !canStore()) return null;
  try {
    const [rsvp, approved] = await Promise.all([getRsvp(guestId), listMessages(owner, { approvedOnly: true })]);
    return { rsvp: rsvp && { attending: rsvp.attending, companions: rsvp.companions }, messages: toShown(approved, lang), pending: 0 };
  } catch {
    return null; // storage down: the invite still shows, without the reply button
  }
}

/** The owner looking at their own invite (no guest link): the wishes rise over the card for them too */
async function ownerWishes(owner: string, lang: Lang): Promise<ShownMessage[] | null> {
  if (!canStore() || !(await isOwner(owner))) return null;
  try {
    return toShown(await listMessages(owner, { approvedOnly: true }), lang);
  } catch {
    return null;
  }
}

/** After the ceremony: the recap instead of the invite, unless the guest asked for the invite (?invite=1).
    The owner can preview it any time with ?recap=1. */
async function showRecap(owner: string, invite: Invite, p: Params) {
  if (one(p.invite) === "1" || p.shot === "1") return { on: false, preview: false };
  if (recapActive(invite.recap, invite.event.start)) return { on: true, preview: false };
  const preview = one(p.recap) === "1" && (await isOwner(owner));
  return { on: preview, preview };
}

export async function InvitePage({ owner, p }: { owner: string; p: Params }) {
  const guest = await liveGuest(guestFromParams(p, owner), owner);
  if (await showLanding(owner, guest)) return <Landing lang={await landingLang(p)} />;
  const invite = await getInvite(owner);
  const lang = await pickPageLang(p, guest, invite);
  const tpl = await pickTemplate(owner, invite, p, guest?.template);
  const view = buildView(guest, invite, lang, owner);
  const guestId = guest && "id" in guest ? guest.id : undefined;
  const recap = await showRecap(owner, invite, p);
  if (recap.on) {
    const token = guestId ? ((Array.isArray(p.to) ? p.to[0] : p.to) ?? "") : "";
    const data = await loadRecap(owner, invite, lang, guestId, token);
    // Each template has its own recap look; an imported HTML design uses the one picked in admin (or its default template)
    const style = recapStyle(invite.recap, tpl.id);
    const who = view.guest.personal ? view.guest.raw : "";
    const text = lang === "en" && invite.recap.thanksEn.trim() ? invite.recap.thanksEn : invite.recap.thanks;
    const q = new URLSearchParams();
    if (token) q.set("to", token);
    q.set("invite", "1");
    const base = owner === MAIN_OWNER ? "/" : `/${owner}`;
    return (
      <div className={`${sans.variable} ${themeFonts}`} data-theme-root data-admin-theme={style}>
        <Recap
          lang={lang}
          style={style}
          colors={guestTheme(style)}
          host={invite.graduate.shortName}
          guest={who}
          date={view.date.short}
          thanks={text.replaceAll("{guest}", who || recapText[lang].everyone)}
          data={data}
          inviteHref={`${base}?${q}`}
          preview={recap.preview}
        />
      </div>
    );
  }
  // ?shot=1: the admin exporting the whole card (app/ShotHelper.tsx). Envelope open, no guest bar. Owner only.
  if (p.shot === "1" && (await isOwner(owner)))
    return (
      <>
        <script dangerouslySetInnerHTML={{ __html: 'document.documentElement.dataset.kgOpen="1"' }} />
        <tpl.Component view={view} />
        <ShotHelper />
      </>
    );
  const token = guestId ? ((Array.isArray(p.to) ? p.to[0] : p.to) ?? "") : "";
  // An open link (posted for many people): each person types their name when they answer; no chat or day hub
  const open = await isOpenGuest(guest, owner);
  const [custom, replies, day, mineWishes] = await Promise.all([
    customSrc(owner, p, guest ? ((Array.isArray(p.to) ? p.to[0] : p.to) ?? "") : ""),
    loadReplies(owner, guestId, lang),
    open ? null : loadDay(owner, guestId, invite.event.start),
    guestId ? null : ownerWishes(owner, lang),
  ]);
  // Live channels only for those who can already read this data: a signed guest link, or the owner
  const live = replies || day || mineWishes ? await liveConfig(owner, ["wish", "day", "guest"], guestId).catch(() => null) : null;
  const contacts = guestId ? contactLinks(invite.contacts) : [];
  const host = invite.graduate.shortName;
  const wishes = replies ? replies.messages : mineWishes;
  return (
    <>
      {custom ? <CustomFrame src={custom.src} scripts={custom.scripts} title={invite.event.title} /> : <tpl.Component view={view} />}
      {!custom && replies && token && <p className={r.foot}>{common[lang].reply.openNote(host)}</p>}
      <GuestLayer
        token={token}
        site={owner}
        lang={lang}
        owner={host}
        theme={guestTheme(tpl.id)}
        english={invite.en.on}
        replies={replies}
        contacts={contacts}
        spots={!day && invite.day.spots.length ? invite.day : null}
        chat={!!token && canStore() && !open}
        open={open}
        day={token && day ? { plan: invite.day, preview: day.preview, photos: day.photos } : null}
        wishes={wishes}
        live={live}
      />
    </>
  );
}
