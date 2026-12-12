"use client";

/* "Boarding pass" template: a graduation flight from Student to Bachelor. The guest is a passenger named on the boarding pass,
   a departure board counts down, and memories are postcards along the journey. */
import { Be_Vietnam_Pro, Space_Mono } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { useCountdown } from "@/lib/hooks";
import Pic, { type Shot } from "../shared/Pic";
import { CalendarIcon, ChatIcon, PinIcon } from "../shared/icons";
import s from "./boarding.module.css";
import AddToCalendar from "../shared/AddToCalendar";
import { tr } from "@/lib/i18n";
import { text } from "./text";
import Intro from "./Intro";

const body = Be_Vietnam_Pro({ subsets: ["latin", "vietnamese"], weight: ["400", "600", "800"], variable: "--f-body" });
const mono = Space_Mono({ subsets: ["latin", "vietnamese"], weight: ["400", "700"], variable: "--f-mono" });

/** Decorative barcode: bar widths are derived from the string, so the same name always gives the same code. */
function Barcode({ seed }: { seed: string }) {
  let h = 17;
  const bars: { x: number; w: number }[] = [];
  let x = 0;
  for (let i = 0; i < 46; i++) {
    h = (h * 31 + seed.charCodeAt(i % seed.length)) % 9973;
    const w = 1 + (h % 3);
    bars.push({ x, w });
    x += w + 1 + ((h >> 3) % 2);
  }
  return (
    <svg className={s.code} viewBox={`0 0 ${x} 40`} preserveAspectRatio="none" aria-hidden>
      {bars.map((b, i) => (
        <rect key={i} x={b.x} width={b.w} height="40" />
      ))}
    </svg>
  );
}

export default function BoardingCard({ view }: { view: InviteView }) {
  const { graduate: g, date: d, event: e, photos, links } = view;
  const { units, done } = useCountdown(d.iso, view.lang);
  const t = tr(text, view.lang);
  const portrait: Shot = { ...photos.portrait, caption: t.captainPhoto(g.name) };
  const stops = photos.gallery.slice(0, 6);
  const flight = `TN${g.classOf}`;
  const seat = `${(Number(view.guest.number) % 30) + 1}${"ABCDEF"[Number(view.guest.number) % 6]}`;

  return (
    <div className={`${s.root} ${body.variable} ${mono.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <header className={s.top}>
          <span className={s.logo} aria-hidden>
            ✈
          </span>
          <div>
            <small>{t.airline}</small>
            <h1>{t.title}</h1>
          </div>
        </header>

        <section className={s.pass} aria-label={t.title}>
          <div className={s.route}>
            <div>
              <b>{t.from[0]}</b>
              <small>{t.from[1]}</small>
            </div>
            <div className={s.plane} aria-hidden>
              <span />✈<span />
            </div>
            <div>
              <b>{t.to[0]}</b>
              <small>{t.to[1]}</small>
            </div>
          </div>

          <div className={s.passenger}>
            <small>{t.passenger}</small>
            <strong>{view.guest.label}</strong>
          </div>

          <dl className={s.grid}>
            <div>
              <dt>{t.flight}</dt>
              <dd>{flight}</dd>
            </div>
            <div>
              <dt>{t.date}</dt>
              <dd>{d.short}</dd>
            </div>
            <div>
              <dt>{t.departs}</dt>
              <dd>{d.time}</dd>
            </div>
            <div>
              <dt>{t.seat}</dt>
              <dd>{seat}</dd>
            </div>
            <div className={s.wide}>
              <dt>{t.gate}</dt>
              <dd>
                {e.venue}
                <small>{e.address}</small>
              </dd>
            </div>
          </dl>

          <div className={s.tear} aria-hidden />

          <div className={s.stub}>
            <div>
              <small>{t.class}</small>
              <b>{t.vip}</b>
              <small>{t.ticketNo(`${flight}-${view.guest.number}`)}</small>
            </div>
            <Barcode seed={view.guest.raw + view.guest.number} />
          </div>
        </section>

        <section className={s.note}>
          <p className={s.hi}>{t.hi(view.guest.label)}</p>
          <p>{view.message}</p>
        </section>

        <section className={s.board} aria-label={t.board}>
          <h2>{t.departures}</h2>
          <div className={s.row}>
            <span>{d.time}</span>
            <span>{flight}</span>
            <span className={s.dest}>{t.destination}</span>
            <span className={s.on}>{t.onTime}</span>
          </div>
          <p className={s.when}>
            {t.when(d.weekday, d.short, d.time, d.daypart, d.endTime)}
          </p>
          <div className={s.flaps} aria-label={t.countdown}>
            {done ? (
              <p className={s.on}>{t.takeOff}</p>
            ) : (
              units.map(([v, l]) => (
                <span key={l} className={s.flap}>
                  <b>{v}</b>
                  <small>{l}</small>
                </span>
              ))
            )}
          </div>
        </section>

        <section className={s.captain}>
          <figure>
            <Pic shot={portrait} sizes="(max-width: 560px) 92vw, 520px" priority blankClass={s.blank} lang={view.lang} />
            <figcaption>
              <small>{t.captain}</small>
              <b>{g.name}</b>
              <span>
                {g.degree} · {g.school}
              </span>
            </figcaption>
          </figure>
        </section>

        {stops.length > 0 && (
          <section className={s.trip}>
            <h2>{t.journey}</h2>
            <div className={s.cards} tabIndex={0} aria-label={t.journeyHint}>
              {stops.map((sh, i) => (
                <figure key={i} className={s.post}>
                  <Pic shot={sh} sizes="(max-width: 560px) 62vw, 260px" blankClass={s.blank} lang={view.lang} />
                  <figcaption>{sh.caption}</figcaption>
                  <span className={s.stamp} aria-hidden>
                    {t.leg(i + 1)}
                  </span>
                </figure>
              ))}
            </div>
          </section>
        )}

        <section className={s.letter}>
          <h2>{t.message}</h2>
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
