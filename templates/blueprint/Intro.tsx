"use client";

/* Blueprint opening: a rolled-up drawing tied with the guest's name on its tag. A tap unrolls it and the outline
   of the sheet draws itself line by line. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: { sheet: "Bản vẽ số", for: "Cấp cho", hint: "Chạm để trải bản vẽ", aria: "Trải bản vẽ để mở thiệp" },
  en: { sheet: "Drawing no.", for: "Issued to", hint: "Tap to unroll", aria: "Unroll the drawing to open" },
};
const MS = 1400;

export default function BlueprintIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("blueprint:" + view.guest.raw, MS);
  return (
    <IntroShell phase={phase} open={open} openMs={MS} label={t.aria} className={s.intro}>
      <div className={s.sheet}>
        <svg viewBox="0 0 300 200" aria-hidden>
          <rect x="10" y="10" width="280" height="180" />
          <line x1="10" y1="140" x2="290" y2="140" />
          <line x1="180" y1="140" x2="180" y2="190" />
          <circle cx="95" cy="75" r="40" />
          <line x1="40" y1="75" x2="150" y2="75" />
          <line x1="95" y1="25" x2="95" y2="125" />
        </svg>
        <div className={s.tag}>
          <small>
            {t.sheet} {view.guest.number} · {t.for}
          </small>
          <b>{view.guest.label}</b>
        </div>
      </div>
      <p className={s.hint}>{t.hint}</p>
    </IntroShell>
  );
}
