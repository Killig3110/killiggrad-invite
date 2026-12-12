"use client";

/* Mẫu "Áp phích": poster show diễn in lụa. Chữ thật to, một ảnh lớn hai tông màu,
   khách là "khách mời đặc biệt" trên poster, kèm cuống vé có tên khách. */
import { Anton, Be_Vietnam_Pro, Dancing_Script } from "next/font/google";
import type { CSSProperties } from "react";
import type { InviteView } from "@/lib/view";
import { useCountdown } from "@/lib/hooks";
import Pic, { type Shot } from "../shared/Pic";
import s from "./poster.module.css";
import AddToCalendar from "../shared/AddToCalendar";

const big = Anton({ subsets: ["latin", "vietnamese"], weight: "400", variable: "--f-big" });
const body = Be_Vietnam_Pro({ subsets: ["latin", "vietnamese"], weight: ["400", "600", "800"], variable: "--f-body" });
const script = Dancing_Script({ subsets: ["latin", "vietnamese"], weight: ["700"], variable: "--f-script" });

export default function PosterCard({ view }: { view: InviteView }) {
  const { graduate: g, date: d, event: e, photos, links } = view;
  const { left } = useCountdown(d.iso);
  const days = left === null ? "--" : String(Math.ceil(left / 86400));
  const portrait: Shot = { ...photos.portrait, caption: `Ảnh ${g.name} trên poster` };
  const crew = photos.gallery.slice(0, 4);

  return (
    <div className={`${s.root} ${big.variable} ${body.variable} ${script.variable}`}>
      <main className={s.card}>
        <section className={s.poster}>
          <p className={s.presents}>
            Khoá {g.classOf} trân trọng giới thiệu
          </p>
          <h1 className={s.title}>
            {g.shortName
              .trim()
              .split(/\s+/)
              .map((w, i) => (
                // Mỗi chữ một dòng, tự co giãn cho vừa bề ngang poster (chữ ngắn thì to hơn)
                <span key={i} className={s.l1} style={{ "--n": Math.max(w.length, 3) } as CSSProperties}>
                  {w}
                </span>
              ))}
            <span className={s.l2}>Tốt nghiệp</span>
          </h1>
          <span className={s.live}>Live</span>

          <figure className={s.hero}>
            <Pic shot={portrait} sizes="(max-width: 560px) 100vw, 560px" priority blankClass={s.blank} />
            <div className={s.badge} aria-hidden>
              <span>
                Vào cửa
                <b>tự do</b>
                nhớ cười
              </span>
            </div>
          </figure>


          <div className={s.feat}>
            <small>Khách mời đặc biệt</small>
            <strong>{view.guest.label}</strong>
          </div>

          <dl className={s.facts}>
            <div>
              <dt>Ngày</dt>
              <dd>
                {d.day}.{d.month}
                <small>
                  {d.weekday}, {d.year}
                </small>
              </dd>
            </div>
            <div>
              <dt>Mở màn</dt>
              <dd>
                {d.time}
                <small>
                  {d.daypart}, tới khoảng {d.endTime}
                </small>
              </dd>
            </div>
            <div className={s.wide}>
              <dt>Sân khấu</dt>
              <dd>
                {e.venue}
                <small>{e.address}</small>
              </dd>
            </div>
          </dl>

          <p className={s.tag}>
            Một buổi duy nhất · {g.degree} · {g.school}
          </p>
        </section>

        <section className={s.msg}>
          <p className={s.hi}>{view.guest.label} ơi,</p>
          <p>{view.message}</p>
          <div className={s.count}>
            <b>{days}</b>
            <span>ngày nữa là mở màn</span>
          </div>
        </section>

        <section className={s.ticket} aria-label="Vé mời">
          <div className={s.tmain}>
            <small>Vé mời · một người</small>
            <b>{view.guest.label}</b>
            <span>
              {d.weekday}, {d.short} · {d.time}
            </span>
          </div>
          <div className={s.tstub}>
            <small>Số</small>
            <b>{view.guest.number}</b>
          </div>
        </section>

        {crew.length > 0 && (
          <section className={s.crew}>
            <h2>Hậu trường</h2>
            <div className={s.shots}>
              {crew.map((sh, i) => (
                <figure key={i}>
                  <Pic shot={sh} sizes="(max-width: 560px) 46vw, 260px" blankClass={s.blank} />
                  <figcaption>{sh.caption}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        <section className={s.letter}>
          <h2>Lời từ nhân vật chính</h2>
          <p>{view.letter}</p>
          <p className={s.sig}>{g.shortName}</p>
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
