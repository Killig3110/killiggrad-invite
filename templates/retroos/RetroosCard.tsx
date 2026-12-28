"use client";

/* "Retro computer" template: an old-style desktop of an imaginary 90s operating system (not modelled on any real
   one). Bevelled windows: a photo viewer with the portrait, an "Invitation.txt" dialog addressed to the guest with
   OK / Cancel (Cancel is greyed out), a properties window for the details and a progress bar for the countdown. */
import { Anybody, IBM_Plex_Mono } from "next/font/google";
import type { ReactNode } from "react";
import type { InviteView } from "@/lib/view";
import { Album, Bar, Countdown, Details, Letter, Portrait, useKit } from "../shared/Kit";
import s from "./retroos.module.css";
import Intro from "./Intro";

const head = Anybody({ subsets: ["latin", "vietnamese"], weight: ["500", "700", "800"], variable: "--f-head" });
const mono = IBM_Plex_Mono({ subsets: ["latin", "vietnamese"], weight: ["400", "600"], variable: "--f-mono" });

const over = {
  vi: { details: "Thuộc tính", album: "Thư mục ảnh", letter: "GhiChu.txt", startsIn: "Đang tải lễ tốt nghiệp…" },
  en: { details: "Properties", album: "Photos folder", letter: "Notes.txt", startsIn: "Loading graduation…" },
};

function Win({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={`${s.win} ${className ?? ""}`}>
      <div className={s.tb}>
        <span>{title}</span>
        <i aria-hidden>_ □ ×</i>
      </div>
      <div className={s.wb}>{children}</div>
    </div>
  );
}

export default function RetroosCard({ view }: { view: InviteView }) {
  const t = useKit(view, over);
  const { graduate: g, date: d } = view;
  const en = view.lang === "en";
  return (
    <div className={`${s.root} ${head.variable} ${mono.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <div className={s.icons} aria-hidden>
          <span>
            <i className={s.icoDoc} />
            {en ? "Invite" : "Thiệp"}
          </span>
          <span>
            <i className={s.icoFolder} />
            {en ? "Photos" : "Ảnh"}
          </span>
          <span>
            <i className={s.icoBin} />
            {en ? "Exams" : "Đề thi"}
          </span>
        </div>

        <Win title={`${g.shortName}.bmp`} className={s.viewer}>
          <Portrait view={view} t={t} blankClass={s.blank} />
        </Win>

        <Win title={en ? "Invitation.txt" : "LoiMoi.txt"} className={s.dialog}>
          <div className={s.msgRow}>
            <i className={s.info} aria-hidden>
              i
            </i>
            <div>
              <h1>
                {t.title} {t.of(g.shortName)}
              </h1>
              <p>
                {en ? "To" : "Gửi"}: <b>{view.guest.label}</b>
              </p>
              <p>{view.message}</p>
              <p className={s.when}>
                {d.weekday}, {d.short} · {d.time}
              </p>
            </div>
          </div>
          <div className={s.btns}>
            <span className={s.ok}>{en ? "I'll be there" : "Mình sẽ tới"}</span>
            <span className={s.off}>{en ? "Cancel" : "Huỷ"}</span>
          </div>
        </Win>

        <Win title={t.details} className={s.bare}>
          <Details view={view} t={t} s={s} />
        </Win>
        <Win title={en ? "Progress" : "Tiến trình"}>
          <Countdown view={view} t={t} s={s} />
          <div className={s.progress} aria-hidden>
            <i />
          </div>
        </Win>
        <Win title={t.album} className={s.bare}>
          <Album view={view} t={t} s={s} n={4} label={(i) => `IMG${i + 1}.BMP `} />
        </Win>
        <Win title={t.letter} className={s.bare}>
          <Letter view={view} t={t} s={s} />
        </Win>
      </main>
      <Bar view={view} t={t} s={s} />
    </div>
  );
}
