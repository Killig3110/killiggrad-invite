"use client";

/* Diary opening: a closed notebook with washi tape and a name label. Tapping flips the cover open onto the grid page. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: {
    book: (n: string) => `Nhật ký của ${n}`,
    to: "Gửi riêng",
    hint: "Chạm để lật trang",
    aria: "Mở cuốn nhật ký",
    page: "Trang 1: hôm nay tui tốt nghiệp!",
  },
  en: {
    book: (n: string) => `${n}'s diary`,
    to: "Just for",
    hint: "Tap to turn the page",
    aria: "Open the diary",
    page: "Page 1: today I graduate!",
  },
};
const MS = 1300;

export default function DiaryIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("diary:" + view.guest.raw, MS);
  return (
    <IntroShell
      phase={phase}
      open={open}
      openMs={MS}
      label={t.aria}
      className={s.intro}
    >
      <div className={s.book}>
        <div className={s.page}>
          <p>{t.page}</p>
          <span className={s.heart}>♥</span>
        </div>
        <div className={s.cover}>
          <div className={s.front}>
            <i className={s.tape} />
            <i className={s.tape2} />
            <div className={s.label}>
              <small>{t.book(view.graduate.shortName)}</small>
              <span>{t.to}</span>
              <b>{view.guest.raw}</b>
            </div>
            <span className={s.sticker}>★</span>
            <span className={s.year}>{view.date.year}</span>
          </div>
          <div className={s.back} />
        </div>
        <div className={s.rings}>
          {Array.from({ length: 9 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
      </div>
      <p className={s.hint}>{t.hint}</p>
    </IntroShell>
  );
}
