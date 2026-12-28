"use client";

/* Vinyl opening: a turntable with the guest's name on the record label. A tap drops the tonearm,
   the record spins up and the card fades in. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: { side: "Mặt A", hint: "Chạm để đặt kim", aria: "Phát đĩa để mở thiệp", feat: "dành tặng" },
  en: { side: "Side A", hint: "Tap to drop the needle", aria: "Play the record to open", feat: "dedicated to" },
};
const MS = 1500;

export default function VinylIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("vinyl:" + view.guest.raw, MS);
  return (
    <IntroShell phase={phase} open={open} openMs={MS} label={t.aria} className={s.intro}>
      <div className={s.deck}>
        <div className={s.disc}>
          <div className={s.label}>
            <small>{t.side}</small>
            <b>{view.graduate.shortName}</b>
            <small>{t.feat}</small>
            <b>{view.guest.label}</b>
          </div>
        </div>
        <i className={s.arm} />
      </div>
      <p className={s.hint}>{t.hint}</p>
    </IntroShell>
  );
}
