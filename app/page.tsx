import type { Metadata } from "next";
import { Suspense } from "react";
import { capitalize, type Invite } from "@/lib/invite";
import { getInvite } from "@/lib/content";
import { guestLabel, guestCall, clean } from "@/lib/guest";
import { guestFromParams } from "@/lib/guest-link";
import { buildView } from "@/lib/view";
import { getTemplate } from "@/templates";
import TemplateSwitcher from "./TemplateSwitcher";

type Params = Record<string, string | string[] | undefined>;
type Props = { searchParams: Promise<Params> };

/** Mẫu thiệp: ?mau= hoặc ?m= (nút đổi mẫu) > mẫu gắn trong link của khách > mẫu mặc định */
function pickTemplate(invite: Invite, p: Params, guestTemplate?: string) {
  const one = (v: string | string[] | undefined) => clean(Array.isArray(v) ? v[0] : v);
  const mau = one(p.mau) || one(p.m);
  return getTemplate(mau || guestTemplate, invite.template);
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
  // Ảnh xem trước dùng lại đúng mã có chữ ký của khách; mã sai thì ảnh hiện lời chào chung
  const to = Array.isArray(p.to) ? p.to[0] : p.to;
  if (guest && to) q.set("to", to);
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
