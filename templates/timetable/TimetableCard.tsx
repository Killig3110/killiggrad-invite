"use client";

/* "Timetable" template: a pastel study corner. The guest's name is on the notebook label, the event day is the highlighted
   cell in the weekly timetable, with a playful report card and a note in red ink like a teacher's comment. */
import { Itim, Lexend } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { useCountdown } from "@/lib/hooks";
import Pic, { type Shot } from "../shared/Pic";
import s from "./timetable.module.css";
import AddToCalendar from "../shared/AddToCalendar";

const body = Lexend({ subsets: ["latin", "vietnamese"], weight: ["400", "600", "800"], variable: "--f-body" });
const hand = Itim({ subsets: ["latin", "vietnamese"], weight: "400", variable: "--f-hand" });

const WEEK = ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ Nhật"];
const SHORT = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const PASTEL = ["#cfe8ff", "#ddd5ff", "#c8f2e1", "#ffd9c7", "#fff1a8", "#ffd6e8", "#d9f2ff"];

export default function TimetableCard({ view }: { view: InviteView }) {
  const { graduate: g, date: d, event: e, photos, links } = view;
  const { left } = useCountdown(d.iso);
  const days = left === null ? "--" : String(Math.ceil(left / 86400));
  const portrait: Shot = { ...photos.portrait, caption: `Ảnh thẻ của ${g.name}` };
  const shots = photos.gallery.slice(0, 4);
  const dayIdx = Math.max(0, WEEK.findIndex((w) => w.toLowerCase() === d.weekday.toLowerCase()));
  const grades = [
    ["Chạy deadline", "10"],
    ["Thức khuya code bài", "10"],
    ["Tình bạn", "A+"],
    [`Có ${view.guest.call} tới dự lễ`, "chờ điểm"],
  ];

  return (
    <div className={`${s.root} ${body.variable} ${hand.variable}`}>
      <main className={s.card}>
        <header className={s.top}>
          <small>Học kỳ cuối · Khoá {g.classOf}</small>
          <h1>Thời khoá biểu</h1>
          <p>tuần lễ tốt nghiệp của {g.shortName}</p>
        </header>

        <section className={s.label} aria-label="Nhãn vở">
          <div className={s.labIn}>
            <b className={s.labTitle}>Nhãn vở</b>
            <p>
              <span>Họ tên:</span>
              <strong>{view.guest.label}</strong>
            </p>
            <p>
              <span>Lớp:</span>
              <em>Khách mời đặc biệt</em>
            </p>
            <p>
              <span>Môn:</span>
              <em>Lễ tốt nghiệp của {g.shortName}</em>
            </p>
          </div>
        </section>

        <p className={s.msg}>{view.message}</p>

        <section className={s.week} aria-labelledby="timetable-week">
          <h2 id="timetable-week">Tuần này có gì?</h2>
          <ol className={s.days}>
            {SHORT.map((t, i) => (
              <li key={t} className={i === dayIdx ? s.today : ""} style={{ background: i === dayIdx ? undefined : PASTEL[i] }}>
                <span>{t}</span>
                {i === dayIdx && <small>{d.day}</small>}
              </li>
            ))}
          </ol>
          <div className={s.slot}>
            <div className={s.slotHead}>
              <span>
                {d.weekday}, {d.short}
              </span>
              <span className={s.star}>★ Tiết đặc biệt</span>
            </div>
            <p className={s.subject}>{e.title}</p>
            <dl>
              <dt>Giờ vào lớp</dt>
              <dd>
                {d.time} {d.daypart}
                <small>tan lớp khoảng {d.endTime}</small>
              </dd>
              <dt>Phòng học</dt>
              <dd>
                {e.venue}
                <small>{e.address}</small>
              </dd>
            </dl>
          </div>
          <p className={s.count}>
            <b>{days}</b> ngày nữa là tới tiết này
          </p>
        </section>

        <section className={s.report} aria-labelledby="timetable-report">
          <div className={s.photo}>
            <Pic shot={portrait} sizes="120px" priority blankClass={s.blank} />
          </div>
          <div className={s.repBody}>
            <h2 id="timetable-report">Học bạ</h2>
            <p className={s.who}>
              {g.name}
              <small>{g.degree}</small>
            </p>
          </div>
          <table className={s.grades}>
            <tbody>
              {grades.map(([m, p]) => (
                <tr key={m}>
                  <td>{m}</td>
                  <td>{p}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className={s.result}>
            Xếp loại: <b>Đủ điều kiện tốt nghiệp</b>
          </p>
          <span className={s.seal} aria-hidden>
            Đã duyệt
          </span>
        </section>

        {shots.length > 0 && (
          <section className={s.album}>
            <h2>Ảnh lớp mình</h2>
            <div className={s.grid}>
              {shots.map((sh, i) => (
                <figure key={i} style={{ background: PASTEL[(i + 1) % PASTEL.length] }}>
                  <Pic shot={sh} sizes="(max-width: 560px) 44vw, 250px" blankClass={s.blank} />
                  <figcaption>{sh.caption}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        <section className={s.remark}>
          <h2>Lời phê</h2>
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
