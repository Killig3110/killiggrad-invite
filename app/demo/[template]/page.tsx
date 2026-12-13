/* A sample invitation in one template, with made-up content (lib/demo.ts), for the public gallery on the home page.
   ?embed=1 = thumbnail in the gallery: no opening screen, no bar. ?lang=en = in English.
   ?name= = greet the visitor by the name typed on the home page (lib/demo.ts demoGuestName). Nothing is stored, and
   the guest layer (RSVP, wishes, chat) is not shown, so the public sample writes nothing to the database. */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buildView } from "@/lib/view";
import { demoGuestName, demoInvite } from "@/lib/demo";
import { landingText, REQUEST_HASH } from "@/lib/landing";
import { isLang, type Lang } from "@/lib/i18n";
import { normalizeTemplateId, optionText, templateOptions } from "@/lib/templates-meta";
import { getTemplate } from "@/templates";
import OpenAll from "./OpenAll";
import s from "./demo.module.css";

type Props = { params: Promise<{ template: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

async function read({ params, searchParams }: Props) {
  const id = normalizeTemplateId((await params).template);
  const option = templateOptions.find((o) => o.id === id);
  if (!id || !option) notFound();
  const q = await searchParams;
  const lang: Lang = isLang(q.lang) ? q.lang : "vi";
  return { id, option, lang, embed: q.embed === "1", name: demoGuestName(q.name) };
}

export async function generateMetadata(p: Props): Promise<Metadata> {
  const { option, lang } = await read(p);
  return { title: `${optionText(option, lang).label} · ${landingText[lang].demoBadge}`, robots: { index: false, follow: false } };
}

export default async function Page(p: Props) {
  const { id, option, lang, embed, name } = await read(p);
  const tpl = getTemplate(id, "film");
  const view = buildView(name ? { prefix: lang === "en" ? "" : "bạn", name } : null, demoInvite(id), lang);
  const t = landingText[lang];
  const home = lang === "en" ? "/?lang=en#templates" : "/#templates";
  return (
    <>
      {embed && <OpenAll />}
      <tpl.Component view={view} />
      {!embed && (
        <div className={s.bar}>
          <a href={home}>← {t.allTemplates}</a>
          <span>
            {t.demoBadge}: <b>{optionText(option, lang).label}</b>
          </span>
          <a className={s.go} href={`/${lang === "en" ? "?lang=en" : ""}#${REQUEST_HASH}`}>
            {t.request}
          </a>
        </div>
      )}
    </>
  );
}
