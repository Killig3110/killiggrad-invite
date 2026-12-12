"use client";

/* Mixtape opening: a cassette player with the guest's tape inside. Pressing PLAY spins the reels and starts the card. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: {
    side: "MẶT A",
    tape: (n: string) => `Mixtape cho ${n}`,
    from: (n: string) => `thu bởi ${n}`,
    hint: "Bấm PLAY",
    playing: "Đang phát…",
    aria: "Phát băng",
  },
  en: {
    side: "SIDE A",
    tape: (n: string) => `Mixtape for ${n}`,
    from: (n: string) => `recorded by ${n}`,
    hint: "Press PLAY",
    playing: "Now playing…",
    aria: "Play the tape",
  },
};
const MS = 1600;

export default function MixtapeIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("mixtape:" + view.guest.raw, MS);
  return (
    <IntroShell
      phase={phase}
      open={open}
      openMs={MS}
      label={t.aria}
      className={s.intro}
    >
      <div className={s.deck}>
        <div className={s.window}>
          <div className={s.tape}>
            <div className={s.label}>
              <span className={s.side}>{t.side}</span>
              <b>{t.tape(view.guest.raw)}</b>
              <small>{t.from(view.graduate.shortName)}</small>
            </div>
            <div className={s.reels}>
              <i className={s.reel} />
              <span className={s.ribbon} />
              <i className={s.reel} />
            </div>
          </div>
        </div>
        <div className={s.keys}>
          <span>◀◀</span>
          <span className={s.play}>▶ PLAY</span>
          <span>▶▶</span>
          <span>■</span>
        </div>
        <div className={s.lcd}>
          <i className={s.led} />
          <span className={s.idle}>{t.hint}</span>
          <span className={s.on}>{t.playing}</span>
        </div>
      </div>
    </IntroShell>
  );
}
