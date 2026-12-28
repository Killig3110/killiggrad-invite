"use client";

/* "Chat" template: the invite as a message thread between the graduate and the guest, in an original chat design
   (not modelled on any real app). Bubbles arrive one after another with a typing indicator, the portrait and album
   come as photo messages, the details as an event card in the thread, and the buttons are quick replies. */
import { Be_Vietnam_Pro } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { Album, Bar, Countdown, Details, Letter, Portrait, useKit } from "../shared/Kit";
import s from "./chat.module.css";
import Intro from "./Intro";

const sans = Be_Vietnam_Pro({ subsets: ["latin", "vietnamese"], weight: ["400", "500", "700"], variable: "--f-sans" });

const over = {
  vi: { details: "📅 Sự kiện", album: "📷 Ảnh đã gửi", letter: "Tin nhắn dài", startsIn: "⏳ Đếm ngược" },
  en: { details: "📅 Event", album: "📷 Shared photos", letter: "Long message", startsIn: "⏳ Countdown" },
};

export default function ChatCard({ view }: { view: InviteView }) {
  const t = useKit(view, over);
  const { graduate: g, date: d } = view;
  const en = view.lang === "en";
  const msgs = en
    ? [`Hey ${view.guest.label}! 👋`, `Big news: I'm graduating 🎓`, view.message, `${d.weekday}, ${d.short} at ${d.time}. Can you come?`]
    : [`${view.guest.label} ơi! 👋`, `Tin vui nè: ${g.selfPronoun} tốt nghiệp rồi 🎓`, view.message, `${d.weekday}, ${d.short} lúc ${d.time}. ${cap(view.guest.call)} tới được không?`];
  return (
    <div className={`${s.root} ${sans.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <header className={s.top}>
          <span className={s.avatar}>{view.initials}</span>
          <div>
            <b>{g.shortName}</b>
            <small>
              <i className={s.dot} /> {en ? "online" : "đang hoạt động"}
            </small>
          </div>
        </header>
        <section className={s.thread} aria-label={t.title}>
          <p className={s.day}>{en ? "Today" : "Hôm nay"}</p>
          <h1 className={s.sr}>
            {t.title} {t.of(g.shortName)}
          </h1>
          {msgs.map((m, i) => (
            <p key={i} className={s.in} style={{ animationDelay: `${0.3 + i * 0.5}s` }}>
              {m}
            </p>
          ))}
          <figure className={`${s.in} ${s.photo}`} style={{ animationDelay: "2.3s" }}>
            <Portrait view={view} t={t} blankClass={s.blank} sizes="(max-width: 560px) 70vw, 340px" />
          </figure>
          <p className={s.out} style={{ animationDelay: "2.9s" }}>
            {en ? "Congrats!!! 🎉 Wouldn't miss it" : "Chúc mừng nha!!! 🎉 Nhất định phải đi rồi"}
            <small>{en ? "Seen" : "Đã xem"} ✓✓</small>
          </p>
          <p className={s.typing} style={{ animationDelay: "3.3s" }} aria-hidden>
            <i />
            <i />
            <i />
          </p>
        </section>
        <div className={s.bubbleCard}>
          <Details view={view} t={t} s={s} />
        </div>
        <div className={s.bubbleCard}>
          <Countdown view={view} t={t} s={s} />
        </div>
        <div className={s.bubbleCard}>
          <Album view={view} t={t} s={s} n={4} />
        </div>
        <div className={s.bubbleCard}>
          <Letter view={view} t={t} s={s} />
        </div>
      </main>
      <Bar view={view} t={t} s={s} />
    </div>
  );
}

const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
