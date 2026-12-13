/* Đêm neon: a night street. A glowing pink sign with one dim letter, the guest's name in a cyan OPEN-style box,
   the portrait in a glowing frame, neon outlined info boxes and a pink glowing QR code. */
import { f } from "../fonts";
import { Photo, Qr, shots, words, type PosterProps } from "../shared";
import s from "./neon.module.css";

export default function Neon({ view, qr }: PosterProps) {
  const w = words(view);
  const [main] = shots(view, 1);
  const sign = w.en ? "Graduated!" : "Tốt nghiệp rồi!";
  return (
    <div className={`${s.root} ${f.manrope.className}`}>
      <div className={s.glowA} />
      <div className={s.glowB} />
      <div className={s.open}>
        <small className={f.unbounded.className}>{w.en ? "INVITED" : "MỜI"}</small>
        <b className={f.tiltNeon.className}>{w.guest}</b>
      </div>
      <h1 className={`${s.sign} ${f.tiltNeon.className}`}>
        {[...sign].map((ch, i) => (
          <span key={i} className={i === 3 ? s.dim : undefined}>
            {ch}
          </span>
        ))}
      </h1>
      <div className={s.who}>
        <b className={f.unbounded.className}>{w.full}</b>
        <span>{w.degree}</span>
      </div>
      <div className={s.frame}>
        <Photo shot={main} />
      </div>
      <div className={s.boxes}>
        <div className={s.b1}>
          <small>{w.labels.date}</small>
          <b>{w.weekday}, {w.date}</b>
        </div>
        <div className={s.b2}>
          <small>{w.labels.time}</small>
          <b>{w.timeLong}</b>
        </div>
        <div className={s.b3}>
          <small>{w.labels.place}</small>
          <b>{w.venue}</b>
          <span>{w.address}</span>
        </div>
      </div>
      <div className={s.qr}>
        <Qr qr={qr} size={116} label={w.scan} labelClass={s.scan} />
      </div>
    </div>
  );
}
