"use client";

/* Award night opening: a gold-edged envelope held under a spotlight, "And the guest of honour is...".
   A tap tears it open and the card inside rises with the guest's name. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: { and: "Và khách mời danh dự là…", hint: "Chạm để mở phong bì", aria: "Mở phong bì để xem thiệp" },
  en: { and: "And the guest of honour is…", hint: "Tap to open the envelope", aria: "Open the envelope" },
};
const MS = 1500;

export default function AwardIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("award:" + view.guest.raw, MS);
  return (
    <IntroShell phase={phase} open={open} openMs={MS} label={t.aria} className={s.intro}>
      <p className={s.and}>{t.and}</p>
      <div className={s.env}>
        <div className={s.inner}>
          <b>{view.guest.label}</b>
        </div>
        <i className={s.front} />
      </div>
      <p className={s.hint}>{t.hint}</p>
    </IntroShell>
  );
}
