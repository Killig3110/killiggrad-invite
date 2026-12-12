"use client";

/* Neon opening: a dark brick wall with an unlit neon sign spelling the guest's name. Tapping flips the switch,
   the tubes buzz and flicker to life in pink and cyan, then the street lights up into the card. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: {
    top: "Tối nay mở cửa cho",
    bottom: (y: string) => `Lễ tốt nghiệp · ${y}`,
    hint: "Bật đèn lên",
    aria: "Bật bảng neon",
  },
  en: {
    top: "Tonight we're open for",
    bottom: (y: string) => `Graduation · ${y}`,
    hint: "Flip the switch",
    aria: "Turn on the neon sign",
  },
};
const MS = 1700;

export default function NeonIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("neon:" + view.guest.raw, MS);
  return (
    <IntroShell
      phase={phase}
      open={open}
      openMs={MS}
      label={t.aria}
      className={s.intro}
    >
      <div className={s.sign}>
        <span className={s.top}>{t.top}</span>
        <b className={s.name}>{view.guest.label}</b>
        <span className={s.bottom}>{t.bottom(view.date.year)}</span>
      </div>
      <div className={s.switchRow}>
        <span className={s.plate}>
          <i className={s.toggle} />
        </span>
        <p>{t.hint}</p>
      </div>
    </IntroShell>
  );
}
