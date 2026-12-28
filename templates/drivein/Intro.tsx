"use client";

/* Drive-in opening: a dark marquee at night with the guest's name in changeable letters.
   A tap switches the bulbs on one after another, then the marquee lights up. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: { now: "Đêm nay chiếu", hint: "Chạm để bật đèn", aria: "Bật đèn rạp để mở thiệp", for: "dành cho" },
  en: { now: "Now showing", hint: "Tap to switch on the lights", aria: "Switch on the lights to open", for: "for" },
};
const MS = 1500;

export default function DriveinIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("drivein:" + view.guest.raw, MS);
  return (
    <IntroShell phase={phase} open={open} openMs={MS} label={t.aria} className={s.intro}>
      <div className={s.sign}>
        <div className={s.bulbs}>
          {Array.from({ length: 12 }, (_, i) => (
            <i key={i} style={{ transitionDelay: `${i * 50}ms` }} />
          ))}
        </div>
        <small>{t.now}</small>
        <b>{view.graduate.shortName}</b>
        <small>{t.for}</small>
        <b>{view.guest.label}</b>
      </div>
      <i className={s.post} />
      <p className={s.hint}>{t.hint}</p>
    </IntroShell>
  );
}
