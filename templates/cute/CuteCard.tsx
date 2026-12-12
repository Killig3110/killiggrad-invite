"use client";

/* "Cute" template: pastel candy colours and a chick wearing a graduation cap. The guest taps to open a gift box.
   The opened state is remembered for the session (useEnvelope). */
import { Baloo_2, Mali, Quicksand } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { useCountdown, useEnvelope } from "@/lib/hooks";
import Pic, { type Shot } from "../shared/Pic";
import s from "./cute.module.css";
import AddToCalendar from "../shared/AddToCalendar";
import { tr } from "@/lib/i18n";
import { text } from "./text";

const head = Baloo_2({ subsets: ["latin", "vietnamese"], weight: ["700", "800"], variable: "--f-head" });
const body = Quicksand({ subsets: ["latin", "vietnamese"], weight: ["500", "700"], variable: "--f-body" });
const hand = Mali({ subsets: ["latin", "vietnamese"], weight: ["500", "600"], variable: "--f-hand" });

/** Chick in a graduation cap, waving */
function Chick({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 160 160" aria-hidden>
      <ellipse cx="80" cy="150" rx="44" ry="6" fill="#000" opacity=".08" />
      <ellipse cx="80" cy="96" rx="52" ry="50" fill="#ffd84d" />
      <ellipse cx="80" cy="108" rx="34" ry="30" fill="#ffe98f" />
      <g className={s.wing}>
        <ellipse cx="130" cy="92" rx="12" ry="20" fill="#ffc81a" transform="rotate(30 130 92)" />
      </g>
      <ellipse cx="30" cy="100" rx="11" ry="18" fill="#ffc81a" transform="rotate(-20 30 100)" />
      <circle cx="62" cy="88" r="6" fill="#3a2e2a" />
      <circle cx="98" cy="88" r="6" fill="#3a2e2a" />
      <circle cx="64" cy="86" r="2" fill="#fff" />
      <circle cx="100" cy="86" r="2" fill="#fff" />
      <ellipse cx="52" cy="102" rx="8" ry="5" fill="#ff9eb5" opacity=".8" />
      <ellipse cx="108" cy="102" rx="8" ry="5" fill="#ff9eb5" opacity=".8" />
      <path d="M72 98 L88 98 L80 108 Z" fill="#ff8a3d" />
      <path d="M68 146 l-6 8 M68 146 l0 9 M68 146 l6 8 M92 146 l-6 8 M92 146 l0 9 M92 146 l6 8" stroke="#ff8a3d" strokeWidth="3" strokeLinecap="round" />
      <path d="M80 30 L132 48 L80 66 L28 48 Z" fill="#3b3355" />
      <rect x="56" y="52" width="48" height="16" rx="4" fill="#3b3355" />
      <path d="M126 50 L126 76" stroke="#ff6f91" strokeWidth="3" />
      <circle cx="126" cy="78" r="5" fill="#ff6f91" />
    </svg>
  );
}

function Gift() {
  return (
    <svg className={s.giftSvg} viewBox="0 0 160 160" aria-hidden>
      <rect x="24" y="70" width="112" height="78" rx="10" fill="#ff8fab" />
      <rect x="72" y="70" width="16" height="78" fill="#ffd84d" />
      <g className={s.lid}>
        <rect x="16" y="50" width="128" height="26" rx="8" fill="#ff6f91" />
        <rect x="72" y="50" width="16" height="26" fill="#ffd84d" />
        <path d="M80 50 C60 20 36 36 56 48 Z M80 50 C100 20 124 36 104 48 Z" fill="#ffd84d" />
      </g>
    </svg>
  );
}

export default function CuteCard({ view }: { view: InviteView }) {
  const { graduate: g, date: d, event: e, photos, links } = view;
  const t = tr(text, view.lang);
  const { units, done } = useCountdown(d.iso, view.lang);
  const { phase, open, reset } = useEnvelope("cute:" + view.guest.raw, 700);
  const portrait: Shot = { ...photos.portrait, caption: t.portrait(g.name) };
  const shots = photos.gallery.slice(0, 6);
  const title = t.title.split(" ");

  if (phase !== "open")
    return (
      <div className={`${s.root} ${head.variable} ${body.variable} ${hand.variable}`}>
        <main className={s.intro}>
          <p className={s.for}>{t.giftFor}</p>
          <h1 className={s.introName}>{view.guest.label}</h1>
          <button type="button" className={`${s.gift} ${phase === "opening" ? s.opening : ""}`} onClick={open} aria-label={t.openAria}>
            <Gift />
          </button>
          <button type="button" className={s.openBtn} onClick={open}>
            {t.open}
          </button>
          <p className={s.from}>{t.from(g.shortName, g.classOf)}</p>
        </main>
      </div>
    );

  return (
    <div className={`${s.root} ${head.variable} ${body.variable} ${hand.variable}`}>
      <main className={s.card}>
        <section className={s.hero}>
          <div className={s.bubble}>
            <b>{t.hey(view.guest.label)}</b>
            {t.come(g.shortName)}
          </div>
          <Chick className={s.chick} />
          <h1 className={s.title} aria-label={t.title}>
            {title.map((word, w) => (
              <span key={w} className={s.word} aria-hidden>
                {word.split("").map((ch, i) => (
                  <span key={i}>{ch}</span>
                ))}
              </span>
            ))}
          </h1>
          <p className={s.sub}>
            {g.name} · {g.degree}
          </p>
        </section>

        <figure className={s.portrait}>
          <span className={`${s.spark} ${s.sp1}`} aria-hidden>
            ✦
          </span>
          <span className={`${s.spark} ${s.sp2}`} aria-hidden>
            ✦
          </span>
          <div className={s.blob}>
            <Pic shot={portrait} sizes="(max-width: 560px) 80vw, 440px" priority blankClass={s.blank} lang={view.lang} />
          </div>
        </figure>

        <p className={s.msg}>{view.message}</p>

        <section className={s.info} aria-label={t.info}>
          <div className={s.pink}>
            <small>{t.when}</small>
            <b>{d.short}</b>
            <span>{d.weekday}</span>
          </div>
          <div className={s.mint}>
            <small>{t.time}</small>
            <b>{d.time}</b>
            <span>
              {t.until(d.daypart, d.endTime)}
            </span>
          </div>
          <div className={s.yellow}>
            <small>{t.where}</small>
            <b>{e.venue}</b>
            <span>{e.address}</span>
          </div>
        </section>

        <section className={s.count} aria-label={t.countdown}>
          {done ? (
            <p>{t.arrived}</p>
          ) : (
            <>
              <p>{t.soon}</p>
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
        </section>

        {shots.length > 0 && (
          <section className={s.album}>
            <h2>{t.album}</h2>
            <div className={s.grid}>
              {shots.map((sh, i) => (
                <figure key={i}>
                  <Pic shot={sh} sizes="(max-width: 560px) 44vw, 250px" blankClass={s.blank} lang={view.lang} />
                  <figcaption>{sh.caption}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        <section className={s.letter}>
          <h2>{t.letter(view.lang === "en" ? view.guest.label : view.guest.raw)}</h2>
          <p>{view.letter}</p>
          <p className={s.sig}>♡ {g.shortName}</p>
        </section>

        <button type="button" className={s.again} onClick={reset}>
          {t.wrap}
        </button>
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
