"use client";

/* "Vinyl" template: the invite as a record. The portrait is the album cover, the record slides half out of the
   sleeve and spins; side A lists the details as tracks, side B is the album photos, the letter is the liner notes. */
import { Yeseva_One, Josefin_Sans } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { Album, Bar, Countdown, Letter, Portrait, useKit } from "../shared/Kit";
import s from "./vinyl.module.css";
import Intro from "./Intro";

const head = Yeseva_One({ subsets: ["latin", "vietnamese"], weight: "400", variable: "--f-head" });
const body = Josefin_Sans({ subsets: ["latin", "vietnamese"], weight: ["400", "600", "700"], variable: "--f-body" });

const over = {
  vi: { album: "Mặt B · Khoảnh khắc", letter: "Lời bìa đĩa", startsIn: "Phát hành sau" },
  en: { album: "Side B · Moments", letter: "Liner notes", startsIn: "Release in" },
};

export default function VinylCard({ view }: { view: InviteView }) {
  const t = useKit(view, over);
  const { graduate: g, date: d, event: e } = view;
  const en = view.lang === "en";
  const tracks: [string, string, string][] = [
    [en ? "The Date" : "Ngày hẹn", `${d.weekday}, ${d.short}`, d.day],
    [en ? "Showtime" : "Giờ lên sóng", `${d.time} ${d.daypart}`, d.time],
    [en ? "The Venue" : "Sân khấu", `${e.venue}`, "4:00"],
    [en ? "Featuring" : "Khách mời", view.guest.label, "∞"],
  ];
  return (
    <div className={`${s.root} ${head.variable} ${body.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <section className={s.stage}>
          <div className={s.record} aria-hidden>
            <span className={s.label}>
              <b>{g.shortName}</b>
              <small>{d.year}</small>
            </span>
          </div>
          <figure className={s.sleeve}>
            <Portrait view={view} t={t} blankClass={s.blank} />
            <figcaption className={s.cover}>
              <b>{g.shortName}</b>
              <span>{en ? "The Graduation LP" : "Album Tốt Nghiệp"}</span>
            </figcaption>
          </figure>
        </section>

        <section className={s.intro}>
          <p className={s.kicker}>{en ? `New release · ${d.year}` : `Đĩa mới · ${d.year}`}</p>
          <h1>
            {t.title}
            <span>{t.of(g.shortName)}</span>
          </h1>
          <p className={s.guest}>
            {en ? "Featuring" : "Có sự góp mặt của"} <strong>{view.guest.label}</strong>
          </p>
          <p className={s.msg}>{view.message}</p>
        </section>

        <section className={s.side} aria-label={t.details}>
          <h2 className={s.h2}>{en ? "Side A" : "Mặt A"}</h2>
          <ol>
            {tracks.map(([name, val, len], i) => (
              <li key={i}>
                <span>A{i + 1}</span>
                <p>
                  <b>{name}</b>
                  <small>{val}</small>
                </p>
                <em>{len}</em>
              </li>
            ))}
          </ol>
          <p className={s.addr}>{e.address}</p>
        </section>

        <Countdown view={view} t={t} s={s} />
        <Album view={view} t={t} s={s} n={4} label={(i) => `B${i + 1} `} />
        <Letter view={view} t={t} s={s} />
      </main>
      <Bar view={view} t={t} s={s} />
    </div>
  );
}
