"use client";

/* Wax seal opening: a heavy envelope addressed by hand to the guest, closed with a red wax seal.
   A tap cracks the seal in two, the flap lifts and the letter slides out. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: { to: "Kính gửi", hint: "Chạm để bẻ dấu sáp", aria: "Bẻ dấu sáp để mở thư" },
  en: { to: "To", hint: "Tap to break the seal", aria: "Break the seal to open" },
};
const MS = 1400;

export default function WaxsealIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("waxseal:" + view.guest.raw, MS);
  return (
    <IntroShell phase={phase} open={open} openMs={MS} label={t.aria} className={s.intro}>
      <div className={s.env}>
        <i className={s.flap} />
        <p className={s.addr}>
          <small>{t.to}</small>
          <b>{view.guest.label}</b>
        </p>
        <span className={s.seal}>
          <i className={s.l}>{view.initials}</i>
          <i className={s.r} aria-hidden>
            {view.initials}
          </i>
        </span>
      </div>
      <p className={s.hint}>{t.hint}</p>
    </IntroShell>
  );
}
