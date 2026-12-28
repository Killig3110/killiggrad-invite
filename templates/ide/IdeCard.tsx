"use client";

/* "Code editor" template: the invite as a source file in a dark editor. Tabs, line numbers and syntax
   highlighting: the event is a typed object, the guest is passed in as an argument, the countdown is a running
   process in the terminal panel and the build status turns green on the day. */
import type { ReactNode } from "react";
import { Roboto_Mono, IBM_Plex_Sans } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { Album, Bar, Countdown, Letter, Portrait, useKit } from "../shared/Kit";
import s from "./ide.module.css";
import Intro from "./Intro";

const mono = Roboto_Mono({ subsets: ["latin", "vietnamese"], weight: ["400", "700"], variable: "--f-mono" });
const sans = IBM_Plex_Sans({ subsets: ["latin", "vietnamese"], weight: ["400", "600"], variable: "--f-sans" });

const over = {
  vi: { album: "assets/", letter: "README.md", startsIn: "$ npm run graduate  # đang chạy" },
  en: { album: "assets/", letter: "README.md", startsIn: "$ npm run graduate  # running" },
};

const q = (v: string) => JSON.stringify(v);

export default function IdeCard({ view }: { view: InviteView }) {
  const t = useKit(view, over);
  const { graduate: g, date: d, event: e } = view;
  const en = view.lang === "en";
  const lines: ReactNode[] = [
    <>
      <i className={s.k}>import</i> {"{ "}
      <i className={s.f}>celebrate</i>
      {" } "}
      <i className={s.k}>from</i> <i className={s.s}>{q("./life")}</i>;
    </>,
    <></>,
    <i className={s.c}>{en ? "// four years, finally merged" : "// bốn năm, cuối cùng cũng merge"}</i>,
    <>
      <i className={s.k}>const</i> <i className={s.v}>graduation</i> = {"{"}
    </>,
    <>
      {"  "}
      <i className={s.p}>who</i>: <i className={s.s}>{q(g.name)}</i>,
    </>,
    <>
      {"  "}
      <i className={s.p}>degree</i>: <i className={s.s}>{q(g.degree)}</i>,
    </>,
    <>
      {"  "}
      <i className={s.p}>school</i>: <i className={s.s}>{q(g.school)}</i>,
    </>,
    <>
      {"  "}
      <i className={s.p}>date</i>: <i className={s.s}>{q(`${d.weekday}, ${d.short}`)}</i>,
    </>,
    <>
      {"  "}
      <i className={s.p}>time</i>: <i className={s.s}>{q(`${d.time} ${d.daypart}`)}</i>,
    </>,
    <>
      {"  "}
      <i className={s.p}>venue</i>: <i className={s.s}>{q(e.venue)}</i>,
    </>,
    <>
      {"  "}
      <i className={s.p}>address</i>: <i className={s.s}>{q(e.address)}</i>,
    </>,
    <>{"};"}</>,
    <></>,
    <>
      <i className={s.k}>await</i> <i className={s.f}>celebrate</i>(<i className={s.v}>graduation</i>, {"{ "}
      <i className={s.p}>guest</i>: <i className={`${s.s} ${s.hl}`}>{q(view.guest.label)}</i>
      {" }"});
    </>,
  ];
  return (
    <div className={`${s.root} ${mono.variable} ${sans.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <div className={s.tabs}>
          <span className={s.on}>invite.ts</span>
          <span>README.md</span>
          <span>assets/</span>
        </div>
        <section className={s.hero}>
          <figure className={s.avatar}>
            <Portrait view={view} t={t} blankClass={s.blank} sizes="120px" />
          </figure>
          <div>
            <p className={s.branch}>⎇ main · v{d.year}.0.0</p>
            <h1>
              {t.title}
              <span>{t.of(g.shortName)}</span>
            </h1>
            <p className={s.status}>
              <b>✓</b> {en ? "build passing" : "build thành công"}
            </p>
          </div>
        </section>
        <pre className={s.code} aria-label={t.details}>
          {lines.map((l, i) => (
            <span key={i} className={s.line}>
              <em>{i + 1}</em>
              <code>{l}</code>
            </span>
          ))}
        </pre>
        <p className={s.msg}>
          <i className={s.c}>/** </i>
          {view.message}
          <i className={s.c}> */</i>
        </p>

        <div className={s.term}>
          <Countdown view={view} t={t} s={s} />
        </div>
        <Album view={view} t={t} s={s} n={4} label={(i) => `IMG_${String(i + 1).padStart(3, "0")}.jpg `} />
        <Letter view={view} t={t} s={s} />
      </main>
      <Bar view={view} t={t} s={s} />
    </div>
  );
}
