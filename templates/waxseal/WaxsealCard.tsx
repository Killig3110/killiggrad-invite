"use client";

/* "Wax seal" template: a formal handwritten letter on heavy cream paper with gilded edges, sealed with red wax
   pressed with the graduate's initials. The portrait is a framed miniature, the details a calling card, the album
   photos are tucked into the letter's fold. */
import { Playfair_Display, Dancing_Script } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { Album, Bar, Countdown, Details, Letter, Portrait, useKit } from "../shared/Kit";
import s from "./waxseal.module.css";
import Intro from "./Intro";

const head = Playfair_Display({ subsets: ["latin", "vietnamese"], weight: ["400", "700"], style: ["normal", "italic"], variable: "--f-head" });
const hand = Dancing_Script({ subsets: ["latin", "vietnamese"], weight: ["500", "700"], variable: "--f-hand" });

const over = {
  vi: { details: "Thiếp mời", album: "Ảnh kẹp trong thư", letter: "Tái bút", startsIn: "Còn ít lâu nữa" },
  en: { details: "Calling card", album: "Photos tucked inside", letter: "Postscript", startsIn: "Not long now" },
};

export default function WaxsealCard({ view }: { view: InviteView }) {
  const t = useKit(view, over);
  const { graduate: g, date: d } = view;
  const en = view.lang === "en";
  return (
    <div className={`${s.root} ${head.variable} ${hand.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <section className={s.letter}>
          <span className={s.seal} aria-hidden>
            {view.initials}
          </span>
          <p className={s.date}>{d.short}</p>
          <p className={s.dear}>
            {t.dear} <b>{view.guest.label}</b>,
          </p>
          <figure className={s.mini}>
            <Portrait view={view} t={t} blankClass={s.blank} sizes="(max-width: 560px) 50vw, 240px" />
          </figure>
          <h1>
            {t.title}
            <span>{t.of(g.shortName)}</span>
          </h1>
          <p className={s.body}>{view.message}</p>
          <p className={s.body}>
            {en
              ? `It would be an honour to have you there on ${d.weekday}, ${d.short}, at ${d.time}.`
              : `Thật vinh hạnh nếu ${view.guest.call} có mặt vào ${d.weekday}, ${d.short}, lúc ${d.time}.`}
          </p>
          <p className={s.sign}>
            {en ? "With warm regards," : "Thân mến,"}
            <b>{g.shortName}</b>
          </p>
        </section>
        <Details view={view} t={t} s={s} />
        <Countdown view={view} t={t} s={s} />
        <Album view={view} t={t} s={s} n={4} />
        <Letter view={view} t={t} s={s} />
      </main>
      <Bar view={view} t={t} s={s} />
    </div>
  );
}
