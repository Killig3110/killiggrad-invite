"use client";

/* Stamp album opening: one large stamp issued in the guest's name, under a magnifying glass that drifts over it.
   A tap lands the postmark on it with a thump and the album opens. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: { issue: "Tem phát hành riêng cho", hint: "Chạm để đóng dấu", aria: "Đóng dấu bưu điện để mở thiệp" },
  en: { issue: "Stamp issued for", hint: "Tap to postmark it", aria: "Postmark the stamp to open" },
};
const MS = 1300;

export default function StampsIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("stamps:" + view.guest.raw, MS);
  const d = view.date;
  return (
    <IntroShell phase={phase} open={open} openMs={MS} label={t.aria} className={s.intro}>
      <div className={s.stamp}>
        <div className={s.face}>
          <small>{t.issue}</small>
          <b>{view.guest.label}</b>
          <span>{d.year}</span>
        </div>
        <i className={s.mark}>
          {d.day}.{d.month}.{d.year}
        </i>
      </div>
      <i className={s.lens} />
      <p className={s.hint}>{t.hint}</p>
    </IntroShell>
  );
}
