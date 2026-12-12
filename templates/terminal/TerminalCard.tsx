"use client";

/* "Terminal" template: the card is a terminal window. Each command prints part of the details,
   and the guest gets "sudo"-added to the guest list. Made for IT people. */
import { JetBrains_Mono } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { useCountdown } from "@/lib/hooks";
import Pic, { type Shot } from "../shared/Pic";
import s from "./terminal.module.css";
import AddToCalendar from "../shared/AddToCalendar";

const mono = JetBrains_Mono({ subsets: ["latin", "vietnamese"], weight: ["400", "700"], variable: "--f-mono" });

/** "Ảnh: Bên dòng suối" -> "ben-dong-suoi.jpg", to look like a file name */
const fileName = (t: string, i: number) =>
  (t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || `anh-${i + 1}`) + ".jpg";

function Cmd({ children, delay = 0 }: { children: string; delay?: number }) {
  return (
    <p className={s.cmd} style={{ animationDelay: `${delay}ms` }}>
      <span className={s.ps}>~/tot-nghiep $</span> {children}
    </p>
  );
}

export default function TerminalCard({ view }: { view: InviteView }) {
  const { graduate: g, date: d, event: e, photos, links } = view;
  const { units, done } = useCountdown(d.iso);
  const portrait: Shot = { ...photos.portrait, caption: `Ảnh tốt nghiệp của ${g.name}` };
  const shots = photos.gallery.slice(0, 6);
  const user = fileName(g.shortName, 0).replace(/\.jpg$/, "");
  const commits = [
    ["a3f9c1e", `release: v${g.classOf}.0 tốt nghiệp`, "HEAD -> main"],
    ["7be20d4", "feat: bảo vệ xong khoá luận", ""],
    ["51c08aa", "fix: chạy deadline lúc 3 giờ sáng (lần thứ n)", ""],
    ["2d6e913", "chore: thêm thật nhiều bạn tốt vào cuộc đời", ""],
    ["0000001", "init: bước chân vào giảng đường", ""],
  ];

  return (
    <div className={`${s.root} ${mono.variable}`}>
      <main className={s.win}>
        <header className={s.bar}>
          <span className={s.dots} aria-hidden>
            <i />
            <i />
            <i />
          </span>
          <span className={s.title}>
            {user}@tot-nghiep: ~
          </span>
        </header>

        <div className={s.body}>
          <h1 className={s.head}>
            <small>// thư mời</small>
            Lễ tốt nghiệp<span className={s.blink}>_</span>
          </h1>

          <Cmd>whoami</Cmd>
          <div className={s.out} style={{ animationDelay: "150ms" }}>
            <b className={s.name}>{g.name}</b>
            <span className={s.dim}>
              {g.degree} · {g.school} · Khoá {g.classOf}
            </span>
          </div>

          <Cmd delay={300}>{`sudo invite --guest "${view.guest.raw}"`}</Cmd>
          <div className={s.out} style={{ animationDelay: "450ms" }}>
            <span className={s.ok}>✔ Đã thêm vào danh sách khách mời</span>
            <div className={s.guest}>
              <small>khách mời #{view.guest.number}</small>
              <strong>{view.guest.label}</strong>
            </div>
            <p className={s.msg}>{view.message}</p>
          </div>

          <Cmd delay={600}>open chan-dung.jpg</Cmd>
          <figure className={s.photo} style={{ animationDelay: "750ms" }}>
            <Pic shot={portrait} sizes="(max-width: 620px) 92vw, 560px" priority blankClass={s.blank} />
            <figcaption>chan-dung.jpg · 1 ảnh · đáng nhớ</figcaption>
          </figure>

          <Cmd delay={900}>./le-tot-nghiep --info</Cmd>
          <dl className={s.info} style={{ animationDelay: "1050ms" }}>
            <dt>ngay</dt>
            <dd>
              {d.weekday}, {d.short}
            </dd>
            <dt>gio</dt>
            <dd>
              {d.time} {d.daypart} <span className={s.dim}>(tới khoảng {d.endTime})</span>
            </dd>
            <dt>dia_diem</dt>
            <dd>
              {e.venue}
              <span className={s.dim}>{e.address}</span>
            </dd>
          </dl>

          <Cmd delay={1200}>countdown</Cmd>
          <div className={s.count} style={{ animationDelay: "1350ms" }} aria-label="Đếm ngược tới ngày lễ">
            {done ? (
              <span className={s.ok}>✔ Đã tới giờ, hẹn gặp ở trường!</span>
            ) : (
              units.map(([v, l]) => (
                <span key={l} className={s.unit}>
                  <b>{v}</b>
                  <small>{l}</small>
                </span>
              ))
            )}
          </div>

          <Cmd delay={1500}>git log --oneline</Cmd>
          <ol className={s.log} style={{ animationDelay: "1650ms" }}>
            {commits.map(([h, m, ref]) => (
              <li key={h}>
                <span className={s.hash}>{h}</span> {ref && <span className={s.ref}>({ref})</span>} {m}
              </li>
            ))}
          </ol>

          {shots.length > 0 && (
            <>
              <Cmd delay={1800}>ls ~/ky-niem/</Cmd>
              <ul className={s.files} style={{ animationDelay: "1950ms" }}>
                {shots.map((sh, i) => (
                  <li key={i}>
                    <Pic shot={sh} sizes="(max-width: 620px) 45vw, 270px" blankClass={s.blank} />
                    <span>{fileName(sh.caption, i)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}

          <Cmd delay={2100}>cat loi-nhan.md</Cmd>
          <div className={s.letter} style={{ animationDelay: "2250ms" }}>
            <p>
              <span className={s.dim}># Gửi {view.guest.raw}</span>
            </p>
            <p>{view.letter}</p>
            <p className={s.sig}>-- {g.shortName}</p>
          </div>

          <p className={s.cmd} style={{ animationDelay: "2400ms" }}>
            <span className={s.ps}>~/tot-nghiep $</span> <span className={s.cursor} aria-hidden />
          </p>
        </div>
      </main>

      <nav className={s.nav} aria-label="Hành động">
        <div>
          <AddToCalendar links={links}>
            Lưu lịch
          </AddToCalendar>
          <a href={links.map} target="_blank" rel="noopener noreferrer">
            Chỉ đường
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
