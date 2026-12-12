import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { capitalize, type Invite } from "@/lib/invite";
import { getInvite } from "@/lib/content";
import { guestLabel, guestCall, guestNameEn, clean, type Guest } from "@/lib/guest";
import { guestFromParams } from "@/lib/guest-link";
import { canStore, getRsvp, listMessages } from "@/lib/store";
import { buildView } from "@/lib/view";
import { common, LANG_COOKIE, pickLang, type Lang } from "@/lib/i18n";
import { getTemplate } from "@/templates";
import TemplateSwitcher from "./TemplateSwitcher";
import ReplySheet, { type ShownMessage } from "./ReplySheet";
import r from "./reply.module.css";
import LanguageSwitcher from "./LanguageSwitcher";
import s from "./switcher.module.css";

type Params = Record<string, string | string[] | undefined>;
type Props = { searchParams: Promise<Params> };

const one = (v: string | string[] | undefined) => clean(Array.isArray(v) ? v[0] : v);

/** Template: ?m= (template switcher) or legacy ?mau= > template stored in the guest's link > default template */
function pickTemplate(invite: Invite, p: Params, guestTemplate?: string) {
  const chosen = one(p.m) || one(p.mau);
  return getTemplate(chosen || guestTemplate, invite.template);
}

/** Language: ?lang= > the switch's cookie > language stored in the guest's link > Vietnamese */
async function pickPageLang(p: Params, guest: Guest | null) {
  const jar = await cookies();
  return pickLang(one(p.lang), jar.get(LANG_COOKIE)?.value, guest?.lang);
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const [p, invite] = await Promise.all([searchParams, getInvite()]);
  const guest = guestFromParams(p);
  const lang = await pickPageLang(p, guest);
  const m = common[lang].meta;
  const g = invite.graduate;
  const label = lang === "en" ? guestNameEn(guest) : guestLabel(guest);
  const tpl = pickTemplate(invite, p, guest?.template);
  const title = label ? m.titleGuest(label, g.shortName) : m.title(g.shortName);
  const description = label ? m.descGuest(capitalize(label), g.shortName, guestCall(guest, invite.fallbackGuest)) : m.desc(g.shortName);
  const q = new URLSearchParams({ t: tpl.id });
  // The preview image reuses the guest's signed token; an invalid token gets the generic greeting
  const to = (Array.isArray(p.to) ? p.to[0] : p.to) ?? "";
  if (guest && to) q.set("to", to);
  if (lang !== "vi") q.set("lang", lang);
  const image = `/og?${q}`;
  return {
    title,
    description,
    openGraph: { type: "website", locale: lang === "en" ? "en_GB" : "vi_VN", title, description, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

/** RSVP and guestbook data for a signed guest link; null when replies aren't available */
async function loadReplies(guestId: string | undefined, lang: Lang) {
  if (!guestId || !canStore()) return null;
  try {
    const [rsvp, approved, mine] = await Promise.all([getRsvp(guestId), listMessages({ approvedOnly: true }), listMessages({ guestId })]);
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

export default async function Page({ searchParams }: Props) {
  const [p, invite] = await Promise.all([searchParams, getInvite()]);
  const guest = guestFromParams(p);
  const lang = await pickPageLang(p, guest);
  const tpl = pickTemplate(invite, p, guest?.template);
  const view = buildView(guest, invite, lang);
  const guestId = guest && "id" in guest ? guest.id : undefined;
  const replies = await loadReplies(guestId, lang);
  const token = (Array.isArray(p.to) ? p.to[0] : p.to) ?? "";
  const owner = invite.graduate.shortName;
  return (
    <>
      <tpl.Component view={view} />
      {replies && token && <p className={r.foot}>{common[lang].reply.openNote(owner)}</p>}
      <div className={s.tools}>
        {replies && token && (
          <ReplySheet token={token} lang={lang} owner={owner} rsvp={replies.rsvp} messages={replies.messages} pending={replies.pending} />
        )}
        <Suspense>
          <LanguageSwitcher current={lang} />
          <TemplateSwitcher current={tpl.id} lang={lang} />
        </Suspense>
      </div>
    </>
  );
}
