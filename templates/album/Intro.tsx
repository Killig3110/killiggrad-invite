"use client";

/* Photo album opening: a closed leather album with a gold-stamped label holding the guest's name, tied with a ribbon.
   A tap slips the ribbon off and the cover swings open. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: { title: "Album kỷ niệm", for: "Gửi", hint: "Chạm để mở album", aria: "Mở album để xem thiệp" },
  en: { title: "Memory album", for: "For", hint: "Tap to open the album", aria: "Open the album" },
};
const MS = 1400;

export default function AlbumIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("album:" + view.guest.raw, MS);
  return (
    <IntroShell phase={phase} open={open} openMs={MS} label={t.aria} className={s.intro}>
      <div className={s.book}>
        <div className={s.inside}>
          <span>{view.graduate.shortName}</span>
        </div>
        <div className={s.cover}>
          <small>{t.title}</small>
          <b>{view.graduate.shortName}</b>
          <div className={s.label}>
            {t.for} <em>{view.guest.label}</em>
          </div>
          <i className={s.ribbon} />
        </div>
      </div>
      <p className={s.hint}>{t.hint}</p>
    </IntroShell>
  );
}
