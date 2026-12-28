"use client";

/* Darkroom opening: a blank sheet of photo paper in the developer tray under the red safelight. A tap rocks the tray
   and the guest's name appears on the paper, darkening as it develops. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: { for: "Bản in dành cho", hint: "Chạm để tráng ảnh", aria: "Tráng ảnh để mở thiệp" },
  en: { for: "A print for", hint: "Tap to develop", aria: "Develop the print to open" },
};
const MS = 1800;

export default function DarkroomIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("darkroom:" + view.guest.raw, MS);
  return (
    <IntroShell phase={phase} open={open} openMs={MS} label={t.aria} className={s.intro}>
      <div className={s.tray}>
        <div className={s.paper}>
          <small>{t.for}</small>
          <b>{view.guest.label}</b>
        </div>
      </div>
      <p className={s.hint}>{t.hint}</p>
    </IntroShell>
  );
}
