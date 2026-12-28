"use client";

/* "Award night" template: a gala ceremony of an imaginary award. Red carpet, spotlights sweeping a dark stage, a gold
   statuette (an original star-topped trophy, not any real award), the envelope "and the graduate is...", the guest
   seated as guest of honour, the details on the programme and the album as nominees. */
import { Playfair_Display_SC, Josefin_Sans } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { Album, Bar, Countdown, Details, Letter, Portrait, useKit } from "../shared/Kit";
import s from "./award.module.css";
import Intro from "./Intro";

const head = Playfair_Display_SC({ subsets: ["latin", "vietnamese"], weight: ["400", "700"], variable: "--f-head" });
const body = Josefin_Sans({ subsets: ["latin", "vietnamese"], weight: ["300", "400", "600"], variable: "--f-body" });

const over = {
  vi: { details: "Chương trình buổi lễ", album: "Đề cử", letter: "Bài phát biểu nhận giải", startsIn: "Lễ trao giải bắt đầu sau" },
  en: { details: "Programme", album: "The nominees", letter: "Acceptance speech", startsIn: "The ceremony begins in" },
};

export default function AwardCard({ view }: { view: InviteView }) {
  const t = useKit(view, over);
  const { graduate: g, date: d } = view;
  const en = view.lang === "en";
  return (
    <div className={`${s.root} ${head.variable} ${body.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <div className={s.beams} aria-hidden>
          <i />
          <i />
        </div>
        <header className={s.head}>
          <p>{en ? `The ${d.year} Graduation Awards` : `Lễ trao giải Tốt nghiệp ${d.year}`}</p>
          <h1>
            <small>{en ? "And the graduate is…" : "Và người tốt nghiệp là…"}</small>
            {g.shortName}
          </h1>
        </header>
        <section className={s.stage}>
          <figure className={s.frame}>
            <Portrait view={view} t={t} blankClass={s.blank} />
          </figure>
          <div className={s.trophy} aria-hidden>
            <i className={s.star} />
            <i className={s.cup} />
            <i className={s.base} />
          </div>
        </section>
        <section className={s.honour}>
          <p>{en ? "Guest of honour" : "Khách mời danh dự"}</p>
          <b>{view.guest.label}</b>
          <span>{en ? "Seat reserved on the red carpet" : "Ghế đã giữ sẵn trên thảm đỏ"}</span>
        </section>
        <p className={s.msg}>{view.message}</p>
        <div className={s.carpet} aria-hidden />
        <Details view={view} t={t} s={s} />
        <Countdown view={view} t={t} s={s} />
        <Album view={view} t={t} s={s} n={4} label={() => (en ? "Nominee · " : "Đề cử · ")} />
        <Letter view={view} t={t} s={s} />
      </main>
      <Bar view={view} t={t} s={s} />
    </div>
  );
}
