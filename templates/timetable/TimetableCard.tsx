"use client";

/* "Timetable" template: a pastel study corner. The guest's name is on the notebook label, the event day is the highlighted
   cell in the weekly timetable, with a playful report card and a note in red ink like a teacher's comment. */
import { Itim, Lexend } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { useCountdown } from "@/lib/hooks";
import Pic, { type Shot } from "../shared/Pic";
import s from "./timetable.module.css";
import AddToCalendar from "../shared/AddToCalendar";
import { tr } from "@/lib/i18n";
import { text, allWeekdays } from "./text";
import Intro from "./Intro";

const body = Lexend({ subsets: ["latin", "vietnamese"], weight: ["400", "600", "800"], variable: "--f-body" });
const hand = Itim({ subsets: ["latin", "vietnamese"], weight: "400", variable: "--f-hand" });

const PASTEL = ["#cfe8ff", "#ddd5ff", "#c8f2e1", "#ffd9c7", "#fff1a8", "#ffd6e8", "#d9f2ff"];

export default function TimetableCard({ view }: { view: InviteView }) {
  const { graduate: g, date: d, event: e, photos, links } = view;
  const t = tr(text, view.lang);
  const { left } = useCountdown(d.iso, view.lang);
  const days = left === null ? "--" : String(Math.ceil(left / 86400));
  const portrait: Shot = { ...photos.portrait, caption: t.idPhoto(g.name) };
  const shots = photos.gallery.slice(0, 4);
  const wd = d.weekday.toLowerCase();
  const dayIdx = Math.max(0, ...allWeekdays.map((list) => list.findIndex((w) => w.toLowerCase() === wd)));
  const grades = t.grades(view.guest.call);

  return (
    <div className={`${s.root} ${body.variable} ${hand.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <header className={s.top}>
          <small>{t.term(g.classOf)}</small>
          <h1>{t.title}</h1>
          <p>{t.weekOf(g.shortName)}</p>
        </header>

        <section className={s.label} aria-label={t.label}>
          <div className={s.labIn}>
            <b className={s.labTitle}>{t.label}</b>
            <p>
              <span>{t.nameField}</span>
              <strong>{view.guest.label}</strong>
            </p>
            <p>
              <span>{t.classField}</span>
              <em>{t.classValue}</em>
            </p>
            <p>
              <span>{t.subjectField}</span>
              <em>{t.subjectValue(g.shortName)}</em>
            </p>
          </div>
        </section>

        <p className={s.msg}>{view.message}</p>

        <section className={s.week} aria-labelledby="timetable-week">
          <h2 id="timetable-week">{t.weekHeading}</h2>
          <ol className={s.days}>
            {t.short.map((day, i) => (
              <li key={day} className={i === dayIdx ? s.today : ""} style={{ background: i === dayIdx ? undefined : PASTEL[i] }}>
                <span>{day}</span>
                {i === dayIdx && <small>{d.day}</small>}
              </li>
            ))}
          </ol>
          <div className={s.slot}>
            <div className={s.slotHead}>
              <span>
                {d.weekday}, {d.short}
              </span>
              <span className={s.star}>{t.special}</span>
            </div>
            <p className={s.subject}>{e.title}</p>
            <dl>
              <dt>{t.start}</dt>
              <dd>
                {d.time} {d.daypart}
                <small>{t.end(d.endTime)}</small>
              </dd>
              <dt>{t.room}</dt>
              <dd>
                {e.venue}
                <small>{e.address}</small>
              </dd>
            </dl>
          </div>
          <p className={s.count}>
            <b>{days}</b> {t.daysLeft}
          </p>
        </section>

        <section className={s.report} aria-labelledby="timetable-report">
          <div className={s.photo}>
            <Pic shot={portrait} sizes="120px" priority blankClass={s.blank} lang={view.lang} />
          </div>
          <div className={s.repBody}>
            <h2 id="timetable-report">{t.report}</h2>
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
            <span>
              {t.result} <b>{t.resultValue}</b>
            </span>
            <span className={s.seal} aria-hidden>
              {t.seal}
            </span>
          </p>
        </section>

        {shots.length > 0 && (
          <section className={s.album}>
            <h2>{t.album}</h2>
            <div className={s.grid}>
              {shots.map((sh, i) => (
                <figure key={i} style={{ background: PASTEL[(i + 1) % PASTEL.length] }}>
                  <Pic shot={sh} sizes="(max-width: 560px) 44vw, 250px" blankClass={s.blank} lang={view.lang} />
                  <figcaption>{sh.caption}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        <section className={s.remark}>
          <h2>{t.remark}</h2>
          <p>{view.letter}</p>
          <p className={s.sig}>{g.shortName}</p>
        </section>
      </main>

      <nav className={s.bar} aria-label={t.actions}>
        <div>
          <AddToCalendar links={links} lang={view.lang}>
            {t.saveDate}
          </AddToCalendar>
          <a href={links.map} target="_blank" rel="noopener noreferrer">
            {t.directions}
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
