/* Dễ thương: pastel candy colours with dots. A speech bubble calls the guest, the chick in a graduation cap waves,
   the rainbow title, the portrait in an oval pink frame, pastel pills for the details and a mint QR card. */
import { f } from "../fonts";
import { Photo, Qr, shots, words, type PosterProps } from "../shared";
import s from "./cute.module.css";

function Chick() {
  return (
    <svg className={s.chick} viewBox="0 0 160 160" aria-hidden>
      <ellipse cx="80" cy="104" rx="50" ry="44" fill="#ffd54a" />
      <circle cx="80" cy="70" r="38" fill="#ffe17a" />
      <circle cx="66" cy="66" r="5" fill="#3b2b2b" />
      <circle cx="94" cy="66" r="5" fill="#3b2b2b" />
      <circle cx="58" cy="78" r="7" fill="#ffb3c7" opacity=".8" />
      <circle cx="102" cy="78" r="7" fill="#ffb3c7" opacity=".8" />
      <path d="M74 76 L86 76 L80 86 Z" fill="#ff9f43" />
      <path d="M40 40 L80 22 L120 40 L80 58 Z" fill="#2b2b48" />
      <rect x="66" y="40" width="28" height="14" fill="#2b2b48" />
      <path d="M118 40 L122 62" stroke="#ff7aa8" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="128" cy="96" rx="14" ry="22" fill="#ffd54a" transform="rotate(-30 128 96)" />
    </svg>
  );
}

export default function Cute({ view, qr }: PosterProps) {
  const w = words(view);
  const [main] = shots(view, 1);
  const title = w.en ? "I graduated!" : "Tốt nghiệp rồi nè!";
  const colors = ["#ff7aa8", "#ffb347", "#ffd54a", "#5cd6a3", "#59b7ff", "#b38cff"];
  return (
    <div className={`${s.root} ${f.quicksand.className}`}>
      <div className={s.bubble}>
        <b className={f.baloo.className}>{w.en ? `${w.guest}!` : `${w.guest} ơi!`}</b>
        <span className={f.mali.className}>{w.line} nha 💕</span>
      </div>
      <Chick />
      <h1 className={`${s.title} ${f.baloo.className}`}>
        {[...title].map((ch, i) => (
          <span key={i} style={{ color: ch === " " ? undefined : colors[i % colors.length] }}>
            {ch}
          </span>
        ))}
      </h1>
      <div className={s.sub}>
        {w.full} · {w.degree}
      </div>
      <div className={s.oval}>
        <Photo shot={main} />
      </div>
      <div className={s.heart}>♥</div>
      <div className={s.pills}>
        <div className={s.p1}>
          <small>{w.en ? "When?" : "Ngày nào?"}</small>
          <b className={f.baloo.className}>{w.date}</b>
          <span>{w.weekday}</span>
        </div>
        <div className={s.p2}>
          <small>{w.en ? "What time?" : "Mấy giờ?"}</small>
          <b className={f.baloo.className}>{w.time}</b>
          <span>{view.date.daypart}</span>
        </div>
        <div className={s.p3}>
          <small>{w.en ? "Where?" : "Ở đâu?"}</small>
          <b className={f.baloo.className}>{w.venue}</b>
          <span>{w.address}</span>
        </div>
      </div>
      <div className={s.qrCard}>
        <Qr qr={qr} size={112} label={w.scan} labelClass={s.scan} />
      </div>
    </div>
  );
}
