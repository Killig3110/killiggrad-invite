"use client";

/* "Stamp album" template: a collector's stamp album. Every photo is a perforated stamp with a denomination and a
   postmark dated on the ceremony day; the portrait is the large commemorative stamp, issued in the guest's name. */
import { Alfa_Slab_One, Merriweather } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { Bar, Countdown, Details, Letter, Portrait, useKit } from "../shared/Kit";
import Pic from "../shared/Pic";
import s from "./stamps.module.css";
import Intro from "./Intro";

const head = Alfa_Slab_One({ subsets: ["latin", "vietnamese"], weight: "400", variable: "--f-head" });
const body = Merriweather({ subsets: ["latin", "vietnamese"], weight: ["400", "700"], style: ["normal", "italic"], variable: "--f-body" });

const over = {
  vi: { details: "Thông tin phát hành", album: "Bộ tem kỷ niệm", letter: "Ghi chú của người sưu tầm", startsIn: "Ngày phát hành còn" },
  en: { details: "Issue details", album: "Commemorative set", letter: "Collector's note", startsIn: "Issue day in" },
};
const VALUES = ["500đ", "1000đ", "2000đ", "5000đ"];

export default function StampsCard({ view }: { view: InviteView }) {
  const t = useKit(view, over);
  const { graduate: g, date: d } = view;
  const en = view.lang === "en";
  const shots = view.photos.gallery.slice(0, 4);
  const mark = `${d.day}.${d.month}.${d.year}`;
  return (
    <div className={`${s.root} ${head.variable} ${body.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <header className={s.head}>
          <p>{en ? "Commemorative issue" : "Tem kỷ niệm"}</p>
          <h1>
            {t.title}
            <span>{t.of(g.shortName)}</span>
          </h1>
        </header>
        <section className={s.hero}>
          <div className={s.stamp}>
            <div className={s.face}>
              <Portrait view={view} t={t} blankClass={s.blank} />
              <span className={s.val}>{d.year}</span>
              <span className={s.country}>{en ? "GRADUATION POST" : "BƯU CHÍNH TỐT NGHIỆP"}</span>
            </div>
            <span className={s.mark} aria-hidden>
              <b>{mark}</b>
              <small>{e(view)}</small>
            </span>
          </div>
          <p className={s.issued}>
            {en ? "Issued in honour of" : "Phát hành dành tặng"}
            <b>{view.guest.label}</b>
          </p>
          <p className={s.msg}>{view.message}</p>
        </section>

        {shots.length > 0 && (
          <section className={s.album}>
            <h2 className={s.h2}>{t.album}</h2>
            <div>
              {shots.map((sh, i) => (
                <figure key={i}>
                  <div className={s.small}>
                    <Pic shot={sh} sizes="(max-width: 560px) 46vw, 260px" blankClass={s.blank} lang={view.lang} />
                    <span className={s.val}>{VALUES[i % VALUES.length]}</span>
                  </div>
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

const e = (view: InviteView) => (view.event.city || view.event.venue).toUpperCase();
