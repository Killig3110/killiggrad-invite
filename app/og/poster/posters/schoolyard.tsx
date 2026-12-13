/* Sân trường: blue sky, a bright sun and red flame tree flowers (hoa phượng). A big rounded title, the portrait in a
   white frame, a "private invitation" card with the guest's name and a school notice board for the details. */
import { f } from "../fonts";
import { Photo, Qr, shots, words, type PosterProps } from "../shared";
import s from "./schoolyard.module.css";

function Flower({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden>
      {[0, 72, 144, 216, 288].map((r) => (
        <ellipse key={r} cx="50" cy="26" rx="17" ry="24" fill="#ef4a2b" transform={`rotate(${r} 50 50)`} />
      ))}
      <circle cx="50" cy="50" r="10" fill="#ffc531" />
    </svg>
  );
}

export default function Schoolyard({ view, qr }: PosterProps) {
  const w = words(view);
  const [main] = shots(view, 1);
  return (
    <div className={`${s.root} ${f.nunito.className}`}>
      <div className={s.sun} />
      <Flower className={`${s.fl} ${s.f1}`} />
      <Flower className={`${s.fl} ${s.f2}`} />
      <Flower className={`${s.fl} ${s.f3}`} />
      <Flower className={`${s.fl} ${s.f4}`} />
      <div className={`${s.season} ${f.baloo.className}`}>{w.en ? `Flame tree season ${view.date.year}` : `Mùa phượng ${view.date.year}`}</div>
      <h1 className={`${s.title} ${f.baloo.className}`}>{w.en ? "My graduation day!" : "Ngày tui ra trường!"}</h1>
      <div className={s.sub}>
        {w.full} · {w.degree}
      </div>
      <div className={s.frame}>
        <Photo shot={main} />
      </div>
      <div className={s.card}>
        <div className={`${s.pill} ${f.pangolin.className}`}>{w.en ? "A private invite" : "Thư mời riêng"}</div>
        <div className={`${s.guest} ${f.baloo.className}`}>{w.guest}</div>
        <div className={s.line}>{w.line}</div>
      </div>
      <div className={s.board}>
        <div className={`${s.boardHead} ${f.baloo.className}`}>{w.en ? "School notice" : "Bảng tin sân trường"}</div>
        <div className={s.boardBody}>
          <div className={s.items}>
            <div>
              📅 <b>{w.weekday}, {w.date}</b>
            </div>
            <div>
              ⏰ <b>{w.timeLong}</b>
            </div>
            <div>
              📍 <b>{w.venue}</b>
              <small>{w.address}</small>
            </div>
          </div>
          <Qr qr={qr} size={112} label={w.scan} labelClass={s.scan} />
        </div>
      </div>
    </div>
  );
}
