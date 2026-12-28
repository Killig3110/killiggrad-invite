"use client";

/* Circuit board opening: a dark board with a power switch labelled with the guest's name.
   A tap flips the switch: current runs along the traces, the LEDs light and the board comes up. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: { hint: "Chạm để cấp nguồn", aria: "Bật nguồn để mở thiệp", for: "Dành cho" },
  en: { hint: "Tap to power on", aria: "Power on to open", for: "For" },
};
const MS = 1400;

export default function CircuitIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("circuit:" + view.guest.raw, MS);
  return (
    <IntroShell phase={phase} open={open} openMs={MS} label={t.aria} className={s.intro}>
      <div className={s.board}>
        <svg viewBox="0 0 300 200" aria-hidden>
          <path d="M150 100 H40 V20" />
          <path d="M150 100 H260 V180" />
          <path d="M150 100 V180 H60" />
          <path d="M150 100 V20 H240" />
        </svg>
        <div className={s.sw}>
          <i />
        </div>
        <span className={`${s.led} ${s.a}`} />
        <span className={`${s.led} ${s.b}`} />
        <span className={`${s.led} ${s.c}`} />
        <span className={`${s.led} ${s.d}`} />
      </div>
      <p className={s.label}>
        {t.for} <b>{view.guest.label}</b>
      </p>
      <p className={s.hint}>{t.hint}</p>
    </IntroShell>
  );
}
