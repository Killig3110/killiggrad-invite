"use client";

/* Timetable opening: a folded note passed across the desk in class. Tapping unfolds it
   to reveal the handwritten "come to my graduation" message. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: {
    to: (n: string) => `Gửi ${n}`,
    psst: "Suỵt! Đừng để cô thấy 🤫",
    inside: (n: string, d: string) =>
      `Tới dự lễ tốt nghiệp của ${n} ngày ${d} nha!`,
    hint: "Chạm để mở mảnh giấy",
    aria: "Mở mảnh giấy",
  },
  en: {
    to: (n: string) => `To ${n}`,
    psst: "Psst! Don't let the teacher see 🤫",
    inside: (n: string, d: string) => `Come to ${n}'s graduation on ${d}!`,
    hint: "Tap to unfold the note",
    aria: "Unfold the note",
  },
};
const MS = 1500;

export default function TimetableIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("timetable:" + view.guest.raw, MS);
  return (
    <IntroShell
      phase={phase}
      open={open}
      openMs={MS}
      label={t.aria}
      className={s.intro}
    >
      <div className={s.desk}>
        <span className={s.pencil} />
        <span className={s.eraser} />
        <div className={s.note}>
          <div className={s.inner}>
            <p>{t.inside(view.graduate.shortName, view.date.short)}</p>
            <span>♡ {view.graduate.shortName}</span>
          </div>
          <div className={s.flapTop}>
            <div className={s.flapFace}>
              <b>{t.to(view.guest.raw)}</b>
              <small>{t.psst}</small>
            </div>
          </div>
        </div>
        <p className={s.hint}>{t.hint}</p>
      </div>
    </IntroShell>
  );
}
