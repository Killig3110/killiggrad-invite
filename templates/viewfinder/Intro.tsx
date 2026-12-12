"use client";

/* Viewfinder opening: the camera screen is out of focus on the guest's name. Pressing the shutter
   locks focus (brackets turn green), the aperture blades snap shut with a white flash, and the card appears. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: {
    subject: "Chủ thể",
    hint: "Nhấn nút chụp",
    aria: "Chụp ảnh để mở thiệp",
    grad: (n: string) => `Buổi chụp tốt nghiệp của ${n}`,
  },
  en: {
    subject: "Subject",
    hint: "Press the shutter",
    aria: "Take the shot to open",
    grad: (n: string) => `${n}'s graduation shoot`,
  },
};
const MS = 1500;

export default function ViewfinderIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("viewfinder:" + view.guest.raw, MS);
  return (
    <IntroShell
      phase={phase}
      open={open}
      openMs={MS}
      label={t.aria}
      className={s.intro}
    >
      <div className={s.lcd}>
        <div className={s.hud}>
          <span>
            <i className={s.rec} /> REC
          </span>
          <span>ISO 400 · f/1.8 · 1/250</span>
        </div>
        <div className={s.frame}>
          <small>{t.subject}</small>
          <b>{view.guest.label}</b>
          <span>{t.grad(view.graduate.shortName)}</span>
          <i className={`${s.br} ${s.tl}`} />
          <i className={`${s.br} ${s.tr}`} />
          <i className={`${s.br} ${s.bl}`} />
          <i className={`${s.br} ${s.brr}`} />
        </div>
        <div className={s.hud}>
          <span>AF-S</span>
          <span>[ 24 ]</span>
        </div>
        <div className={s.iris} />
        <div className={s.flash} />
      </div>
      <div className={s.shutterRow}>
        <span className={s.shutter} />
        <p>{t.hint}</p>
      </div>
    </IntroShell>
  );
}
