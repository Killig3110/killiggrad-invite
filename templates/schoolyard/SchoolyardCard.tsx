"use client";

/* "Schoolyard" template: flame-tree flowers, sunshine, blue sky, white school uniforms. Bright and full of school spirit.
   Petals fall gently at the top of the page (off when the device prefers reduced motion). */
import { Baloo_2, Nunito, Pangolin } from "next/font/google";
import type { CSSProperties } from "react";
import type { InviteView } from "@/lib/view";
import { useCountdown } from "@/lib/hooks";
import Pic, { type Shot } from "../shared/Pic";
import { CalendarIcon, ChatIcon, PinIcon } from "../shared/icons";
import s from "./schoolyard.module.css";
import AddToCalendar from "../shared/AddToCalendar";

const head = Baloo_2({ subsets: ["latin", "vietnamese"], weight: ["600", "800"], variable: "--f-head" });
const body = Nunito({ subsets: ["latin", "vietnamese"], weight: ["400", "700"], variable: "--f-body" });
const hand = Pangolin({ subsets: ["latin", "vietnamese"], weight: "400", variable: "--f-hand" });

// Position, delay and size of each petal (fixed so the server and the browser render the same)
const PETALS = [
  [6, 0, 1], [18, 3.2, 0.8], [31, 1.4, 1.1], [44, 4.6, 0.9], [57, 2.2, 1], [69, 5.4, 0.85], [81, 0.8, 1.15], [92, 3.8, 0.9],
];

/** A cluster of flame-tree flowers drawn in SVG */
function Flower({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden>
      {[0, 72, 144, 216, 288].map((r) => (
        <ellipse key={r} cx="50" cy="28" rx="14" ry="22" transform={`rotate(${r} 50 50)`} fill="#ef4a2b" />
      ))}
      <circle cx="50" cy="50" r="9" fill="#ffc531" />
    </svg>
  );
}

export default function SchoolyardCard({ view }: { view: InviteView }) {
  const { graduate: g, date: d, event: e, photos, links } = view;
  const { units, done } = useCountdown(d.iso);
  const portrait: Shot = { ...photos.portrait, caption: `Ảnh tốt nghiệp của ${g.name}` };
  const shots = photos.gallery.slice(0, 6);

  return (
    <div className={`${s.root} ${head.variable} ${body.variable} ${hand.variable}`}>
      <main className={s.card}>
        <section className={s.sky}>
          <div className={s.sun} aria-hidden />
          <div className={s.petals} aria-hidden>
            {PETALS.map(([left, delay, size], i) => (
              <i key={i} style={{ left: `${left}%`, animationDelay: `${delay}s`, "--k": size } as CSSProperties} />
            ))}
          </div>
          <Flower className={`${s.fl} ${s.fl1}`} />
          <Flower className={`${s.fl} ${s.fl2}`} />
          <p className={s.season}>Mùa phượng {d.year}</p>
          <h1>
            Ngày tui
            <span>ra trường!</span>
          </h1>
          <p className={s.lead}>
            {g.name} · {g.degree}
          </p>
        </section>

        <section className={s.hello}>
          <span className={s.chip}>Thư mời gửi riêng</span>
          <strong>{view.guest.label}</strong>
          <p>{view.message}</p>
        </section>

        <figure className={s.portrait}>
          <div className={s.frame}>
            <Pic shot={portrait} sizes="(max-width: 560px) 86vw, 480px" priority blankClass={s.blank} />
          </div>
          <Flower className={s.badge} />
          <figcaption>
            Tân cử nhân <b>{g.shortName}</b>
            <small>
              {g.school} · Khoá {g.classOf}
            </small>
          </figcaption>
        </figure>

        <section className={s.board} aria-labelledby="st-info">
          <h2 id="st-info">Bảng tin sân trường</h2>
          <ul>
            <li>
              <span className={s.ic}>
                <CalendarIcon />
              </span>
              <div>
                <b>
                  {d.weekday}, {d.short}
                </b>
                <small>ngày lễ tốt nghiệp</small>
              </div>
            </li>
            <li>
              <span className={s.ic}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </svg>
              </span>
              <div>
                <b>
                  {d.time} {d.daypart}
                </b>
                <small>tới khoảng {d.endTime}, nhớ tới sớm chụp ảnh nha</small>
              </div>
            </li>
            <li>
              <span className={s.ic}>
                <PinIcon />
              </span>
              <div>
                <b>{e.venue}</b>
                <small>{e.address}</small>
              </div>
            </li>
          </ul>
          <div className={s.count} aria-label="Đếm ngược tới ngày lễ">
            <p>{done ? "Trống trường đã điểm, hẹn gặp nha!" : "Còn bấy nhiêu nữa là trống điểm"}</p>
            {!done && (
              <div>
                {units.map(([v, l]) => (
                  <span key={l}>
                    <b>{v}</b>
                    <small>{l}</small>
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>

        {shots.length > 0 && (
          <section className={s.album}>
            <h2>Ảnh kỷ niệm</h2>
            <div className={s.grid}>
              {shots.map((sh, i) => (
                <figure key={i}>
                  <Pic shot={sh} sizes="(max-width: 560px) 44vw, 250px" blankClass={s.blank} />
                  <figcaption>{sh.caption}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        <section className={s.note}>
          <h2>Lưu bút</h2>
          <p>{view.letter}</p>
          <p className={s.sig}>{g.shortName}</p>
        </section>
      </main>

      <nav className={s.bar} aria-label="Hành động">
        <div>
          <AddToCalendar links={links}>
            <CalendarIcon />
            Lưu lịch
          </AddToCalendar>
          <a href={links.map} target="_blank" rel="noopener noreferrer">
            <PinIcon />
            Chỉ đường
          </a>
          {links.contact && (
            <a className={s.go} href={links.contact} target="_blank" rel="noopener noreferrer">
              <ChatIcon />
              {links.contactLabel}
            </a>
          )}
        </div>
      </nav>
    </div>
  );
}
