"use client";

/* "8-bit game" template: graduation as the final level of an original retro game. A "level complete" screen with
   the portrait as the player sprite, HP/XP bars, a quest dialog addressed to the guest, the details as the quest
   log, an inventory grid of photos and a save point for the letter. */
import { Tiny5, Chivo_Mono } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { Album, Bar, Countdown, Letter, Portrait, useKit } from "../shared/Kit";
import s from "./pixel.module.css";
import Intro from "./Intro";

const pix = Tiny5({ subsets: ["latin", "vietnamese"], weight: "400", variable: "--f-pix" });
const mono = Chivo_Mono({ subsets: ["latin", "vietnamese"], weight: ["400", "700"], variable: "--f-mono" });

const over = {
  vi: { album: "Túi đồ", letter: "Điểm lưu game", startsIn: "Boss xuất hiện sau" },
  en: { album: "Inventory", letter: "Save point", startsIn: "Boss appears in" },
};

export default function PixelCard({ view }: { view: InviteView }) {
  const t = useKit(view, over);
  const { graduate: g, date: d, event: e } = view;
  const en = view.lang === "en";
  const quests: [string, string, string?][] = [
    [en ? "Reach the venue" : "Tới địa điểm", e.venue, e.address],
    [en ? "Arrive on time" : "Đến đúng giờ", `${d.weekday}, ${d.short}`, `${d.time} ${d.daypart}`],
    [en ? "Find the hero" : "Tìm nhân vật chính", g.name, `${g.degree} · ${g.school}`],
    [en ? "Take a photo together" : "Chụp chung một tấm", en ? "Bonus: +100 memories" : "Thưởng: +100 kỷ niệm"],
  ];
  return (
    <div className={`${s.root} ${pix.variable} ${mono.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <section className={s.screen}>
          <p className={s.hud}>
            <span>1UP {view.guest.number}</span>
            <span>WORLD {d.year}</span>
          </p>
          <h1 className={s.clear}>
            {en ? "Level complete!" : "Qua màn!"}
            <span>{t.of(g.shortName)}</span>
          </h1>
          <div className={s.player}>
            <figure className={s.sprite}>
              <Portrait view={view} t={t} blankClass={s.blank} sizes="160px" />
            </figure>
            <div className={s.stats}>
              <b>{g.shortName}</b>
              <small>LV 22 · {en ? "Graduate" : "Cử nhân"}</small>
              <p>
                HP <i className={s.hp} />
              </p>
              <p>
                XP <i className={s.xp} />
              </p>
            </div>
          </div>
        </section>

        <section className={s.dialog}>
          <p>
            <b>{g.shortName}:</b>{" "}
            {en ? `${view.guest.label}! A new quest is open. Will you join the party?` : `${view.guest.label} ơi! Có nhiệm vụ mới nè. Vào party với mình nha?`}
          </p>
          <p className={s.msg}>{view.message}</p>
          <span className={s.next}>▼</span>
        </section>

        <section className={s.panel} aria-label={t.details}>
          <h2 className={s.h2}>{en ? "Quest log" : "Nhật ký nhiệm vụ"}</h2>
          <ul>
            {quests.map(([k, v, sub], i) => (
              <li key={i}>
                <span className={s.box} aria-hidden>
                  {i === 3 ? "★" : "□"}
                </span>
                <p>
                  <small>{k}</small>
                  <b>{v}</b>
                  {sub ? <em>{sub}</em> : null}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <Countdown view={view} t={t} s={s} />
        <Album view={view} t={t} s={s} n={4} />
        <Letter view={view} t={t} s={s} />
      </main>
      <Bar view={view} t={t} s={s} />
    </div>
  );
}
