"use client";

/* "Storyboard" template: the ceremony planned like a short film on a pencil storyboard sheet. Numbered panels
   with rough frames, camera notes ("CLOSE-UP", "PAN →"), arrows, and handwritten directions; the portrait is
   panel 1 and the guest is written into the cast. */
import { Playpen_Sans, Archivo_Narrow } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { Bar, Countdown, Details, Letter, Portrait, useKit } from "../shared/Kit";
import Pic from "../shared/Pic";
import s from "./storyboard.module.css";
import Intro from "./Intro";

const hand = Playpen_Sans({ subsets: ["latin", "vietnamese"], weight: ["400", "600"], variable: "--f-hand" });
const head = Archivo_Narrow({ subsets: ["latin", "vietnamese"], weight: ["500", "700"], variable: "--f-head" });

const over = {
  vi: { details: "Ghi chú bối cảnh", letter: "Lời thoại cuối", startsIn: "Quay sau" },
  en: { details: "Set notes", letter: "Closing lines", startsIn: "Shooting in" },
};

export default function StoryboardCard({ view }: { view: InviteView }) {
  const t = useKit(view, over);
  const { graduate: g, date: d, event: e } = view;
  const en = view.lang === "en";
  const shots = view.photos.gallery.slice(0, 4);
  const cams = en ? ["WIDE", "CLOSE-UP", "PAN →", "SLOW-MO"] : ["TOÀN CẢNH", "CẬN CẢNH", "LIA MÁY →", "QUAY CHẬM"];
  return (
    <div className={`${s.root} ${hand.variable} ${head.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <header className={s.sheetHead}>
          <span>{en ? "Storyboard" : "Kịch bản phân cảnh"}</span>
          <span>
            {en ? "Sheet" : "Tờ"} 1/1 · {d.short}
          </span>
        </header>
        <section className={s.panel1}>
          <div className={s.frame}>
            <Portrait view={view} t={t} blankClass={s.blank} />
            <span className={s.num}>1</span>
          </div>
          <p className={s.cam}>{en ? "OPEN ON: our graduate" : "MỞ ĐẦU: nhân vật chính"}</p>
        </section>
        <section className={s.intro}>
          <h1>
            {t.title}
            <span>{t.of(g.shortName)}</span>
          </h1>
          <p className={s.cast}>
            {en ? "Cast:" : "Diễn viên:"} {g.shortName} <em>&amp;</em> <mark>{view.guest.label}</mark>
          </p>
          <p className={s.msg}>{view.message}</p>
        </section>

        {shots.length > 0 && (
          <section className={s.album}>
            <h2 className={s.h2}>{t.album}</h2>
            <div>
              {shots.map((sh, i) => (
                <figure key={i}>
                  <div className={s.frame}>
                    <Pic shot={sh} sizes="(max-width: 560px) 46vw, 260px" blankClass={s.blank} lang={view.lang} />
                    <span className={s.num}>{i + 2}</span>
                  </div>
                  <figcaption>
                    <b>{cams[i % cams.length]}</b> {sh.caption}
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        <Details view={view} t={t} s={s} title={`${t.details} · ${e.venue}`} />
        <Countdown view={view} t={t} s={s} />
        <Letter view={view} t={t} s={s} />
        <p className={s.end}>{en ? "FADE OUT." : "MỜ DẦN. HẾT."}</p>
      </main>
      <Bar view={view} t={t} s={s} />
    </div>
  );
}
