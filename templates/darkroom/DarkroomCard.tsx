"use client";

/* "Darkroom" template: a photo darkroom under red safelight. The portrait develops in the tray (fades in from white
   paper), the album prints hang from a line with wooden pegs, and the details are written on the darkroom's
   chalk timer board. */
import { Geologica, IBM_Plex_Mono } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { Bar, Countdown, Details, Letter, Portrait, useKit } from "../shared/Kit";
import Pic from "../shared/Pic";
import s from "./darkroom.module.css";
import Intro from "./Intro";

const head = Geologica({ subsets: ["latin", "vietnamese"], weight: ["300", "600", "800"], variable: "--f-head" });
const mono = IBM_Plex_Mono({ subsets: ["latin", "vietnamese"], weight: ["400", "600"], variable: "--f-mono" });

const over = {
  vi: { details: "Ghi chú phòng tối", album: "Phơi ảnh", letter: "Ghi sau lưng tấm ảnh", startsIn: "Hẹn giờ tráng" },
  en: { details: "Darkroom notes", album: "Drying line", letter: "Written on the back", startsIn: "Developing timer" },
};

export default function DarkroomCard({ view }: { view: InviteView }) {
  const t = useKit(view, over);
  const { graduate: g, date: d } = view;
  const en = view.lang === "en";
  const shots = view.photos.gallery.slice(0, 4);
  return (
    <div className={`${s.root} ${head.variable} ${mono.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <div className={s.light} aria-hidden />
        <header className={s.head}>
          <p>
            {en ? "Developing" : "Đang tráng"} · {d.year}
          </p>
          <h1>
            {t.title}
            <span>{t.of(g.shortName)}</span>
          </h1>
        </header>
        <section className={s.tray}>
          <div className={s.print}>
            <Portrait view={view} t={t} blankClass={s.blank} />
          </div>
          <p className={s.label}>
            {en ? "Print for" : "Bản in dành cho"} <b>{view.guest.label}</b>
          </p>
        </section>
        <p className={s.msg}>{view.message}</p>

        {shots.length > 0 && (
          <section className={s.line}>
            <h2 className={s.h2}>{t.album}</h2>
            <div>
              {shots.map((sh, i) => (
                <figure key={i}>
                  <i className={s.peg} aria-hidden />
                  <Pic shot={sh} sizes="(max-width: 560px) 46vw, 260px" blankClass={s.blank} lang={view.lang} />
                  <figcaption>{sh.caption}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}
        <Details view={view} t={t} s={s} />
        <Countdown view={view} t={t} s={s} />
        <Letter view={view} t={t} s={s} />
      </main>
      <Bar view={view} t={t} s={s} />
    </div>
  );
}
