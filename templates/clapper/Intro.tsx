"use client";

/* Film set opening: a clapperboard with the guest's name chalked on it, sticks open.
   A tap snaps the sticks shut ("Action!") and the card fades in. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: { cast: "Khách mời", scene: "Cảnh cuối · Lần 1", hint: "Chạm để bấm máy", aria: "Đập bảng để mở thiệp", action: "Diễn!" },
  en: { cast: "Guest star", scene: "Final scene · Take 1", hint: "Tap for action", aria: "Clap the board to open", action: "Action!" },
};
const MS = 1200;

export default function ClapperIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("clapper:" + view.guest.raw, MS);
  return (
    <IntroShell phase={phase} open={open} openMs={MS} label={t.aria} className={s.intro}>
      <div className={s.board}>
        <div className={s.top} />
        <div className={s.slate}>
          <small>{t.cast}</small>
          <b>{view.guest.label}</b>
          <span>{t.scene}</span>
        </div>
      </div>
      <p className={s.hint}>{t.hint}</p>
      <p className={s.action}>{t.action}</p>
    </IntroShell>
  );
}
