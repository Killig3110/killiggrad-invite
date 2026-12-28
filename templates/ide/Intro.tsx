"use client";

/* Code editor opening: a terminal with a prompt. A tap runs the build: progress lines scroll, a bar fills and
   "compiled for <guest>" prints before the editor opens. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: { hint: "Chạm để chạy", aria: "Chạy lệnh để mở thiệp", done: (n: string) => `✓ Đã biên dịch riêng cho ${n}` },
  en: { hint: "Tap to run", aria: "Run the command to open", done: (n: string) => `✓ Compiled for ${n}` },
};
const MS = 1700;

export default function IdeIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("ide:" + view.guest.raw, MS);
  return (
    <IntroShell phase={phase} open={open} openMs={MS} label={t.aria} className={s.intro}>
      <div className={s.win}>
        <div className={s.dots}>
          <i />
          <i />
          <i />
        </div>
        <pre className={s.out}>
          <span>
            <b>~/graduation</b> $ npm run invite<span className={s.caret} />
          </span>
          <span className={s.l1}>› resolving four-years.lock</span>
          <span className={s.l2}>› bundling memories (2048 modules)</span>
          <span className={s.l3}>
            <i className={s.prog} />
          </span>
          <span className={s.l4}>{t.done(view.guest.label)}</span>
        </pre>
      </div>
      <p className={s.hint}>{t.hint} ▸</p>
    </IntroShell>
  );
}
