"use client";

/* Retro computer opening: a CRT boot screen counting memory, then a login prompt with the guest's name filled in.
   A tap "logs in": the screen collapses to a line like an old monitor and the desktop appears. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: { mem: "Kiểm tra bộ nhớ… 640K OK", load: "Đang nạp KỶ NIỆM.SYS", user: "Người dùng", hint: "Chạm để đăng nhập", aria: "Đăng nhập để mở thiệp" },
  en: { mem: "Memory test… 640K OK", load: "Loading MEMORIES.SYS", user: "User", hint: "Tap to log in", aria: "Log in to open" },
};
const MS = 1200;

export default function RetroosIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("retroos:" + view.guest.raw, MS);
  return (
    <IntroShell phase={phase} open={open} openMs={MS} label={t.aria} className={s.intro}>
      <div className={s.crt}>
        <pre className={s.boot}>
          <span>GRAD-OS v{view.date.year}</span>
          <span>{t.mem}</span>
          <span>{t.load}</span>
          <span className={s.login}>
            {t.user}: {view.guest.label}
            <i className={s.caret} />
          </span>
        </pre>
      </div>
      <p className={s.hint}>{t.hint}</p>
    </IntroShell>
  );
}
