"use client";

/* "Neon" template: a night street lit by neon signs. A flickering "Tot nghiep" sign,
   the guest's name in an OPEN-style box, a glowing portrait frame and neon countdown digits. */
import { Manrope, Tilt_Neon, Unbounded } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { useCountdown } from "@/lib/hooks";
import Pic, { type Shot } from "../shared/Pic";
import { CalendarIcon, ChatIcon, PinIcon } from "../shared/icons";
import AddToCalendar from "../shared/AddToCalendar";
import { tr } from "@/lib/i18n";
import { text } from "./text";
import s from "./neon.module.css";
import Intro from "./Intro";

const sign = Tilt_Neon({ subsets: ["latin", "vietnamese"], weight: "400", variable: "--f-sign" });
const head = Unbounded({ subsets: ["latin", "vietnamese"], weight: ["600", "800"], variable: "--f-head" });
const body = Manrope({ subsets: ["latin", "vietnamese"], weight: ["400", "600", "800"], variable: "--f-body" });

export default function NeonCard({ view }: { view: InviteView }) {
  const { graduate: g, date: d, event: e, photos, links } = view;
  const t = tr(text, view.lang);
  const { units, done } = useCountdown(d.iso, view.lang);
  const portrait: Shot = { ...photos.portrait, caption: t.portrait(g.name) };
  const shots = photos.gallery.slice(0, 6);

  return (
    <div className={`${s.root} ${sign.variable} ${head.variable} ${body.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <section className={s.hero}>
          <p className={s.open}>
            <span>{t.invite}</span> {view.guest.label}
          </p>
          <h1 className={s.sign} aria-label={t.sign}>
            <span aria-hidden>
              {t.signParts[0]}
              <i>{t.signParts[1]}</i>
              {t.signParts[2]}
            </span>
            <span aria-hidden className={s.cyan}>
              {t.signEnd}
            </span>
          </h1>
          <p className={s.who}>
            {g.name}
            <small>
              {g.degree} · {t.classOf(g.classOf)}
            </small>
          </p>
        </section>

        <figure className={s.portrait}>
          <div className={s.glow}>
            <Pic shot={portrait} sizes="(max-width: 560px) 84vw, 460px" priority blankClass={s.blank} />
          </div>
          <figcaption className={s.sr}>{portrait.caption}</figcaption>
        </figure>

        <p className={s.msg}>{view.message}</p>

        <section className={s.info} aria-label={t.info}>
          <div className={s.pink}>
            <CalendarIcon />
            <div>
              <small>{t.date}</small>
              <b>
                {d.weekday}, {d.short}
              </b>
            </div>
          </div>
          <div className={s.cyanBox}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            <div>
              <small>{t.time}</small>
              <b>
                {d.time} {d.daypart}
              </b>
              <span>{t.until(d.endTime)}</span>
            </div>
          </div>
          <div className={s.yellow}>
            <PinIcon />
            <div>
              <small>{t.where}</small>
              <b>{e.venue}</b>
              <span>{e.address}</span>
            </div>
          </div>
        </section>

        <section className={s.count} aria-label={t.countdown}>
          <h2>{done ? t.done : t.howLong}</h2>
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
        </section>

        {shots.length > 0 && (
          <section className={s.album}>
            <h2>{t.album}</h2>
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
          <h2>{t.to(view.guest.raw)}</h2>
          <p>{view.letter}</p>
          <p className={s.sig}>{g.shortName}</p>
        </section>
      </main>

      <nav className={s.bar} aria-label={t.actions}>
        <div>
          <AddToCalendar links={links} lang={view.lang}>
            <CalendarIcon />
            {t.saveDate}
          </AddToCalendar>
          <a href={links.map} target="_blank" rel="noopener noreferrer">
            <PinIcon />
            {t.directions}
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
