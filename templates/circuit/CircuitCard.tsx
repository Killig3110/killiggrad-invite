"use client";

/* "Circuit board" template: a green PCB with copper traces. The portrait sits in a chip socket, the guest's name
   is silkscreened as a component label, LEDs blink, the details are pins on a chip, the countdown is a seven-segment
   display and the album photos are mounted like modules. */
import { Space_Grotesk, Chivo_Mono } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { Album, Bar, Countdown, Letter, Portrait, useKit } from "../shared/Kit";
import s from "./circuit.module.css";
import Intro from "./Intro";

const head = Space_Grotesk({ subsets: ["latin", "vietnamese"], weight: ["500", "700"], variable: "--f-head" });
const mono = Chivo_Mono({ subsets: ["latin", "vietnamese"], weight: ["400", "700"], variable: "--f-mono" });

const over = {
  vi: { album: "Mô-đun mở rộng", letter: "Tài liệu kỹ thuật", startsIn: "Cấp nguồn sau" },
  en: { album: "Expansion modules", letter: "Datasheet notes", startsIn: "Power on in" },
};

export default function CircuitCard({ view }: { view: InviteView }) {
  const t = useKit(view, over);
  const { graduate: g, date: d, event: e } = view;
  const en = view.lang === "en";
  const pins: [string, string, string?][] = [
    ["DATE", `${d.weekday}, ${d.short}`],
    ["CLK", `${d.time} ${d.daypart}`, t.until(d.endTime)],
    ["LOC", e.venue, e.address],
    ["VCC", g.name, `${g.degree} · ${g.school}`],
  ];
  return (
    <div className={`${s.root} ${head.variable} ${mono.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <svg className={s.traces} viewBox="0 0 400 600" preserveAspectRatio="none" aria-hidden>
          <path d="M20 0 V120 H80 V260" />
          <path d="M380 0 V90 H320 V230" />
          <path d="M0 330 H60 V420 H140" />
          <path d="M400 360 H330 V470 H250" />
          <path d="M200 0 V40" />
          <circle cx="80" cy="260" r="5" />
          <circle cx="320" cy="230" r="5" />
          <circle cx="140" cy="420" r="5" />
          <circle cx="250" cy="470" r="5" />
        </svg>
        <header className={s.head}>
          <span className={s.silk}>
            REV {d.year} · {g.school}
          </span>
          <span className={s.leds} aria-hidden>
            <i />
            <i />
            <i />
          </span>
        </header>
        <section className={s.socket}>
          <div className={s.chip}>
            <Portrait view={view} t={t} blankClass={s.blank} sizes="(max-width: 560px) 60vw, 300px" />
          </div>
          <span className={s.ref}>U1 · {g.shortName.toUpperCase()}</span>
        </section>
        <h1 className={s.title}>
          {t.title}
          <span>{t.of(g.shortName)}</span>
        </h1>
        <p className={s.comp}>
          <span>R{view.guest.number}</span>
          <b>{view.guest.label}</b>
          <small>{en ? "essential component, do not remove" : "linh kiện không thể thiếu"}</small>
        </p>
        <p className={s.msg}>{view.message}</p>

        <section className={s.panel} aria-label={t.details}>
          <h2 className={s.h2}>{en ? "Pinout" : "Sơ đồ chân"}</h2>
          <ul>
            {pins.map(([pin, v, sub], i) => (
              <li key={pin}>
                <span>{i + 1}</span>
                <em>{pin}</em>
                <p>
                  <b>{v}</b>
                  {sub ? <small>{sub}</small> : null}
                </p>
              </li>
            ))}
          </ul>
        </section>
        <Countdown view={view} t={t} s={s} />
        <Album view={view} t={t} s={s} n={4} label={(i) => `M${i + 1} `} />
        <Letter view={view} t={t} s={s} />
      </main>
      <Bar view={view} t={t} s={s} />
    </div>
  );
}
