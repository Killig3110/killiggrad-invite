"use client";

/* "Mixtape" template: a 90s cassette labelled with the guest's name, the tracklist is the event details, plus a VHS frame. */
import { useState } from "react";
import { Be_Vietnam_Pro, Bungee, Patrick_Hand, VT323 } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { useCountdown } from "@/lib/hooks";
import Pic from "../shared/Pic";
import s from "./mixtape.module.css";
import AddToCalendar from "../shared/AddToCalendar";

const body = Be_Vietnam_Pro({ subsets: ["latin", "vietnamese"], weight: ["400", "700"], variable: "--f-body" });
const fat = Bungee({ subsets: ["latin", "vietnamese"], weight: "400", variable: "--f-fat" });
const hand = Patrick_Hand({ subsets: ["latin", "vietnamese"], weight: "400", variable: "--f-hand" });
const vhs = VT323({ subsets: ["latin", "vietnamese"], weight: "400", variable: "--f-vhs" });

export default function MixtapeCard({ view }: { view: InviteView }) {
  const { graduate: g, date: d, event: e, photos, links } = view;
  const { units } = useCountdown(d.iso);
  const [stopped, setStopped] = useState(false);
  const reel = photos.gallery.slice(0, 5);
  const tracks = [
    { title: `${d.weekday}, ${d.short}`, sub: "ngày lễ", len: "3:16" },
    { title: `${d.time} ${d.daypart}`, sub: "tới sớm chụp ảnh nha", len: "4:02" },
    { title: e.venue, sub: e.address, len: "3:45" },
    { title: `Có ${view.guest.call} ở đó`, sub: "bài quan trọng nhất", len: "∞" },
  ];

  return (
    <div className={`${s.root} ${body.variable} ${fat.variable} ${hand.variable} ${vhs.variable}`}>
      <main className={s.card}>
        <div className={s.stripes} />
        <section className={s.top}>
          <small>một cuộn băng gửi riêng</small>
          <h1>Mixtape tốt nghiệp</h1>
        </section>

        <section>
          <div
            role="button"
            tabIndex={0}
            className={`${s.tape} ${stopped ? s.stop : ""}`}
            onClick={() => setStopped((v) => !v)}
            onKeyDown={(ev) => {
              if (ev.key === "Enter" || ev.key === " ") {
                ev.preventDefault();
                setStopped((v) => !v);
              }
            }}
            aria-pressed={stopped}
            aria-label={stopped ? "Cho băng chạy tiếp" : "Dừng băng"}
          >
            <div className={s.lab}>
              <span className={s.side}>A</span>
              <div className={s.t}>
                Gửi {view.guest.raw} ♪ từ {g.shortName}
              </div>
            </div>
            <div className={s.win}>
              <div className={s.reel} />
              <div className={`${s.reel} ${s.r}`} />
            </div>
          </div>
        </section>

        <section className={s.who}>
          <b>{g.name}</b>
          <p>
            {g.degree} · Class of {g.classOf}
          </p>
        </section>

        <div className={s.msg}>
          <b>{view.guest.label} ơi,</b>
          {view.message}
        </div>

        <section className={s.tl}>
          <h2>Mặt A</h2>
          <ol>
            {tracks.map((t, i) => (
              <li key={i}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <b>{t.title}</b>
                  <small>{t.sub}</small>
                </div>
                <em>{t.len}</em>
              </li>
            ))}
          </ol>
          <div className={s.cd} aria-label="Đếm ngược tới ngày lễ">
            {units.slice(0, 3).map(([v, l]) => (
              <span key={l} className={s.unit}>
                <span>{v}</span>
                <small>{l}</small>
              </span>
            ))}
          </div>
        </section>

        {reel.length > 0 && (
          <section className={s.vhs}>
            <h2>Băng hình kỷ niệm</h2>
            <div className={s.reelx} tabIndex={0} aria-label="Băng hình kỷ niệm, vuốt ngang để xem">
              {reel.map((sh, i) => (
                <figure className={s.vf} key={i}>
                  <Pic shot={sh} sizes="(max-width: 520px) 78vw, 380px" blankClass={s.blank} />
                  <span className={s.pl}>▶ PLAY</span>
                  <span className={s.cp}>{sh.caption}</span>
                  <span className={s.tc}>
                    0{i}:{String(14 + i * 7).padStart(2, "0")}:32
                  </span>
                </figure>
              ))}
            </div>
          </section>
        )}

        <section className={s.notes}>
          <h2>Lời bìa băng</h2>
          <div className={s.paper}>
            <p>{view.letter}</p>
            <p className={s.sig}>{g.shortName}</p>
          </div>
        </section>
      </main>

      <nav className={s.bar} aria-label="Hành động">
        <div>
          <AddToCalendar links={links}>
            Lưu lịch
          </AddToCalendar>
          <a href={links.map} target="_blank" rel="noopener noreferrer">
            Chỉ đường
          </a>
          {links.contact && (
            <a className={s.go} href={links.contact} target="_blank" rel="noopener noreferrer">
              {links.contactLabel}
            </a>
          )}
        </div>
      </nav>
    </div>
  );
}
