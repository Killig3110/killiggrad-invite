"use client";

/* Cinema ticket opening: one admission ticket with the guest's name, held under a spotlight.
   A tap tears off the stub along the perforation and the curtain opens on the card. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: { adm: "Vé mời", show: (n: string) => `Buổi công chiếu: Lễ tốt nghiệp của ${n}`, hint: "Chạm để xé vé", aria: "Xé vé để vào rạp" },
  en: { adm: "Admit one", show: (n: string) => `Premiere: The graduation of ${n}`, hint: "Tap to tear the ticket", aria: "Tear the ticket to go in" },
};
const MS = 1400;

export default function TicketIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("ticket:" + view.guest.raw, MS);
  return (
    <IntroShell phase={phase} open={open} openMs={MS} label={t.aria} className={s.intro}>
      <div className={s.ticket}>
        <div className={s.main}>
          <small>{t.adm}</small>
          <b>{view.guest.label}</b>
          <span>{t.show(view.graduate.shortName)}</span>
        </div>
        <div className={s.stub}>№{view.guest.number}</div>
      </div>
      <p className={s.hint}>{t.hint}</p>
      <i className={`${s.curtain} ${s.l}`} />
      <i className={`${s.curtain} ${s.r}`} />
    </IntroShell>
  );
}
