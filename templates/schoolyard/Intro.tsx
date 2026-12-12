"use client";

/* Schoolyard opening: the school gate under a flame tree, closed. Tapping rings the school bell,
   the two gate wings swing open onto a sunny yard and flame-tree petals blow through. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: {
    sign: "LỄ TỐT NGHIỆP",
    hi: (n: string) => `${n} ơi, vô trường thôi!`,
    hint: "Chạm để mở cổng",
    aria: "Mở cổng trường",
  },
  en: {
    sign: "GRADUATION DAY",
    hi: (n: string) => `${n}, come on in!`,
    hint: "Tap to open the gate",
    aria: "Open the school gate",
  },
};
const MS = 1700;

export default function SchoolyardIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("schoolyard:" + view.guest.raw, MS);
  return (
    <IntroShell
      phase={phase}
      open={open}
      openMs={MS}
      label={t.aria}
      className={s.intro}
    >
      <div className={s.sun} />
      <div className={s.tree}>
        {Array.from({ length: 14 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <div className={s.scene}>
        <div className={s.sign}>
          <span className={s.bell}>🔔</span>
          {t.sign} {view.date.year}
        </div>
        <div className={s.gate}>
          <div className={`${s.wing} ${s.left}`} />
          <div className={`${s.wing} ${s.right}`} />
        </div>
        <p className={s.yard}>{t.hi(view.guest.label)}</p>
      </div>
      <p className={s.hint}>{t.hint}</p>
      <div className={s.petals}>
        {Array.from({ length: 12 }, (_, i) => (
          <i
            key={i}
            style={{
              left: `${(i * 37) % 100}%`,
              animationDelay: `${(i % 6) * 0.12}s`,
            }}
          />
        ))}
      </div>
    </IntroShell>
  );
}
