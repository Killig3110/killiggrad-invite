"use client";

/* "Typewriter" template: a letter typed on onion-skin paper. Uneven typed letters, red ribbon for the important
   words, a crossed-out word fixed by hand, a carbon copy for the details and a signature in ink. */
import { Chivo_Mono, Pinyon_Script } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { Album, Bar, Countdown, Details, Letter, Portrait, useKit } from "../shared/Kit";
import s from "./typewriter.module.css";
import Intro from "./Intro";

const mono = Chivo_Mono({ subsets: ["latin", "vietnamese"], weight: ["400", "700"], variable: "--f-mono" });
const hand = Pinyon_Script({ subsets: ["latin", "vietnamese"], weight: "400", variable: "--f-hand" });

const over = {
  vi: { details: "Bản sao (giấy than)", album: "Ảnh kẹp theo thư", letter: "Tái bút", startsIn: "Còn lại" },
  en: { details: "Carbon copy", album: "Photos clipped to the letter", letter: "P.S.", startsIn: "Time left" },
};

export default function TypewriterCard({ view }: { view: InviteView }) {
  const t = useKit(view, over);
  const { graduate: g, date: d, event: e } = view;
  const en = view.lang === "en";
  return (
    <div className={`${s.root} ${mono.variable} ${hand.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <section className={s.sheet}>
          <p className={s.place}>
            {e.city || e.venue}, {d.short}
          </p>
          <p className={s.to}>
            {t.dear} <span className={s.red}>{view.guest.label}</span>,
          </p>
          <figure className={s.photo}>
            <Portrait view={view} t={t} blankClass={s.blank} sizes="(max-width: 560px) 40vw, 200px" />
          </figure>
          <h1 className={s.title}>
            {en ? "Re: " : "V/v: "}
            <span className={s.red}>{t.title}</span> {t.of(g.shortName)}
          </h1>
          <p>
            {en ? "After four " : "Sau bốn "}
            <s>{en ? "long" : "dài"}</s> <span className={s.fix}>{en ? "wonderful" : "tuyệt vời"}</span>
            {en
              ? ` years, ${g.shortName} is graduating, and it would not feel complete without you there.`
              : ` năm, ${g.shortName} tốt nghiệp rồi, và ngày ấy sẽ thiếu mất một phần nếu không có ${view.guest.call}.`}
          </p>
          <p>{view.message}</p>
          <p>
            {en ? "Please come on " : "Hẹn "}
            <span className={s.red}>
              {d.weekday}, {d.short}, {d.time}
            </span>
            {en ? ` at ${e.venue}.` : ` tại ${e.venue}.`}
          </p>
          <p className={s.sig}>{g.shortName}</p>
        </section>

        <div className={s.carbon}>
          <Details view={view} t={t} s={s} />
        </div>
        <Countdown view={view} t={t} s={s} />
        <Album view={view} t={t} s={s} n={4} />
        <Letter view={view} t={t} s={s} />
      </main>
      <Bar view={view} t={t} s={s} />
    </div>
  );
}
