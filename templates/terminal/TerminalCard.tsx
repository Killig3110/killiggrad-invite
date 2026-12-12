"use client";

/* "Terminal" template: the card is a terminal window. Each command prints part of the details,
   and the guest gets "sudo"-added to the guest list. Made for IT people. */
import { JetBrains_Mono } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { useCountdown } from "@/lib/hooks";
import Pic, { type Shot } from "../shared/Pic";
import s from "./terminal.module.css";
import AddToCalendar from "../shared/AddToCalendar";
import { tr } from "@/lib/i18n";
import { text } from "./text";
import Intro from "./Intro";

const mono = JetBrains_Mono({ subsets: ["latin", "vietnamese"], weight: ["400", "700"], variable: "--f-mono" });

/** "Ảnh: Bên dòng suối" -> "ben-dong-suoi.jpg", to look like a file name */
const fileName = (t: string, i: number, fallback = "anh") =>
  (t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || `${fallback}-${i + 1}`) + ".jpg";

function Cmd({ children, delay = 0, dir }: { children: string; delay?: number; dir: string }) {
  return (
    <p className={s.cmd} style={{ animationDelay: `${delay}ms` }}>
      <span className={s.ps}>~/{dir} $</span> {children}
    </p>
  );
}

export default function TerminalCard({ view }: { view: InviteView }) {
  const { graduate: g, date: d, event: e, photos, links } = view;
  const { units, done } = useCountdown(d.iso, view.lang);
  const t = tr(text, view.lang);
  const dir = t.dir;
  const portrait: Shot = { ...photos.portrait, caption: t.portrait(g.name) };
  const shots = photos.gallery.slice(0, 6);
  const user = fileName(g.shortName, 0).replace(/\.jpg$/, "");
  const commits = ["a3f9c1e", "7be20d4", "51c08aa", "2d6e913", "0000001"].map((h, i) => [h, t.commits[i](g.classOf), i === 0 ? "HEAD -> main" : ""]);

  return (
    <div className={`${s.root} ${mono.variable}`}>
      <Intro view={view} />
      <main className={s.win}>
        <header className={s.bar}>
          <span className={s.dots} aria-hidden>
            <i />
            <i />
            <i />
          </span>
          <span className={s.title}>
            {user}@{dir}: ~
          </span>
        </header>

        <div className={s.body}>
          <h1 className={s.head}>
            <small>{t.comment}</small>
            {t.title}
            <span className={s.blink}>_</span>
          </h1>

          <Cmd dir={dir}>whoami</Cmd>
          <div className={s.out} style={{ animationDelay: "150ms" }}>
            <b className={s.name}>{g.name}</b>
            <span className={s.dim}>
              {g.degree} · {g.school} · {t.classOf(g.classOf)}
            </span>
          </div>

          <Cmd delay={300} dir={dir}>{`sudo invite --guest "${view.guest.raw}"`}</Cmd>
          <div className={s.out} style={{ animationDelay: "450ms" }}>
            <span className={s.ok}>{t.added}</span>
            <div className={s.guest}>
              <small>{t.guestNo(view.guest.number)}</small>
              <strong>{view.guest.label}</strong>
            </div>
            <p className={s.msg}>{view.message}</p>
          </div>

          <Cmd delay={600} dir={dir}>{`open ${t.portraitFile}`}</Cmd>
          <figure className={s.photo} style={{ animationDelay: "750ms" }}>
            <Pic shot={portrait} sizes="(max-width: 620px) 92vw, 560px" priority blankClass={s.blank} lang={view.lang} />
            <figcaption>{t.portraitCaption}</figcaption>
          </figure>

          <Cmd delay={900} dir={dir}>
            {t.infoCmd}
          </Cmd>
          <dl className={s.info} style={{ animationDelay: "1050ms" }}>
            <dt>{t.keyDate}</dt>
            <dd>
              {d.weekday}, {d.short}
            </dd>
            <dt>{t.keyTime}</dt>
            <dd>
              {d.time} {d.daypart} <span className={s.dim}>{t.until(d.endTime)}</span>
            </dd>
            <dt>{t.keyPlace}</dt>
            <dd>
              {e.venue}
              <span className={s.dim}>{e.address}</span>
            </dd>
          </dl>

          <Cmd delay={1200} dir={dir}>
            countdown
          </Cmd>
          <div className={s.count} style={{ animationDelay: "1350ms" }} aria-label={t.countdown}>
            {done ? (
              <span className={s.ok}>{t.done}</span>
            ) : (
              units.map(([v, l]) => (
                <span key={l} className={s.unit}>
                  <b>{v}</b>
                  <small>{l}</small>
                </span>
              ))
            )}
          </div>

          <Cmd delay={1500} dir={dir}>
            git log --oneline
          </Cmd>
          <ol className={s.log} style={{ animationDelay: "1650ms" }}>
            {commits.map(([h, m, ref]) => (
              <li key={h}>
                <span className={s.hash}>{h}</span> {ref && <span className={s.ref}>({ref})</span>} {m}
              </li>
            ))}
          </ol>

          {shots.length > 0 && (
            <>
              <Cmd delay={1800} dir={dir}>{`ls ${t.memoriesDir}`}</Cmd>
              <ul className={s.files} style={{ animationDelay: "1950ms" }}>
                {shots.map((sh, i) => (
                  <li key={i}>
                    <Pic shot={sh} sizes="(max-width: 620px) 45vw, 270px" blankClass={s.blank} lang={view.lang} />
                    <span>{fileName(sh.caption, i, t.photo)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}

          <Cmd delay={2100} dir={dir}>{`cat ${t.letterFile}`}</Cmd>
          <div className={s.letter} style={{ animationDelay: "2250ms" }}>
            <p>
              <span className={s.dim}>{t.to(view.guest.raw)}</span>
            </p>
            <p>{view.letter}</p>
            <p className={s.sig}>-- {g.shortName}</p>
          </div>

          <p className={s.cmd} style={{ animationDelay: "2400ms" }}>
            <span className={s.ps}>~/{dir} $</span> <span className={s.cursor} aria-hidden />
          </p>
        </div>
      </main>

      <nav className={s.nav} aria-label={t.actions}>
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
