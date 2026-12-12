"use client";

/* Trailer opening: a cinema title card billing the guest. Tapping plays an old film-leader countdown 3, 2, 1
   with a sweeping hand and flicker, then the letterbox bars close into the card. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: {
    prod: (n: string) => `${n} Productions giới thiệu`,
    starring: "Với sự góp mặt đặc biệt của",
    hint: "▶  Bấm để xem trailer",
    aria: "Xem trailer",
  },
  en: {
    prod: (n: string) => `${n} Productions presents`,
    starring: "Special appearance by",
    hint: "▶  Tap to play the trailer",
    aria: "Play the trailer",
  },
};
const MS = 2500;

export default function TrailerIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("trailer:" + view.guest.raw, MS);
  return (
    <IntroShell
      phase={phase}
      open={open}
      openMs={MS}
      label={t.aria}
      className={s.intro}
    >
      <i className={`${s.bar} ${s.barTop}`} />
      <i className={`${s.bar} ${s.barBot}`} />
      <div className={s.title}>
        <small>{t.prod(view.graduate.shortName)}</small>
        <span>{t.starring}</span>
        <b>{view.guest.label}</b>
        <p className={s.hint}>{t.hint}</p>
      </div>
      <div className={s.leader} aria-hidden="true">
        <i className={s.sweep} />
        <i className={s.cross} />
        <span className={s.n3}>3</span>
        <span className={s.n2}>2</span>
        <span className={s.n1}>1</span>
      </div>
    </IntroShell>
  );
}
