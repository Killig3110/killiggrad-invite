"use client";

/* Telegram opening: a telegram envelope marked URGENT; the guest's name is printed on a strip of ticker tape.
   A tap tears the envelope open and the card slides out. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: { brand: "ĐIỆN TÍN", urgent: "KHẨN", to: "Người nhận", hint: "Chạm để mở điện", aria: "Mở điện tín", from: (n: string) => `Từ: ${n}` },
  en: { brand: "TELEGRAM", urgent: "URGENT", to: "Addressee", hint: "Tap to open", aria: "Open the telegram", from: (n: string) => `From: ${n}` },
};
const MS = 1400;

export default function TelegramIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("telegram:" + view.guest.raw, MS);
  return (
    <IntroShell phase={phase} open={open} openMs={MS} label={t.aria} className={s.intro}>
      <div className={s.env}>
        <div className={s.flap} />
        <b className={s.brand}>{t.brand}</b>
        <span className={s.urgent}>{t.urgent}</span>
        <small>{t.to}</small>
        <p className={s.tape}>{view.guest.label.toUpperCase()} · STOP</p>
        <small>{t.from(view.graduate.shortName)}</small>
      </div>
      <p className={s.hint}>{t.hint}</p>
    </IntroShell>
  );
}
