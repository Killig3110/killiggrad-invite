"use client";

/* "Film roll" template: vintage and nostalgic. A stamped kraft envelope, a running film strip,
   taped polaroids, an invitation ticket with a tear-off stub, a handwritten letter. */
import { useEffect, useState } from "react";
import Image from "next/image";
import { Be_Vietnam_Pro, Dancing_Script, Fraunces, Space_Mono } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { useCountdown, useEnvelope } from "@/lib/hooks";
import s from "./film.module.css";
import AddToCalendar from "../shared/AddToCalendar";

const body = Be_Vietnam_Pro({ subsets: ["latin", "vietnamese"], weight: ["400", "500", "600"], variable: "--f-body" });
const disp = Fraunces({ subsets: ["latin", "vietnamese"], weight: ["500", "700", "900"], variable: "--f-disp" });
const hand = Dancing_Script({ subsets: ["latin", "vietnamese"], weight: ["500", "700"], variable: "--f-hand" });
const mono = Space_Mono({ subsets: ["latin", "vietnamese"], weight: ["400", "700"], variable: "--f-mono" });

type Shot = { src: string; caption: string; position?: string; wide?: boolean };

/** Photo with a film look. Without a photo it shows a kraft paper frame. */
function Pic({ shot, sizes, priority, className }: { shot: Shot; sizes: string; priority?: boolean; className?: string }) {
  if (!shot.src)
    return (
      <div className={`${s.blank} ${className ?? ""}`} role="img" aria-label={`${shot.caption} (ảnh sẽ cập nhật)`}>
        <span>Ảnh sẽ cập nhật</span>
      </div>
    );
  return (
    <Image
      src={shot.src}
      alt={shot.caption}
      width={800}
      height={800}
      sizes={sizes}
      priority={priority}
      className={`${s.ph} ${className ?? ""}`}
      style={{ objectPosition: shot.position }}
    />
  );
}

function Film({ shots, start, reverse, edge }: { shots: Shot[]; start: number; reverse?: boolean; edge: string }) {
  const [paused, setPaused] = useState(false);
  if (!shots.length) return null;
  const base = shots.length < 6 ? [...shots, ...shots, ...shots].slice(0, Math.max(6, shots.length)) : shots;
  return (
    <div
      className={`${s.film} ${reverse ? s.rev : ""} ${paused ? s.pause : ""}`}
      onClick={() => setPaused((p) => !p)}
      role="region"
      aria-label="Dải phim ảnh, chạm để dừng"
    >
      <span className={s.edge}>{edge}</span>
      <div className={s.track} style={{ animationDuration: `${base.length * (reverse ? 5 : 4.2)}s` }}>
        {[...base, ...base].map((sh, i) => (
          <div className={s.frame} key={i} aria-hidden={i >= base.length}>
            <Pic shot={sh} sizes="160px" />
            <span>
              {start + (i % base.length)}▸ {start + (i % base.length)}A
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function FilmCard({ view }: { view: InviteView }) {
  const { graduate: g, date: d, event: e, photos, links } = view;
  const { phase, open, reset } = useEnvelope(view.guest.label, 750);
  const { units } = useCountdown(d.iso);
  const [lb, setLb] = useState<Shot | null>(null);
  const gallery = photos.gallery;
  const board = gallery.slice(0, 5);
  const deco = gallery.slice(5, 9).length === 4 ? gallery.slice(5, 9) : gallery.slice(0, 4);
  const portrait: Shot = { ...photos.portrait, caption: `Ảnh chân dung ${g.name}` };

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => ev.key === "Escape" && setLb(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className={`${s.root} ${body.variable} ${disp.variable} ${hand.variable} ${mono.variable}`}>
      {/* ===== Envelope ===== */}
      <div className={`${s.intro} ${phase === "open" ? s.gone : ""}`} aria-hidden={phase === "open"}>
        <div className={s.iw}>
          <div className={`${s.env} ${phase !== "closed" ? s.opening : ""}`} onClick={open}>
            <div className={s.flap} />
            <div className={s.stampx}>
              <Pic shot={{ src: photos.stamp, caption: "" }} sizes="70px" />
            </div>
            <div className={s.pmark}>
              {d.day}.{d.month}
              <br />
              {d.year}
              <br />
              {e.city.toUpperCase()}
            </div>
            <div className={s.seal}>{view.initials}</div>
            <div className={s.addr}>
              <small>Thân gửi</small>
              <b>{view.guest.raw}</b>
            </div>
          </div>
          <p>Có một lá thư dành riêng cho {view.guest.personal ? view.guest.call : "bạn"}</p>
          <button className={s.open} type="button" onClick={open}>
            Mở thư
          </button>
        </div>
      </div>

      {/* Decorative polaroids on wide screens */}
      {deco.map((sh, i) => (
        <figure key={i} className={`${s.deco} ${s["d" + (i + 1)]}`} aria-hidden="true">
          <Pic shot={sh} sizes="220px" />
          <figcaption>{sh.caption}</figcaption>
        </figure>
      ))}

      <main className={s.card} aria-hidden={phase !== "open"}>
        <Film shots={gallery} start={1} edge={`KILLIG 400 · ${g.classOf}`} />

        <section className={s.hero}>
          <p className={s.kicker}>Thư mời</p>
          <h1>{e.title}</h1>
          <div className={s.pol}>
            <span className={`${s.tape} ${s.t1}`} />
            <Pic shot={portrait} sizes="(max-width: 520px) 86vw, 330px" priority />
            <span className={s.date}>{d.stamp}</span>
            <span className={s.cap}>Class of {g.classOf}</span>
          </div>
          <p className={s.name}>{g.name}</p>
          <p className={s.deg}>
            {g.degree} · {g.school}
          </p>
        </section>

        <section className={s.to}>
          <p>Thân mời</p>
          <b>{view.guest.raw}</b>
          <p className={s.lead}>{view.message}</p>
        </section>

        <section>
          <div className={s.ticket}>
            <div className={s.tk}>
              <h2>VÉ MỜI · 01 KHÁCH</h2>
              <div className={s.row}>
                <span>NGÀY</span>
                <p>
                  {d.weekday}, {d.short}
                </p>
              </div>
              <div className={s.row}>
                <span>GIỜ</span>
                <p>
                  {d.time}
                  <small>Dự kiến kết thúc {d.endTime}</small>
                </p>
              </div>
              <div className={s.row}>
                <span>NƠI</span>
                <p>
                  {e.venue}
                  <small>{e.address}</small>
                </p>
              </div>
            </div>
            <div className={s.stub}>
              <div>
                <b>{view.guest.label.toUpperCase()}</b>
                <br />
                <small>Nº {view.guest.number}</small>
              </div>
            </div>
          </div>
          <div className={s.cd} aria-label="Đếm ngược tới ngày lễ">
            {units.map(([v, l]) => (
              <div key={l}>
                <strong>{v}</strong>
                <small>{l}</small>
              </div>
            ))}
          </div>
        </section>

        {board.length > 0 && (
          <section className={s.mem}>
            <h2>Cuộn phim bốn năm</h2>
            <p>Chạm vào ảnh để xem lớn</p>
            <div className={s.board}>
              {board.map((sh, i) => (
                <figure
                  key={i}
                  className={sh.wide ? s.wide : ""}
                  tabIndex={0}
                  onClick={() => sh.src && setLb(sh)}
                  onKeyDown={(ev) => {
                    if ((ev.key === "Enter" || ev.key === " ") && sh.src) {
                      ev.preventDefault();
                      setLb(sh);
                    }
                  }}
                >
                  <span className={s.tape} />
                  <Pic shot={sh} sizes="(max-width: 520px) 50vw, 240px" />
                  <figcaption>{sh.caption}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        <div style={{ marginTop: 44 }}>
          <Film shots={[...gallery].reverse()} start={12} reverse edge={`KILLIG 400 · ${Number(g.classOf) - 4} → ${g.classOf}`} />
        </div>

        <section className={s.note}>
          <h2>Đôi lời</h2>
          <div className={s.paper}>
            <span className={s.tape} />
            <p>{view.letter}</p>
            <p className={s.sig}>{g.shortName}</p>
          </div>
        </section>

        <div className={s.end}>
          Hẹn gặp ở lễ tốt nghiệp.
          <br />
          <button type="button" onClick={reset}>
            Xem lại phong bì
          </button>
        </div>
      </main>

      <nav className={s.bar} aria-label="Hành động">
        <div>
          <AddToCalendar links={links}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="3" y="5" width="18" height="16" rx="2" />
              <path d="M3 10h18M8 3v4M16 3v4" />
            </svg>
            Lưu vào lịch
          </AddToCalendar>
          <a href={links.map} target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z" />
              <circle cx="12" cy="9" r="2.5" />
            </svg>
            Chỉ đường
          </a>
          {links.contact && (
            <a className={s.go} href={links.contact} target="_blank" rel="noopener noreferrer">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
              </svg>
              {links.contactLabel}
            </a>
          )}
        </div>
      </nav>

      {lb && (
        <div className={s.lb} onClick={() => setLb(null)} role="dialog" aria-modal="true" aria-label={lb.caption}>
          <figure>
            <Image src={lb.src} alt={lb.caption} width={1200} height={1200} sizes="92vw" className={s.ph} />
            <figcaption>{lb.caption}</figcaption>
          </figure>
        </div>
      )}
    </div>
  );
}
