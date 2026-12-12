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
  const { units, done } = useCountdown(d.iso);
  const portrait: Shot = { ...photos.portrait, caption: `Cơ trưởng ${g.name}` };
  const stops = photos.gallery.slice(0, 6);
  const flight = `TN${g.classOf}`;
  const seat = `${(Number(view.guest.number) % 30) + 1}${"ABCDEF"[Number(view.guest.number) % 6]}`;

  return (
    <div className={`${s.root} ${body.variable} ${mono.variable}`}>
      <main className={s.card}>
        <header className={s.top}>
          <span className={s.logo} aria-hidden>
            ✈
          </span>
          <div>
            <small>Hãng bay Tốt Nghiệp</small>
            <h1>Thẻ lên tàu bay</h1>
          </div>
        </header>

        <section className={s.pass} aria-label="Thẻ lên tàu bay">
          <div className={s.route}>
            <div>
              <b>SV</b>
              <small>Sinh viên</small>
            </div>
            <div className={s.plane} aria-hidden>
              <span />✈<span />
            </div>
            <div>
              <b>CN</b>
              <small>Cử nhân</small>
            </div>
          </div>

          <div className={s.passenger}>
            <small>Hành khách</small>
            <strong>{view.guest.label}</strong>
          </div>

          <dl className={s.grid}>
            <div>
              <dt>Chuyến bay</dt>
              <dd>{flight}</dd>
            </div>
            <div>
              <dt>Ngày</dt>
              <dd>{d.short}</dd>
            </div>
            <div>
              <dt>Cất cánh</dt>
              <dd>{d.time}</dd>
            </div>
            <div>
              <dt>Ghế</dt>
              <dd>{seat}</dd>
            </div>
            <div className={s.wide}>
              <dt>Cửa ra tàu bay</dt>
              <dd>
                {e.venue}
                <small>{e.address}</small>
              </dd>
            </div>
          </dl>

          <div className={s.tear} aria-hidden />

          <div className={s.stub}>
            <div>
              <small>Hạng vé</small>
              <b>Khách quý</b>
              <small>
                Số vé {flight}-{view.guest.number}
              </small>
            </div>
            <Barcode seed={view.guest.raw + view.guest.number} />
          </div>
        </section>

        <section className={s.note}>
          <p className={s.hi}>{view.guest.label} ơi,</p>
          <p>{view.message}</p>
        </section>

        <section className={s.board} aria-label="Bảng giờ bay">
          <h2>Khởi hành</h2>
          <div className={s.row}>
            <span>{d.time}</span>
            <span>{flight}</span>
            <span className={s.dest}>Lễ tốt nghiệp</span>
            <span className={s.on}>Đúng giờ</span>
          </div>
          <p className={s.when}>
            {d.weekday}, {d.short} · ra cửa trước {d.time} {d.daypart} · hạ cánh khoảng {d.endTime}
          </p>
          <div className={s.flaps} aria-label="Đếm ngược tới giờ cất cánh">
            {done ? (
              <p className={s.on}>Đã tới giờ cất cánh!</p>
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
            <Pic shot={portrait} sizes="(max-width: 560px) 92vw, 520px" priority blankClass={s.blank} />
            <figcaption>
              <small>Cơ trưởng chuyến bay</small>
              <b>{g.name}</b>
              <span>
                {g.degree} · {g.school}
              </span>
            </figcaption>
          </figure>
        </section>

        {stops.length > 0 && (
          <section className={s.trip}>
            <h2>Hành trình bốn năm</h2>
            <div className={s.cards} tabIndex={0} aria-label="Ảnh kỷ niệm, vuốt ngang để xem">
              {stops.map((sh, i) => (
                <figure key={i} className={s.post}>
                  <Pic shot={sh} sizes="(max-width: 560px) 62vw, 260px" blankClass={s.blank} />
                  <figcaption>{sh.caption}</figcaption>
                  <span className={s.stamp} aria-hidden>
                    Chặng {i + 1}
                  </span>
                </figure>
              ))}
            </div>
          </section>
        )}

        <section className={s.letter}>
          <h2>Lời nhắn từ cơ trưởng</h2>
          <p>{view.letter}</p>
          <p className={s.sig}>{g.shortName}</p>
        </section>
      </main>

      <nav className={s.bar} aria-label="Hành động">
        <div>
          <AddToCalendar links={links}>
            <CalendarIcon />
            Lưu lịch
          </AddToCalendar>
          <a href={links.map} target="_blank" rel="noopener noreferrer">
            <PinIcon />
            Chỉ đường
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
