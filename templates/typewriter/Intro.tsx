"use client";

/* Typewriter opening: a sheet in the typewriter, the guest's name being typed letter by letter.
   A tap rings the bell and pulls the sheet out. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: { dear: "Thân gửi", hint: "Chạm để rút thư ra", aria: "Rút thư ra để mở thiệp" },
  en: { dear: "Dear", hint: "Tap to pull the letter out", aria: "Pull the letter out to open" },
};
const MS = 1300;

export default function TypewriterIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("typewriter:" + view.guest.raw, MS);
  const line = `${t.dear} ${view.guest.label},`;
  return (
    <IntroShell phase={phase} open={open} openMs={MS} label={t.aria} className={s.intro}>
      <div className={s.machine}>
        <div className={s.paper}>
          <p style={{ ["--n" as string]: line.length }}>{line}</p>
        </div>
        <div className={s.body}>
          <div className={s.keys}>
            {Array.from({ length: 30 }, (_, i) => (
              <i key={i} />
            ))}
          </div>
        </div>
      </div>
      <p className={s.hint}>{t.hint}</p>
    </IntroShell>
  );
}
