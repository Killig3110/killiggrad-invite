"use client";

/* Chat opening: a phone lock screen with the time and a new-message notification from the graduate addressed to the
   guest. A tap on the notification slides it up and opens the conversation. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: { now: "bây giờ", msg: (n: string, me: string) => `${n} ơi, ${me} có chuyện vui muốn kể nè 🎓`, hint: "Chạm vào thông báo để xem", aria: "Mở tin nhắn để xem thiệp" },
  en: { now: "now", msg: (n: string, _me: string) => `${n}, I've got some good news 🎓`, hint: "Tap the notification", aria: "Open the message" },
};
const MS = 1100;

export default function ChatIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("chat:" + view.guest.raw, MS);
  return (
    <IntroShell phase={phase} open={open} openMs={MS} label={t.aria} className={s.intro}>
      <p className={s.clock}>
        {view.date.time}
        <small>
          {view.date.weekday}, {view.date.short}
        </small>
      </p>
      <div className={s.note}>
        <span className={s.icon}>{view.initials}</span>
        <div>
          <p>
            <b>{view.graduate.shortName}</b>
            <small>{t.now}</small>
          </p>
          <span>{t.msg(view.guest.label, view.graduate.selfPronoun)}</span>
        </div>
      </div>
      <p className={s.hint}>{t.hint}</p>
    </IntroShell>
  );
}
