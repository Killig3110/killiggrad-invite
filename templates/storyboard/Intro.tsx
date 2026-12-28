"use client";

/* Storyboard opening: a sketchbook cover with the guest's name written in marker.
   A tap flips the cover up like a page and the storyboard shows. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: { label: "Kịch bản phân cảnh", cast: "Vai khách mời:", hint: "Chạm để lật trang", aria: "Lật sổ để mở thiệp" },
  en: { label: "Storyboard", cast: "Guest role:", hint: "Tap to flip the page", aria: "Flip the sketchbook to open" },
};
const MS = 1300;

export default function StoryboardIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("storyboard:" + view.guest.raw, MS);
  return (
    <IntroShell phase={phase} open={open} openMs={MS} label={t.aria} className={s.intro}>
      <div className={s.book}>
        <div className={s.rings}>
          {Array.from({ length: 9 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
        <div className={s.cover}>
          <small>{t.label}</small>
          <b>{view.graduate.shortName}</b>
          <span>
            {t.cast} <mark>{view.guest.label}</mark>
          </span>
        </div>
      </div>
      <p className={s.hint}>{t.hint}</p>
    </IntroShell>
  );
}
