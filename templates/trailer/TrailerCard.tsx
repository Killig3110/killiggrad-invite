"use client";

/* "Trailer" template: a dark, cinematic movie teaser. Black and white stills with a slow zoom,
   letterbox bars, a premiere schedule, the guest billed as special guest and an end-credits roll. */
import { Anton, Inter, Playfair_Display } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { useCountdown } from "@/lib/hooks";
import Pic, { type Shot } from "../shared/Pic";
import { CalendarIcon, ChatIcon, PinIcon } from "../shared/icons";
import AddToCalendar from "../shared/AddToCalendar";
import s from "./trailer.module.css";

const head = Anton({ subsets: ["latin", "vietnamese"], weight: "400", variable: "--f-head" });
const body = Inter({ subsets: ["latin", "vietnamese"], weight: ["400", "500", "700"], variable: "--f-body" });
const serif = Playfair_Display({ subsets: ["latin", "vietnamese"], weight: ["400", "700"], style: ["italic"], variable: "--f-serif" });

/** Fake timecode for each still, stable between server and browser */
const tc = (i: number) => `00:${String(3 + i * 7).padStart(2, "0")}:${String((i * 23 + 11) % 60).padStart(2, "0")}`;

export default function TrailerCard({ view }: { view: InviteView }) {
  const { graduate: g, date: d, event: e, photos, links } = view;
  const { units, done } = useCountdown(d.iso);
  const portrait: Shot = { ...photos.portrait, caption: `Ảnh tốt nghiệp của ${g.name}` };
  const stills = photos.gallery.slice(0, 5);
  const hero: Shot = stills[0] ?? portrait;

  return (
    <div className={`${s.root} ${head.variable} ${body.variable} ${serif.variable}`}>
      <main className={s.card}>
        <section className={s.hero}>
          <div className={s.bg} aria-hidden>
            <Pic shot={hero} sizes="(max-width: 560px) 100vw, 560px" priority blankClass={s.blank} />
          </div>
          <div className={s.heroText}>
            <p className={s.presents}>{g.school.split("(")[0].trim()} giới thiệu</p>
            <p className={s.byline}>Một bộ phim của {g.shortName}</p>
            <h1>
              <span>Tốt</span> <span>nghiệp</span>
            </h1>
            <p className={s.tag}>Bốn năm bấm máy. Một ngày công chiếu.</p>
            <p className={s.soon}>
              Công chiếu <b>{d.day}.{d.month}.{d.year}</b>
            </p>
          </div>
          <span className={s.rating} aria-hidden>
            P
          </span>
        </section>

        <section className={s.ticket}>
          <p className={s.kicker}>Vé mời suất chiếu đặc biệt</p>
          <strong>{view.guest.label}</strong>
          <p>{view.message}</p>
        </section>

        <section className={s.cast} aria-labelledby="tr-cast">
          <div className={s.castPic}>
            <Pic shot={portrait} sizes="(max-width: 560px) 40vw, 220px" blankClass={s.blank} />
          </div>
          <div>
            <h2 id="tr-cast" className={s.label}>
              Vai chính
            </h2>
            <p className={s.star}>{g.name}</p>
            <p className={s.role}>
              trong vai Tân cử nhân
              <small>{g.degree}</small>
            </p>
          </div>
        </section>

        <section className={s.sched} aria-labelledby="tr-sched">
          <h2 id="tr-sched" className={s.label}>
            Lịch chiếu
          </h2>
          <dl>
            <div>
              <dt>Ngày</dt>
              <dd>
                {d.weekday}, {d.short}
              </dd>
            </div>
            <div>
              <dt>Suất</dt>
              <dd>
                {d.time} {d.daypart}
                <small>kết thúc khoảng {d.endTime}</small>
              </dd>
            </div>
            <div>
              <dt>Rạp</dt>
              <dd>
                {e.venue}
                <small>{e.address}</small>
              </dd>
            </div>
          </dl>
          <div className={s.count} aria-label="Đếm ngược tới ngày lễ">
            {done ? (
              <p className={s.label}>Phim đã công chiếu, cảm ơn đã tới xem!</p>
            ) : (
              <>
                <p className={s.label}>Công chiếu sau</p>
                <div>
                  {units.map(([v, l]) => (
                    <span key={l}>
                      <b>{v}</b>
                      <small>{l}</small>
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>

        {stills.length > 0 && (
          <section className={s.stills}>
            <h2 className={s.label}>Cảnh trong phim</h2>
            <div className={s.grid}>
              {stills.map((sh, i) => (
                <figure key={i}>
                  <Pic shot={sh} sizes={i === 0 ? "(max-width: 560px) 92vw, 520px" : "(max-width: 560px) 45vw, 255px"} blankClass={s.blank} />
                  <span className={s.tc} aria-hidden>
                    {tc(i)}
                  </span>
                  <figcaption>{sh.caption}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        <section className={s.note}>
          <h2 className={s.label}>Lời đạo diễn</h2>
          <p>{view.letter}</p>
          <p className={s.sig}>{g.shortName}</p>
        </section>

        <section className={s.credits} aria-label="Danh đề">
          <p>
            <small>Đạo diễn</small>
            {g.shortName}
          </p>
          <p>
            <small>Khách mời đặc biệt</small>
            {view.guest.label}
          </p>
          <p>
            <small>Bối cảnh</small>
            {e.venue}
          </p>
          <p>
            <small>Thời lượng</small>
            Bốn năm, khoá {g.classOf}
          </p>
          <p className={s.end}>Hẹn gặp ở rạp</p>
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
