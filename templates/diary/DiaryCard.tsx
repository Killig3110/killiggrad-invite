"use client";

/* "Diary" template: a scrapbook on grid paper, cut-out photos, tape, stickers, sticky notes. */
import { Baloo_2, Be_Vietnam_Pro, Patrick_Hand } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { useCountdown } from "@/lib/hooks";
import Pic, { type Shot } from "../shared/Pic";
import s from "./diary.module.css";
import AddToCalendar from "../shared/AddToCalendar";
import { tr } from "@/lib/i18n";
import { text } from "./text";
import Intro from "./Intro";

const body = Be_Vietnam_Pro({ subsets: ["latin", "vietnamese"], weight: ["400", "600"], variable: "--f-body" });
const fat = Baloo_2({ subsets: ["latin", "vietnamese"], weight: ["600", "800"], variable: "--f-fat" });
const hand = Patrick_Hand({ subsets: ["latin", "vietnamese"], weight: "400", variable: "--f-hand" });

export default function DiaryCard({ view }: { view: InviteView }) {
  const { graduate: g, date: d, event: e, photos, links } = view;
  const { units } = useCountdown(d.iso, view.lang);
  const t = tr(text, view.lang);
  const gallery = photos.gallery;
  const portrait: Shot = { ...photos.portrait, caption: t.portrait(g.name) };
  const side = gallery[1] ?? gallery[0]; // small photo taped at an angle next to the main photo
  const wall = gallery.slice(0, 6);

  return (
    <div className={`${s.root} ${body.variable} ${fat.variable} ${hand.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <section className={s.top}>
          <span className={s.torn}>{t.kicker}</span>
          <h1>
            {t.title1}
            <span>{t.title2}</span>
          </h1>
        </section>

        <section className={s.hero}>
          <figure className={`${s.cut} ${s.a}`}>
            <span className={s.tape} />
            <Pic shot={portrait} sizes="(max-width: 520px) 66vw, 340px" priority blankClass={s.blank} lang={view.lang} />
          </figure>
          {side && (
            <figure className={`${s.cut} ${s.b}`}>
              <span className={`${s.tape} ${s.p}`} />
              <Pic shot={side} sizes="(max-width: 520px) 46vw, 240px" blankClass={s.blank} lang={view.lang} />
            </figure>
          )}
          <div className={`${s.doodle} ${s.d1}`} aria-hidden="true">
            {t.thisIs}
            <br />
            {t.me(g.selfPronoun)}
            <svg width="40" height="50" viewBox="0 0 40 50" fill="none" stroke="#2f5bd3" strokeWidth="2.5" strokeLinecap="round">
              <path d="M30 4C10 10 6 28 14 44M14 44l-6-8M14 44l8-6" />
            </svg>
          </div>
          <svg className={`${s.star} ${s.s1}`} width="46" height="46" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 21l1.6-7L2 9.2l7.1-.6z" fill="#ffe27a" stroke="#22263a" strokeWidth="1.2" strokeLinejoin="round" />
          </svg>
          <svg className={`${s.star} ${s.s2}`} width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="10" fill="#ff8fb1" stroke="#22263a" strokeWidth="1.2" />
            <circle cx="9" cy="10" r="1.2" fill="#22263a" />
            <circle cx="15" cy="10" r="1.2" fill="#22263a" />
            <path d="M8 14.5c2 2.2 6 2.2 8 0" stroke="#22263a" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          </svg>
          <div className={s.label}>Class of {g.classOf}</div>
        </section>

        <section className={s.name}>
          <b>{g.name}</b>
          <p>
            {g.degree}, {g.school}
          </p>
        </section>

        <div className={s.say}>
          <b>{t.hey(view.guest.raw)}</b>
          {view.message}
        </div>

        <section>
          <div className={s.notes}>
            <div className={s.pi}>
              <small>{t.dateLabel}</small>
              <b>
                {d.weekday} {d.short}
              </b>
            </div>
            <div className={s.pi}>
              <small>{t.timeLabel}</small>
              <b>
                {d.time} {d.daypart}
              </b>
              <span>{t.comeEarly}</span>
            </div>
            <div className={s.pi}>
              <small>{t.placeLabel}</small>
              <b>{e.venue}</b>
              <span>{e.address}</span>
            </div>
          </div>
          <div className={s.cd} aria-label={t.countdown}>
            {units.slice(0, 3).map(([v, l]) => (
              <div key={l}>
                <strong>{v}</strong>
                <small>{l}</small>
              </div>
            ))}
          </div>
        </section>

        {wall.length > 0 && (
          <section className={s.wall}>
            <h2>
              {t.wall1}
              <span>{t.wall2}</span>
            </h2>
            <div className={s.grid}>
              {wall.map((sh, i) => (
                <figure className={s.cut} key={i}>
                  <Pic shot={sh} sizes="(max-width: 520px) 30vw, 160px" blankClass={s.blank} lang={view.lang} />
                  <figcaption>{sh.caption}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        <div className={s.letter}>
          <span className={`${s.tape} ${s.m}`} />
          <p>{view.letter}</p>
          <p className={s.sig}>{g.shortName}</p>
        </div>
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
              {t.coming}
            </a>
          )}
        </div>
      </nav>
    </div>
  );
}
