"use client";

/* "Viewfinder" template: the invite seen through a camera at a graduation photoshoot.
   Blinking REC, focus brackets, exposure readout, a countdown shown as a timecode
   and a black and white contact sheet with the picked frame circled in red. */
import { Chakra_Petch, JetBrains_Mono } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { useCountdown } from "@/lib/hooks";
import Pic, { type Shot } from "../shared/Pic";
import { CalendarIcon, ChatIcon, PinIcon } from "../shared/icons";
import AddToCalendar from "../shared/AddToCalendar";
import { tr } from "@/lib/i18n";
import { text } from "./text";
import s from "./viewfinder.module.css";
import Intro from "./Intro";

const head = Chakra_Petch({ subsets: ["latin", "vietnamese"], weight: ["500", "700"], variable: "--f-head" });
const mono = JetBrains_Mono({ subsets: ["latin", "vietnamese"], weight: ["400", "700"], variable: "--f-mono" });

export default function ViewfinderCard({ view }: { view: InviteView }) {
  const { graduate: g, date: d, event: e, photos, links } = view;
  const t = tr(text, view.lang);
  const { units, done } = useCountdown(d.iso, view.lang);
  const portrait: Shot = { ...photos.portrait, caption: t.portrait(g.name) };
  const shots = photos.gallery.slice(0, 6);
  const timecode = units.map(([v]) => v).join(":");

  return (
    <div className={`${s.root} ${head.variable} ${mono.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <header className={s.status} aria-hidden>
          <span className={s.rec}>
            <i /> REC
          </span>
          <span>{done ? "00:00:00:00" : timecode}</span>
          <span className={s.batt}>
            <i />
          </span>
        </header>

        <figure className={s.vf}>
          <div className={s.frame}>
            <Pic shot={portrait} sizes="(max-width: 560px) 92vw, 520px" priority blankClass={s.blank} />
            <span className={`${s.cr} ${s.tl}`} aria-hidden />
            <span className={`${s.cr} ${s.tr}`} aria-hidden />
            <span className={`${s.cr} ${s.bl}`} aria-hidden />
            <span className={`${s.cr} ${s.br}`} aria-hidden />
            <span className={s.thirds} aria-hidden />
            <span className={s.focus} aria-hidden />
            <span className={s.af} aria-hidden>
              AF-C ● {g.shortName}
            </span>
            <span className={s.exif} aria-hidden>
              <b>ISO 100</b>
              <b>f/1.8</b>
              <b>1/250</b>
              <b>±0.0</b>
            </span>
          </div>
          <figcaption className={s.sr}>{portrait.caption}</figcaption>
        </figure>

        <section className={s.intro}>
          <p className={s.kicker}>{t.kicker}</p>
          <h1>
            {t.title}
            <span>{t.of(g.shortName)}</span>
          </h1>
          <p className={s.guestLine}>
            {t.missing} <strong>{view.guest.label}</strong>
          </p>
          <p className={s.msg}>{view.message}</p>
        </section>

        <section className={s.panel} aria-labelledby="ok-info">
          <h2 id="ok-info" className={s.h2}>
            {t.specs}
          </h2>
          <dl>
            <div>
              <dt>{t.shootDate}</dt>
              <dd>
                {d.weekday}, {d.short}
              </dd>
            </div>
            <div>
              <dt>{t.time}</dt>
              <dd>
                {d.time} {d.daypart}
                <small>{t.until(d.endTime)}</small>
              </dd>
            </div>
            <div>
              <dt>{t.place}</dt>
              <dd>
                {e.venue}
                <small>{e.address}</small>
              </dd>
            </div>
            <div>
              <dt>{t.subject}</dt>
              <dd>
                {g.name}
                <small>{g.degree}</small>
              </dd>
            </div>
          </dl>
        </section>

        <section className={s.count} aria-label={t.countdown}>
          <h2 className={s.h2}>{done ? t.done : t.startsIn}</h2>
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
          <section className={s.sheet}>
            <h2 className={s.h2}>{t.sheet}</h2>
            <div className={s.grid}>
              {shots.map((sh, i) => (
                <figure key={i} className={i === 1 ? s.pick : undefined}>
                  <Pic shot={sh} sizes="(max-width: 560px) 30vw, 170px" blankClass={s.blank} />
                  <figcaption>
                    <b>{String(i + 1).padStart(2, "0")}A</b> {sh.caption}
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        <section className={s.note}>
          <h2 className={s.h2}>{t.notes}</h2>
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
