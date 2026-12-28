"use client";

/* "Library" template: four years written up as a library book. A cloth book cover with the portrait pasted in,
   a catalogue card for the details (call number from the guest's number), a due-date slip stamped with the
   ceremony date, the letter as the dedication page. */
import { EB_Garamond, Charm } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { Album, Bar, Countdown, Details, Letter, Portrait, useKit } from "../shared/Kit";
import s from "./library.module.css";
import Intro from "./Intro";

const head = EB_Garamond({ subsets: ["latin", "vietnamese"], weight: ["400", "600", "800"], style: ["normal", "italic"], variable: "--f-head" });
const hand = Charm({ subsets: ["latin", "vietnamese"], weight: ["400", "700"], variable: "--f-hand" });

const over = {
  vi: { details: "Phiếu mục lục", album: "Tranh minh hoạ", letter: "Lời đề tặng", startsIn: "Hạn trả sách còn" },
  en: { details: "Catalogue card", album: "Illustrations", letter: "Dedication", startsIn: "Due back in" },
};

export default function LibraryCard({ view }: { view: InviteView }) {
  const t = useKit(view, over);
  const { graduate: g, date: d } = view;
  const en = view.lang === "en";
  const call = `TN ${d.year} · ${g.shortName.slice(0, 3).toUpperCase()} ${view.guest.number}`;
  return (
    <div className={`${s.root} ${head.variable} ${hand.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <section className={s.book}>
          <span className={s.spine} aria-hidden />
          <p className={s.series}>{en ? "Collected works · Volume IV" : "Tuyển tập · Tập IV"}</p>
          <figure className={s.plate}>
            <Portrait view={view} t={t} blankClass={s.blank} />
          </figure>
          <h1 className={s.title}>
            {t.title}
            <span>{t.of(g.shortName)}</span>
          </h1>
          <p className={s.author}>{g.school}</p>
          <span className={s.call}>{call}</span>
        </section>

        <section className={s.slip} aria-label={en ? "Due date slip" : "Phiếu hạn trả"}>
          <h2 className={s.h2}>{en ? "Date due" : "Phiếu mượn"}</h2>
          <div className={s.rows}>
            <p>
              <span>{en ? "Borrower" : "Người mượn"}</span>
              <b className={s.ink}>{view.guest.label}</b>
            </p>
            <p>
              <span>{en ? "Return by" : "Hẹn gặp ngày"}</span>
              <b className={s.stampDate}>{d.short}</b>
            </p>
          </div>
          <p className={s.msg}>{view.message}</p>
        </section>

        <Details view={view} t={t} s={s} />
        <Countdown view={view} t={t} s={s} />
        <Letter view={view} t={t} s={s} />
        <Album view={view} t={t} s={s} n={4} label={(i) => `${en ? "Plate" : "Hình"} ${i + 1}. `} />
      </main>
      <Bar view={view} t={t} s={s} />
    </div>
  );
}
