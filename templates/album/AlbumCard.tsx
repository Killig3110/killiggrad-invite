"use client";

/* "Photo album" template: an old family album. A leather cover with a gold-stamped title, then black pages with
   paper photo corners, captions written in white pen, a glassine sheet and a pressed flower. The details are a
   page of the album, the letter is written on the inside cover. */
import { Spectral, Sriracha } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { Bar, Countdown, Details, Letter, Portrait, useKit } from "../shared/Kit";
import Pic from "../shared/Pic";
import s from "./album.module.css";
import Intro from "./Intro";

const head = Spectral({ subsets: ["latin", "vietnamese"], weight: ["400", "600", "800"], style: ["normal", "italic"], variable: "--f-head" });
const pen = Sriracha({ subsets: ["latin", "vietnamese"], weight: "400", variable: "--f-pen" });

const over = {
  vi: { details: "Ghi lại cho khỏi quên", album: "Những trang cũ", letter: "Viết ở bìa trong", startsIn: "Còn bấy nhiêu nữa thôi" },
  en: { details: "Written down so we won't forget", album: "Older pages", letter: "Inside the cover", startsIn: "Not long now" },
};

export default function AlbumCard({ view }: { view: InviteView }) {
  const t = useKit(view, over);
  const { graduate: g, date: d } = view;
  const en = view.lang === "en";
  const shots = view.photos.gallery.slice(0, 4);
  return (
    <div className={`${s.root} ${head.variable} ${pen.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <header className={s.cover}>
          <p className={s.vol}>{en ? `Volume ${d.year}` : `Quyển ${d.year}`}</p>
          <h1>
            {t.title}
            <span>{t.of(g.shortName)}</span>
          </h1>
          <i className={s.rule} aria-hidden />
        </header>

        <section className={s.page}>
          <figure className={s.mount}>
            <span className={s.corners} aria-hidden />
            <Portrait view={view} t={t} blankClass={s.blank} />
          </figure>
          <p className={s.pen}>
            {g.name}, {d.year} ♡
          </p>
          <p className={s.pen2}>
            {en ? `Saved this page for ` : `Trang này để dành cho `}
            <b>{view.guest.label}</b>
          </p>
          <p className={s.msg}>{view.message}</p>
          <i className={s.flower} aria-hidden />
        </section>

        <div className={s.glassine}>
          <Details view={view} t={t} s={s} />
        </div>
        <Countdown view={view} t={t} s={s} />

        {shots.length > 0 && (
          <section className={s.album}>
            <h2 className={s.h2}>{t.album}</h2>
            <div>
              {shots.map((sh, i) => (
                <figure key={i}>
                  <span className={s.corners} aria-hidden />
                  <Pic shot={sh} sizes="(max-width: 560px) 46vw, 260px" blankClass={s.blank} lang={view.lang} />
                  <figcaption>{sh.caption}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}
        <Letter view={view} t={t} s={s} />
      </main>
      <Bar view={view} t={t} s={s} />
    </div>
  );
}
