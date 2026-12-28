"use client";

/* "Film set" template: the day of the ceremony as the last shooting day. A striped clapperboard with production,
   scene and take, the call sheet for the details (the guest is on the cast list), production stills for the album
   and the director's notes for the letter. */
import { Barlow_Condensed, Patrick_Hand } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { Album, Bar, Countdown, Letter, Portrait, useKit } from "../shared/Kit";
import s from "./clapper.module.css";
import Intro from "./Intro";

const head = Barlow_Condensed({ subsets: ["latin", "vietnamese"], weight: ["500", "700", "800"], variable: "--f-head" });
const chalk = Patrick_Hand({ subsets: ["latin", "vietnamese"], weight: "400", variable: "--f-chalk" });

const over = {
  vi: { album: "Ảnh hậu trường", letter: "Ghi chú của đạo diễn", startsIn: "Bấm máy sau" },
  en: { album: "Behind the scenes", letter: "Director's notes", startsIn: "Rolling in" },
};

export default function ClapperCard({ view }: { view: InviteView }) {
  const t = useKit(view, over);
  const { graduate: g, date: d, event: e } = view;
  const en = view.lang === "en";
  const call: [string, string, string?][] = [
    [en ? "Shoot day" : "Ngày quay", `${d.weekday}, ${d.short}`],
    [en ? "Call time" : "Giờ tập trung", `${d.time} ${d.daypart}`, t.until(d.endTime)],
    [en ? "Location" : "Bối cảnh", e.venue, e.address],
    [en ? "Lead" : "Vai chính", g.name, g.degree],
    [en ? "Special guest" : "Khách mời đặc biệt", view.guest.label],
  ];
  return (
    <div className={`${s.root} ${head.variable} ${chalk.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <section className={s.board}>
          <div className={s.sticks} aria-hidden>
            <i />
          </div>
          <div className={s.slate}>
            <div className={s.prod}>
              <small>{en ? "Production" : "Phim"}</small>
              <b>{en ? `${g.shortName}: Graduation` : `${g.shortName}: Tốt nghiệp`}</b>
            </div>
            <div className={s.cells}>
              <p>
                <small>{en ? "Roll" : "Cuộn"}</small>
                <b>{d.year}</b>
              </p>
              <p>
                <small>{en ? "Scene" : "Cảnh"}</small>
                <b>{en ? "Final" : "Cuối"}</b>
              </p>
              <p>
                <small>{en ? "Take" : "Lần"}</small>
                <b>1</b>
              </p>
            </div>
            <div className={s.cells}>
              <p>
                <small>{en ? "Director" : "Đạo diễn"}</small>
                <b>{g.shortName}</b>
              </p>
              <p>
                <small>{en ? "Date" : "Ngày"}</small>
                <b>{d.short}</b>
              </p>
            </div>
          </div>
        </section>

        <figure className={s.still}>
          <Portrait view={view} t={t} blankClass={s.blank} />
          <figcaption>{en ? "Lead role" : "Vai chính"} · {g.name}</figcaption>
        </figure>

        <section className={s.intro}>
          <h1>
            {t.title}
            <span>{t.of(g.shortName)}</span>
          </h1>
          <p className={s.msg}>{view.message}</p>
        </section>

        <section className={s.panel} aria-label={t.details}>
          <h2 className={s.h2}>{en ? "Call sheet" : "Lịch quay"}</h2>
          <table>
            <tbody>
              {call.map(([k, v, sub], i) => (
                <tr key={i} className={i === call.length - 1 ? s.you : undefined}>
                  <th scope="row">{k}</th>
                  <td>
                    {v}
                    {sub ? <small>{sub}</small> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <Countdown view={view} t={t} s={s} />
        <Album view={view} t={t} s={s} n={4} label={(i) => `#${i + 1} `} />
        <Letter view={view} t={t} s={s} />
      </main>
      <Bar view={view} t={t} s={s} />
    </div>
  );
}
