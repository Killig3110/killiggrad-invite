"use client";

/* "Cinema ticket" template: the invite is an admission ticket to a premiere. A poster with the portrait, the
   ticket itself with screen, row and seat (from the guest's number), a perforated stub, and a "now showing"
   board for the countdown. */
import { Oswald, Roboto_Mono } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { Album, Bar, Countdown, Letter, Portrait, useKit } from "../shared/Kit";
import s from "./ticket.module.css";
import Intro from "./Intro";

const head = Oswald({ subsets: ["latin", "vietnamese"], weight: ["400", "600", "700"], variable: "--f-head" });
const mono = Roboto_Mono({ subsets: ["latin", "vietnamese"], weight: ["400", "700"], variable: "--f-mono" });

const over = {
  vi: { album: "Cảnh trong phim", letter: "Lời đạo diễn", startsIn: "Suất chiếu bắt đầu sau" },
  en: { album: "Stills", letter: "Director's note", startsIn: "Showtime in" },
};

export default function TicketCard({ view }: { view: InviteView }) {
  const t = useKit(view, over);
  const { graduate: g, date: d, event: e } = view;
  const en = view.lang === "en";
  const n = Number(view.guest.number) || 1;
  const row = String.fromCharCode(65 + (n % 10));
  const seat = String((n % 18) + 1).padStart(2, "0");
  return (
    <div className={`${s.root} ${head.variable} ${mono.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <section className={s.poster}>
          <Portrait view={view} t={t} blankClass={s.blank} />
          <div className={s.over}>
            <p className={s.presents}>{en ? `${g.school} presents` : `${g.school} trân trọng giới thiệu`}</p>
            <h1>
              {t.title}
              <span>{t.of(g.shortName)}</span>
            </h1>
            <p className={s.release}>{en ? `Premiere · ${d.short}` : `Công chiếu · ${d.short}`}</p>
          </div>
        </section>

        <section className={s.ticket} aria-label={en ? "Your ticket" : "Vé của bạn"}>
          <div className={s.main}>
            <p className={s.adm}>{en ? "Admit one" : "Vé mời · 1 người"}</p>
            <p className={s.holder}>{view.guest.label}</p>
            <dl>
              <div>
                <dt>{en ? "Date" : "Ngày"}</dt>
                <dd>{d.short}</dd>
              </div>
              <div>
                <dt>{en ? "Time" : "Suất"}</dt>
                <dd>{d.time}</dd>
              </div>
              <div>
                <dt>{en ? "Row" : "Hàng"}</dt>
                <dd>{row}</dd>
              </div>
              <div>
                <dt>{en ? "Seat" : "Ghế"}</dt>
                <dd>{seat}</dd>
              </div>
            </dl>
            <p className={s.where}>
              <b>{e.venue}</b>
              <small>{e.address}</small>
            </p>
          </div>
          <div className={s.stub}>
            <span>№ {view.guest.number}</span>
            <b>
              {row}
              {seat}
            </b>
            <small>{en ? "Free · popcorn on us" : "Miễn phí · có bắp rang"}</small>
          </div>
        </section>
        <p className={s.msg}>{view.message}</p>

        <Countdown view={view} t={t} s={s} />
        <Album view={view} t={t} s={s} n={4} />
        <Letter view={view} t={t} s={s} />
      </main>
      <Bar view={view} t={t} s={s} />
    </div>
  );
}
