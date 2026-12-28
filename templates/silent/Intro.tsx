"use client";

/* Silent film opening: the countdown leader at the head of a reel, a sweeping hand over a big number,
   with the guest's name on the title card below. A tap runs 3, 2, 1 and the picture starts. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: { for: "Suất chiếu dành cho", hint: "Chạm để chiếu phim", aria: "Chiếu phim để mở thiệp" },
  en: { for: "A screening for", hint: "Tap to roll the film", aria: "Roll the film to open" },
};
const MS = 1600;

export default function SilentIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("silent:" + view.guest.raw, MS);
  return (
    <IntroShell phase={phase} open={open} openMs={MS} label={t.aria} className={s.intro}>
      <div className={s.leader}>
        <i className={s.sweep} />
        <b className={s.n5}>5</b>
        <b className={s.n3}>3</b>
        <b className={s.n2}>2</b>
        <b className={s.n1}>1</b>
      </div>
      <div className={s.card}>
        <small>{t.for}</small>
        <b>{view.guest.label}</b>
      </div>
      <p className={s.hint}>{t.hint}</p>
    </IntroShell>
  );
}
