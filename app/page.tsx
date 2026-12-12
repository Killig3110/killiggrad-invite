import type { Metadata } from "next";
import { Suspense } from "react";
import { capitalize, type Invite } from "@/lib/invite";
import { getInvite } from "@/lib/content";
import { guestFromParams, guestLabel, guestCall, encodeGuest, clean } from "@/lib/guest";
import { buildView } from "@/lib/view";
import { getTemplate } from "@/templates";
import TemplateSwitcher from "./TemplateSwitcher";

type Params = Record<string, string | string[] | undefined>;
type Props = { searchParams: Promise<Params> };

/** Template: ?m= (template switcher) or legacy ?mau= > template stored in the guest's link > default template */
function pickTemplate(invite: Invite, p: Params, guestTemplate?: string) {
  const one = (v: string | string[] | undefined) => clean(Array.isArray(v) ? v[0] : v);
  const chosen = one(p.m) || one(p.mau);
  return getTemplate(chosen || guestTemplate, invite.template);
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const [p, invite] = await Promise.all([searchParams, getInvite()]);
  const guest = guestFromParams(p);
  const g = invite.graduate;
  const label = guestLabel(guest);
  const tpl = pickTemplate(invite, p, guest?.template);
  const title = label ? `Thư mời ${label} · Tốt nghiệp ${g.shortName} 🎓` : `Thư mời tốt nghiệp · ${g.shortName} 🎓`;
  const description = label
    ? `${capitalize(label)} ơi, ${g.shortName} mời ${guestCall(guest, invite.fallbackGuest)} đến chung vui ngày tốt nghiệp. Mở thư nhé!`
    : `${g.shortName} mời bạn đến chung vui ngày tốt nghiệp. Mở thư nhé!`;
  const q = new URLSearchParams({ t: tpl.id });
  if (guest) q.set("to", encodeGuest(guest.prefix, guest.name));
  const image = `/og?${q}`;
  return {
    title,
    description,
    openGraph: { type: "website", title, description, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function Page({ searchParams }: Props) {
  const [p, invite] = await Promise.all([searchParams, getInvite()]);
  const guest = guestFromParams(p);
  const tpl = pickTemplate(invite, p, guest?.template);
  const view = buildView(guest, invite);
  return (
    <>
      <tpl.Component view={view} />
      <Suspense>
        <TemplateSwitcher current={tpl.id} />
      </Suspense>
    </>
  );
}
