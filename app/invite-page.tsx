/* The invite page, shared by "/" (the main admin's invite) and "/<username>" (a friend's invite, app/[user]/page.tsx).
   owner = whose invite it is (lib/owner.ts): their content, and only guest links signed for that invite. */
import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { capitalize, type Invite } from "@/lib/invite";
import { getInvite } from "@/lib/content";
import { guestLabel, guestCall, guestNameEn, clean, type Guest } from "@/lib/guest";
import { guestFromParams } from "@/lib/guest-link";
import { canStore, getRsvp, listCheckins, listMessages } from "@/lib/store";
import { contactLinks } from "@/lib/contact";
import { checkinOpen } from "@/lib/checkin";
import { isOwner } from "@/lib/auth";
import { MAIN_OWNER } from "@/lib/owner";
import { buildView } from "@/lib/view";
import { common, LANG_COOKIE, pickLang, type Lang } from "@/lib/i18n";
import { getTemplate } from "@/templates";
import { gapsFor } from "@/lib/requirements";
import { normalizeTemplateId } from "@/lib/templates-meta";
import ReplySheet, { type Replies, type ShownMessage } from "./ReplySheet";
import DayHub from "./DayHub";
import r from "./reply.module.css";
import LanguageSwitcher from "./LanguageSwitcher";
import s from "./switcher.module.css";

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

/** Language: ?lang= > the switch's cookie > language stored in the guest's link > Vietnamese */
async function pickPageLang(p: Params, guest: Guest | null) {
  const jar = await cookies();
  return pickLang(one(p.lang), jar.get(LANG_COOKIE)?.value, guest?.lang);
}

export async function inviteMetadata(owner: string, p: Params): Promise<Metadata> {
  const invite = await getInvite(owner);
  const guest = guestFromParams(p, owner);
  const lang = await pickPageLang(p, guest);
  const m = common[lang].meta;
  const g = invite.graduate;
  const label = lang === "en" ? guestNameEn(guest) : guestLabel(guest);
  const tpl = await pickTemplate(owner, invite, p, guest?.template);
  const title = label ? m.titleGuest(label, g.shortName) : m.title(g.shortName);
  const description = label ? m.descGuest(capitalize(label), g.shortName, guestCall(guest, invite.fallbackGuest)) : m.desc(g.shortName);
  const q = new URLSearchParams({ t: tpl.id });
  // The preview image reuses the guest's signed token; an invalid token gets the generic greeting
  const to = (Array.isArray(p.to) ? p.to[0] : p.to) ?? "";
  if (guest && to) q.set("to", to);
  if (lang !== "vi") q.set("lang", lang);
  if (owner !== MAIN_OWNER) q.set("u", owner);
  const image = `/og?${q}`;
  return {
    title,
    description,
    openGraph: { type: "website", locale: lang === "en" ? "en_GB" : "vi_VN", title, description, images: [{ url: image, width: 1200, height: 630 }] },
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

/** RSVP and guestbook data for a signed guest link; null when replies aren't available */
async function loadReplies(owner: string, guestId: string | undefined, lang: Lang): Promise<Replies | null> {
  if (!guestId || !canStore()) return null;
  try {
    const [rsvp, approved, mine] = await Promise.all([getRsvp(guestId), listMessages(owner, { approvedOnly: true }), listMessages(owner, { guestId })]);
    const messages: ShownMessage[] = approved.slice(0, 100).map((m) => ({
      id: m.id,
      who: lang === "en" ? guestNameEn({ prefix: m.prefix, name: m.name }) : guestLabel({ prefix: m.prefix, name: m.name }),
      body: m.body,
      at: m.created_at,
    }));
    return { rsvp: rsvp && { attending: rsvp.attending, companions: rsvp.companions }, messages, pending: mine.filter((m) => !m.approved).length };
  } catch {
    return null; // storage down: the invite still shows, without the reply button
  }
}

export async function InvitePage({ owner, p }: { owner: string; p: Params }) {
  const invite = await getInvite(owner);
  const guest = guestFromParams(p, owner);
  const lang = await pickPageLang(p, guest);
  const tpl = await pickTemplate(owner, invite, p, guest?.template);
  const view = buildView(guest, invite, lang, owner);
  const guestId = guest && "id" in guest ? guest.id : undefined;
  const [replies, day] = await Promise.all([loadReplies(owner, guestId, lang), loadDay(owner, guestId, invite.event.start)]);
  const contacts = guestId ? contactLinks(invite.contacts) : [];
  const token = (Array.isArray(p.to) ? p.to[0] : p.to) ?? "";
  const host = invite.graduate.shortName;
  return (
    <>
      <tpl.Component view={view} />
      {replies && token && <p className={r.foot}>{common[lang].reply.openNote(host)}</p>}
      <div className={s.tools}>
        {guestId && token && day && <DayHub token={token} site={owner} lang={lang} owner={host} plan={invite.day} preview={day.preview} photos={day.photos} />}
        {guestId && token && (
          <ReplySheet
            token={token}
            site={owner}
            lang={lang}
            owner={host}
            replies={replies}
            contacts={contacts}
            spots={!day && invite.day.spots.length ? invite.day : null}
            chat={canStore()}
          />
        )}
        <Suspense>
          <LanguageSwitcher current={lang} />
        </Suspense>
      </div>
    </>
  );
}
