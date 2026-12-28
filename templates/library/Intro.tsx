"use client";

/* Library opening: a wooden card-catalogue drawer with a brass label holding the guest's name.
   A tap pulls the drawer out and the card rises. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: { hint: "Chạm để kéo ngăn tủ", aria: "Kéo ngăn tủ mục lục để mở thiệp", card: (n: string) => `Lễ tốt nghiệp của ${n}` },
  en: { hint: "Tap to pull the drawer", aria: "Pull the catalogue drawer to open", card: (n: string) => `The graduation of ${n}` },
};
const MS = 1400;

export default function LibraryIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("library:" + view.guest.raw, MS);
  return (
    <IntroShell phase={phase} open={open} openMs={MS} label={t.aria} className={s.intro}>
      <div className={s.cabinet}>
        <div className={s.card}>
          <small>{view.guest.number}</small>
          <b>{t.card(view.graduate.shortName)}</b>
        </div>
        <div className={s.drawer}>
          <span className={s.plate}>{view.guest.label}</span>
          <i className={s.knob} />
        </div>
      </div>
      <p className={s.hint}>{t.hint}</p>
    </IntroShell>
  );
}
