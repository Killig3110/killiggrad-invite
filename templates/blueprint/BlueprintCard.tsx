"use client";

/* "Blueprint" template: the graduation drawn as an engineering sheet. White lines on blueprint blue, a grid,
   dimension lines around the portrait, numbered callouts, a title block for the details and revision notes for
   the letter. */
import { Saira_Condensed, Space_Grotesk } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { Album, Bar, Countdown, Letter, Portrait, useKit } from "../shared/Kit";
import s from "./blueprint.module.css";
import Intro from "./Intro";

const head = Saira_Condensed({ subsets: ["latin", "vietnamese"], weight: ["500", "700"], variable: "--f-head" });
const body = Space_Grotesk({ subsets: ["latin", "vietnamese"], weight: ["400", "500", "700"], variable: "--f-body" });

const over = {
  vi: { album: "Hình chiếu phụ", letter: "Ghi chú sửa đổi", startsIn: "Bàn giao sau" },
  en: { album: "Detail views", letter: "Revision notes", startsIn: "Handover in" },
};

export default function BlueprintCard({ view }: { view: InviteView }) {
  const t = useKit(view, over);
  const { graduate: g, date: d, event: e } = view;
  const en = view.lang === "en";
  const block: [string, string][] = [
    [en ? "Project" : "Công trình", `${t.title} ${t.of(g.shortName)}`],
    [en ? "Date" : "Ngày", `${d.weekday}, ${d.short}`],
    [en ? "Time" : "Giờ", `${d.time} ${d.daypart}`],
    [en ? "Site" : "Địa điểm", `${e.venue}, ${e.address}`],
    [en ? "Engineer" : "Kỹ sư", `${g.name} · ${g.degree}`],
    [en ? "Issued to" : "Cấp cho", view.guest.label],
  ];
  return (
    <div className={`${s.root} ${head.variable} ${body.variable}`}>
      <Intro view={view} />
      <main className={s.card}>
        <header className={s.top}>
          <span>{en ? "Drawing" : "Bản vẽ"} № {view.guest.number}</span>
          <span>{en ? "Scale 1:1" : "Tỉ lệ 1:1"}</span>
        </header>
        <h1 className={s.title}>
          {t.title}
          <span>{t.of(g.shortName)}</span>
        </h1>
        <section className={s.drawing}>
          <span className={s.dimH}>
            <i>{d.year}</i>
          </span>
          <span className={s.dimV}>
            <i>{en ? "4 yrs" : "4 năm"}</i>
          </span>
          <figure className={s.part}>
            <Portrait view={view} t={t} blankClass={s.blank} />
          </figure>
          <span className={`${s.call} ${s.c1}`}>1</span>
          <span className={`${s.call} ${s.c2}`}>2</span>
        </section>
        <ol className={s.legend}>
          <li>{en ? `Graduate: ${g.name}` : `Tân cử nhân: ${g.name}`}</li>
          <li>{en ? `Required component: ${view.guest.label}` : `Linh kiện bắt buộc: ${view.guest.label}`}</li>
        </ol>
        <p className={s.msg}>{view.message}</p>

        <section className={s.panel} aria-label={t.details}>
          <h2 className={s.h2}>{en ? "Title block" : "Khung tên"}</h2>
          <table>
            <tbody>
              {block.map(([k, v]) => (
                <tr key={k}>
                  <th scope="row">{k}</th>
                  <td>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <Countdown view={view} t={t} s={s} />
        <Album view={view} t={t} s={s} n={4} label={(i) => `${String.fromCharCode(65 + i)}–${String.fromCharCode(65 + i)}: `} />
        <Letter view={view} t={t} s={s} />
      </main>
      <Bar view={view} t={t} s={s} />
    </div>
  );
}
