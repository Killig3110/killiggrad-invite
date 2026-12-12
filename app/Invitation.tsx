"use client";

import { useEffect, useRef, useState } from "react";
import type { Invite } from "@/lib/invite";
import Photo from "./Photo";
import Ornament from "./Ornament";
import s from "./invite.module.css";

type Props = {
  guestLabel: string;
  message: string;
  initials: string;
  graduate: Invite["graduate"];
  photos: Invite["photos"];
  date: { weekday: string; day: string; monthYear: string; time: string };
  venue: string;
  address: string;
  startIso: string;
  calendarUrl: string;
  mapUrl: string;
  contactUrl: string;
  contactLabel: string;
};

const pad = (n: number) => String(n).padStart(2, "0");

function useCountdown(startIso: string) {
  const [left, setLeft] = useState<number | null>(null); // null = chưa mount (tránh lệch khi hydrate)
  useEffect(() => {
    const target = new Date(startIso).getTime();
    const tick = () => setLeft(Math.max(0, Math.floor((target - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [startIso]);
  return left;
}

const Pin = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" fill="none" stroke="currentColor" strokeWidth="1.6" />
    <circle cx="12" cy="10" r="2.6" fill="currentColor" />
  </svg>
);

export default function Invitation(p: Props) {
  const g = p.graduate;
  const [phase, setPhase] = useState<"closed" | "opening" | "open">("closed");
  const left = useCountdown(p.startIso);
  const strip = useRef<HTMLDivElement>(null);
  const key = "opened:" + p.guestLabel;

  useEffect(() => {
    try {
      if (sessionStorage.getItem(key) === "1") setPhase("open");
    } catch {}
  }, [key]);

  function open() {
    if (phase !== "closed") return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPhase("opening");
    setTimeout(() => setPhase("open"), reduce ? 0 : 750);
    try {
      sessionStorage.setItem(key, "1");
    } catch {}
  }

  function slide(dir: number) {
    const el = strip.current;
    if (!el) return;
    const item = el.firstElementChild as HTMLElement | null;
    el.scrollBy({ left: dir * ((item?.offsetWidth ?? 240) + 14), behavior: "smooth" });
  }

  const units: [string, string][] =
    left === null
      ? [["–", "ngày"], ["–", "giờ"], ["–", "phút"], ["–", "giây"]]
      : [
          [String(Math.floor(left / 86400)), "ngày"],
          [pad(Math.floor((left % 86400) / 3600)), "giờ"],
          [pad(Math.floor((left % 3600) / 60)), "phút"],
          [pad(left % 60), "giây"],
        ];
  const v = (i: number) => ({ "--i": i }) as React.CSSProperties;
  const gallery = p.photos.gallery;

  return (
    <div className={s.root}>
      {/* ---------- Phong bì ---------- */}
      <div
        className={`${s.envelope} ${phase !== "closed" ? s.opening : ""} ${phase === "open" ? s.gone : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="envTo"
        aria-hidden={phase === "open"}
      >
        <div className={s.env}>
          <div className={s.envBody} onClick={open}>
            <div className={s.flap} />
            <div className={s.seal} aria-hidden="true">
              {p.initials}
            </div>
            <div className={s.toLabel}>
              <small>Gửi</small>
              <b id="envTo">{p.guestLabel}</b>
            </div>
          </div>
          <p>Bạn có một thiệp mời tốt nghiệp</p>
          <button className={s.openBtn} type="button" onClick={open} autoFocus>
            Mở thiệp
          </button>
        </div>
      </div>

      <main className={`${s.main} ${phase === "open" ? s.shown : ""}`} aria-hidden={phase !== "open"}>
        {/* ---------- Ảnh chính ---------- */}
        <header className={s.hero}>
          <div className={s.heroPhoto}>
            <Photo src={p.photos.portrait} alt={`Ảnh tốt nghiệp của ${g.name}`} sizes="(max-width: 560px) 100vw, 560px" priority monogram={p.initials} label="Ảnh chân dung sẽ cập nhật" />
          </div>
          <div className={s.heroText}>
            <p className={`${s.kicker} ${s.reveal}`} style={v(0)}>
              Lễ tốt nghiệp · Khoá {g.classOf}
            </p>
            <h1 className={s.reveal} style={v(1)}>
              {g.name}
            </h1>
            <p className={`${s.heroDeg} ${s.reveal}`} style={v(2)}>
              {g.degree}
            </p>
          </div>
          <span className={s.cue} aria-hidden="true" />
        </header>

        {/* ---------- Lời mời ---------- */}
        <section className={s.invite}>
          <Ornament className={`${s.orn} ${s.reveal}`} />
          <p className={`${s.inviteTo} ${s.reveal}`} style={v(3)}>
            Thân mời
          </p>
          <p className={`${s.guest} ${s.reveal}`} style={v(4)}>
            {p.guestLabel}
          </p>
          <p className={`${s.lead} ${s.reveal}`} style={v(5)}>
            đến chung vui cùng {g.selfPronoun} trong ngày {g.selfPronoun} nhận bằng tốt nghiệp tại
          </p>
          <p className={`${s.school} ${s.reveal}`} style={v(5)}>
            {g.school}
          </p>
        </section>

        {/* ---------- Thời gian, địa điểm ---------- */}
        <section className={s.details} aria-label="Thời gian và địa điểm">
          <div className={s.frame}>
            <div className={s.dateRow}>
              <span className={s.dWeek}>{p.date.weekday}</span>
              <span className={s.dDay}>{p.date.day}</span>
              <span className={s.dMonth}>{p.date.monthYear}</span>
            </div>
            <p className={s.time}>Bắt đầu lúc {p.date.time}</p>
            <div className={s.place}>
              <Pin />
              <div>
                <b>{p.venue}</b>
                <span>{p.address}</span>
              </div>
            </div>
            {left === 0 ? (
              <p className={s.countDone}>Cảm ơn vì đã đến chung vui!</p>
            ) : (
              <div className={s.count} aria-label="Đếm ngược đến ngày tốt nghiệp">
                {units.map(([val, l]) => (
                  <div key={l}>
                    <strong>{val}</strong>
                    <span>{l}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ---------- Bộ ảnh ---------- */}
        {gallery.length > 0 && (
          <section className={s.gallery} aria-labelledby="g-h">
            <div className={s.gHead}>
              <h2 id="g-h">Những khoảnh khắc</h2>
              <div className={s.gNav}>
                <button type="button" onClick={() => slide(-1)} aria-label="Ảnh trước">
                  ‹
                </button>
                <button type="button" onClick={() => slide(1)} aria-label="Ảnh sau">
                  ›
                </button>
              </div>
            </div>
            <div
              className={s.strip}
              ref={strip}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") slide(1);
                if (e.key === "ArrowLeft") slide(-1);
              }}
            >
              {gallery.map((ph, i) => (
                <figure key={i} className={s.shot}>
                  <div className={s.shotImg}>
                    <Photo src={ph.src} alt={ph.caption} label={ph.src ? undefined : "Ảnh sẽ cập nhật"} sizes="70vw" />
                  </div>
                  <figcaption>{ph.caption}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        {/* ---------- Lời nhắn ---------- */}
        <section className={s.note}>
          <span className={s.quote} aria-hidden="true">
            “
          </span>
          <p className={s.msg}>{p.message}</p>
          <p className={s.sign}>{g.shortName}</p>
          <Ornament className={s.orn} />
        </section>

        <nav className={s.abar} aria-label="Hành động">
          <div className={s.row}>
            {p.contactUrl && (
              <a className={`${s.btn} ${s.go}`} href={p.contactUrl} target="_blank" rel="noopener noreferrer">
                {p.contactLabel}
              </a>
            )}
            <a className={`${s.btn} ${p.contactUrl ? "" : s.go}`} href={p.calendarUrl} target="_blank" rel="noopener noreferrer">
              Thêm vào lịch
            </a>
            <a className={s.btn} href={p.mapUrl} target="_blank" rel="noopener noreferrer">
              Chỉ đường
            </a>
          </div>
        </nav>
      </main>
    </div>
  );
}
