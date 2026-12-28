"use client";

/* 8-bit opening: a title screen with a blinking PRESS START and the player name (the guest) entered below.
   A tap flashes the screen and the level loads. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: { game: "Hành trình tốt nghiệp", p1: "Người chơi 2", start: "Nhấn để bắt đầu", aria: "Bắt đầu game để mở thiệp" },
  en: { game: "Graduation Quest", p1: "Player 2", start: "Press start", aria: "Press start to open" },
};
const MS = 1100;

export default function PixelIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("pixel:" + view.guest.raw, MS);
  return (
    <IntroShell phase={phase} open={open} openMs={MS} label={t.aria} className={s.intro}>
      <div className={s.title}>
        <b>{t.game}</b>
        <small>{view.graduate.shortName}</small>
      </div>
      <p className={s.player}>
        {t.p1}: <span>{view.guest.label}</span>
      </p>
      <p className={s.start}>▶ {t.start}</p>
      <i className={s.flash} />
    </IntroShell>
  );
}
