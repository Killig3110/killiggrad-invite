"use client";

/* Boarding opening: the guest's boarding pass at the gate. Tapping scans the barcode,
   the gate light turns green, a BOARDED stamp lands and the pass flies up. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: {
    gate: "CỬA",
    pass: "THẺ LÊN MÁY BAY",
    name: "Hành khách",
    flight: "Chuyến",
    seat: "Ghế",
    from: "SINH VIÊN",
    to: "CỬ NHÂN",
    hint: "Chạm để quét vé",
    ok: "Mời lên máy bay",
    stamp: "ĐÃ LÊN",
    aria: "Quét thẻ lên máy bay",
  },
  en: {
    gate: "GATE",
    pass: "BOARDING PASS",
    name: "Passenger",
    flight: "Flight",
    seat: "Seat",
    from: "STUDENT",
    to: "BACHELOR",
    hint: "Tap to scan your pass",
    ok: "Welcome aboard",
    stamp: "BOARDED",
    aria: "Scan the boarding pass",
  },
};
const MS = 1700;

export default function BoardingIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("boarding:" + view.guest.raw, MS);
  return (
    <IntroShell
      phase={phase}
      open={open}
      openMs={MS}
      label={t.aria}
      className={s.intro}
    >
      <div className={s.wrap}>
        <div className={s.board}>
          <span>
            {t.gate} {view.date.day}
          </span>
          <span className={s.light} />
          <span className={s.msg}>{t.ok}</span>
        </div>
        <div className={s.pass}>
          <div className={s.top}>
            <b>✈ {t.pass}</b>
            <span>KG{view.guest.number}</span>
          </div>
          <div className={s.route}>
            <span>{t.from}</span>
            <i>✈</i>
            <span>{t.to}</span>
          </div>
          <div className={s.fields}>
            <div className={s.wide}>
              <small>{t.name}</small>
              <strong>{view.guest.label}</strong>
            </div>
            <div>
              <small>{t.flight}</small>
              <strong>{view.graduate.classOf}</strong>
            </div>
            <div>
              <small>{t.seat}</small>
              <strong>{view.guest.number}A</strong>
            </div>
          </div>
          <div className={s.code}>
            <i className={s.laser} />
          </div>
          <span className={s.stamp}>{t.stamp}</span>
        </div>
        <p className={s.hint}>{t.hint}</p>
      </div>
    </IntroShell>
  );
}
