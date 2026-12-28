"use client";

/* "Telegram" template: an old-style telegram form on aged paper. The invite is typed on strips of ticker tape glued
   onto the form, every sentence ending in STOP; a rubber stamp marks it urgent and the photo is clipped to the corner. */
import { Old_Standard_TT, IBM_Plex_Mono } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { Album, Bar, Countdown, Details, Letter, Portrait, useKit } from "../shared/Kit";
import s from "./telegram.module.css";
import Intro from "./Intro";

const head = Old_Standard_TT({ subsets: ["latin", "vietnamese"], weight: ["400", "700"], variable: "--f-head" });
const mono = IBM_Plex_Mono({ subsets: ["latin", "vietnamese"], weight: ["400", "600"], variable: "--f-mono" });

const over = {
  vi: { details: "Chi tiết điện", album: "Ảnh gửi kèm", letter: "Thư tay kèm theo", startsIn: "Giờ hẹn còn" },
  en: { details: "Message details", album: "Photos enclosed", letter: "Letter enclosed", startsIn: "Time left" },
};

export default function TelegramCard({ view }: { view: InviteView }) {
  const t = useKit(view, over);
  const { graduate: g, date: d, event: e } = view;
  const en = view.lang === "en";
  const tape = en
    ? [`TO ${view.guest.label.toUpperCase()}`, `YOU ARE INVITED TO THE GRADUATION OF ${g.shortName.toUpperCase()}`, `${d.weekday.toUpperCase()} ${d.short} AT ${d.time}`, `${e.venue.toUpperCase()}`, "PLEASE COME"]
    : [`GỬI ${view.guest.label.toUpperCase()}`, `MỜI DỰ LỄ TỐT NGHIỆP CỦA ${g.shortName.toUpperCase()}`, `${d.weekday.toUpperCase()} ${d.short} LÚC ${d.time}`, `${e.venue.toUpperCase()}`, "MONG GẶP MẶT"];

  return (
    <div className={`${s.root} ${head.variable} ${mono.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <header className={s.form}>
          <div className={s.brand}>
            <b>{en ? "TELEGRAM" : "ĐIỆN TÍN"}</b>
            <small>{en ? "Graduation office · urgent" : "Bưu cục tốt nghiệp · khẩn"}</small>
          </div>
          <dl className={s.meta}>
            <div>
              <dt>{en ? "No." : "Số"}</dt>
              <dd>{view.guest.number}</dd>
            </div>
            <div>
              <dt>{en ? "Words" : "Số chữ"}</dt>
              <dd>{tape.join(" ").split(" ").length}</dd>
            </div>
            <div>
              <dt>{en ? "From" : "Nơi gửi"}</dt>
              <dd>{g.school || g.shortName}</dd>
            </div>
          </dl>
          <span className={s.stamp} aria-hidden>
            {en ? "URGENT" : "KHẨN"}
          </span>
        </header>

        <section className={s.body}>
          <figure className={s.photo}>
            <Portrait view={view} t={t} blankClass={s.blank} sizes="(max-width: 560px) 46vw, 240px" />
            <i className={s.clip} aria-hidden />
          </figure>
          <h1 className={s.title}>
            {t.title}
            <span>{t.of(g.shortName)}</span>
          </h1>
          <div className={s.tapes}>
            {tape.map((line, i) => (
              <p key={i} style={{ rotate: `${((i * 7) % 5) * 0.35 - 0.7}deg` }}>
                {line} <em>STOP</em>
              </p>
            ))}
          </div>
          <p className={s.msg}>{view.message}</p>
        </section>

        <Details view={view} t={t} s={s} />
        <Countdown view={view} t={t} s={s} />
        <Album view={view} t={t} s={s} n={4} />
        <Letter view={view} t={t} s={s} />
        <p className={s.foot}>{en ? "END OF MESSAGE" : "HẾT ĐIỆN"}</p>
      </main>
      <Bar view={view} t={t} s={s} />
    </div>
  );
}
