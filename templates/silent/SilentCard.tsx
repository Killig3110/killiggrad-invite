"use client";

/* "Silent film" template: a 1920s picture show in sepia. Art-deco frames, title cards between the scenes
   ("And so, at last..."), flickering film grain over the photos and the credits for the details. */
import type { ReactNode } from "react";
import { Cormorant_Garamond, Great_Vibes } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { Album, Bar, Countdown, Details, Letter, Portrait, useKit } from "../shared/Kit";
import s from "./silent.module.css";
import Intro from "./Intro";

const head = Cormorant_Garamond({ subsets: ["latin", "vietnamese"], weight: ["500", "700"], style: ["normal", "italic"], variable: "--f-head" });
const script = Great_Vibes({ subsets: ["latin", "vietnamese"], weight: "400", variable: "--f-script" });

const over = {
  vi: { details: "Thông tin suất chiếu", album: "Những thước phim", letter: "Lời người kể chuyện", startsIn: "Màn nhung kéo lên sau" },
  en: { details: "The programme", album: "Reels", letter: "The narrator speaks", startsIn: "The curtain rises in" },
};

function Title({ children }: { children: ReactNode }) {
  return (
    <div className={s.title}>
      <p>{children}</p>
    </div>
  );
}

export default function SilentCard({ view }: { view: InviteView }) {
  const t = useKit(view, over);
  const { graduate: g, date: d } = view;
  const en = view.lang === "en";
  return (
    <div className={`${s.root} ${head.variable} ${script.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <header className={s.head}>
          <p className={s.presents}>{en ? "A picture in one reel" : "Một cuốn phim một cuộn"}</p>
          <h1>
            {t.title}
            <span>{t.of(g.shortName)}</span>
          </h1>
        </header>
        <figure className={s.frame}>
          <div className={s.grain}>
            <Portrait view={view} t={t} blankClass={s.blank} />
          </div>
        </figure>
        <Title>{en ? `And so, after four long years…` : `Và rồi, sau bốn năm dài…`}</Title>
        <Title>
          {en ? `…the day came. And ` : `…ngày ấy cũng đến. Và `}
          <b>{view.guest.label}</b>
          {en ? ` was summoned to the picture house.` : ` được mời tới rạp chiếu bóng.`}
        </Title>
        <p className={s.msg}>{view.message}</p>
        <Details view={view} t={t} s={s} />
        <Countdown view={view} t={t} s={s} />
        <Album view={view} t={t} s={s} n={4} />
        <Letter view={view} t={t} s={s} />
        <Title>{en ? `The End · ${d.year}` : `Hết · ${d.year}`}</Title>
      </main>
      <Bar view={view} t={t} s={s} />
    </div>
  );
}
