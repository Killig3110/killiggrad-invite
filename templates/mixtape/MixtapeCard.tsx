"use client";

/* "Mixtape" template: a 90s cassette labelled with the guest's name, the tracklist is the event details, plus a VHS frame. */
import { useState } from "react";
import { Be_Vietnam_Pro, Bungee, Patrick_Hand, VT323 } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { useCountdown } from "@/lib/hooks";
import Pic from "../shared/Pic";
import s from "./mixtape.module.css";
import AddToCalendar from "../shared/AddToCalendar";
import { tr } from "@/lib/i18n";
import { text } from "./text";
import Intro from "./Intro";

const body = Be_Vietnam_Pro({ subsets: ["latin", "vietnamese"], weight: ["400", "700"], variable: "--f-body" });
const fat = Bungee({ subsets: ["latin", "vietnamese"], weight: "400", variable: "--f-fat" });
const hand = Patrick_Hand({ subsets: ["latin", "vietnamese"], weight: "400", variable: "--f-hand" });
const vhs = VT323({ subsets: ["latin", "vietnamese"], weight: "400", variable: "--f-vhs" });

export default function MixtapeCard({ view }: { view: InviteView }) {
  const { graduate: g, date: d, event: e, photos, links } = view;
  const { units } = useCountdown(d.iso, view.lang);
  const t = tr(text, view.lang);
  const [stopped, setStopped] = useState(false);
  const reel = photos.gallery.slice(0, 5);
  const tracks = [
    { title: `${d.weekday}, ${d.short}`, sub: t.ceremonyDay, len: "3:16" },
    { title: `${d.time} ${d.daypart}`, sub: t.comeEarly, len: "4:02" },
    { title: e.venue, sub: e.address, len: "3:45" },
    { title: t.withYou(view.guest.call), sub: t.mostImportant, len: "∞" },
  ];

  return (
    <div className={`${s.root} ${body.variable} ${fat.variable} ${hand.variable} ${vhs.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <div className={s.stripes} />
        <section className={s.top}>
          <small>{t.kicker}</small>
          <h1>{t.title}</h1>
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
            aria-label={stopped ? t.play : t.stop}
          >
            <div className={s.lab}>
              <span className={s.side}>A</span>
              <div className={s.t}>
                {t.label(view.guest.raw, g.shortName)}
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
          <b>{t.hi(view.guest.label)}</b>
          {view.message}
        </div>

        <section className={s.tl}>
          <h2>{t.sideA}</h2>
          <ol>
            {tracks.map((track, i) => (
              <li key={i}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <b>{track.title}</b>
                  <small>{track.sub}</small>
                </div>
                <em>{track.len}</em>
              </li>
            ))}
          </ol>
          <div className={s.cd} aria-label={t.countdown}>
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
            <h2>{t.videos}</h2>
            <div className={s.reelx} tabIndex={0} aria-label={t.videosHint}>
              {reel.map((sh, i) => (
                <figure className={s.vf} key={i}>
                  <Pic shot={sh} sizes="(max-width: 520px) 78vw, 380px" blankClass={s.blank} lang={view.lang} />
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
          <h2>{t.linerNotes}</h2>
          <div className={s.paper}>
            <p>{view.letter}</p>
            <p className={s.sig}>{g.shortName}</p>
          </div>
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
