"use client";

/* "Drive-in" template: an open-air cinema at night. A light-bulb marquee with changeable letters spelling out
   the guest's name, the portrait on the big screen above rows of parked cars, the speaker post for the details
   and a car-radio dial for the countdown. */
import { Bungee_Inline, Saira_Condensed } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { Album, Bar, Countdown, Details, Letter, Portrait, useKit } from "../shared/Kit";
import s from "./drivein.module.css";
import Intro from "./Intro";

const head = Bungee_Inline({ subsets: ["latin", "vietnamese"], weight: "400", variable: "--f-head" });
const body = Saira_Condensed({ subsets: ["latin", "vietnamese"], weight: ["400", "600", "700"], variable: "--f-body" });

const over = {
  vi: { details: "Thông tin suất chiếu", album: "Trên màn ảnh rộng", letter: "Lời nhắn qua loa", startsIn: "Phim chiếu sau" },
  en: { details: "Tonight's programme", album: "On the big screen", letter: "Over the speaker", startsIn: "Feature starts in" },
};

export default function DriveinCard({ view }: { view: InviteView }) {
  const t = useKit(view, over);
  const { graduate: g, date: d } = view;
  const en = view.lang === "en";
  const bulbs = Array.from({ length: 14 }, (_, i) => <i key={i} />);
  return (
    <div className={`${s.root} ${head.variable} ${body.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <div className={s.sky} aria-hidden />
        <section className={s.screen}>
          <Portrait view={view} t={t} blankClass={s.blank} />
        </section>
        <div className={s.cars} aria-hidden>
          <i />
          <i />
          <i />
        </div>

        <section className={s.marquee}>
          <div className={s.bulbs} aria-hidden>
            {bulbs}
          </div>
          <p className={s.tonight}>{en ? "Tonight only" : "Chỉ một đêm"}</p>
          <h1 className={s.letters}>
            {t.title} {t.of(g.shortName)}
          </h1>
          <p className={s.feat}>
            {en ? "Reserved for" : "Chỗ đậu dành cho"} <b>{view.guest.label}</b>
          </p>
          <p className={s.time}>
            {d.short} · {d.time}
          </p>
          <div className={s.bulbs} aria-hidden>
            {bulbs}
          </div>
        </section>
        <p className={s.msg}>{view.message}</p>

        <Details view={view} t={t} s={s} />
        <Countdown view={view} t={t} s={s} />
        <Album view={view} t={t} s={s} n={4} />
        <Letter view={view} t={t} s={s} />
      </main>
      <Bar view={view} t={t} s={s} />
    </div>
  );
}
