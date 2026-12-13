/* Nhật ký: ruled notebook paper with a margin line, washi tape, a taped polaroid, a second photo, handwritten notes
   and sticky notes for the date and the place; the QR code is pinned on a note too. */
import { f } from "../fonts";
import { Photo, Qr, shots, words, type PosterProps } from "../shared";
import s from "./diary.module.css";

export default function Diary({ view, qr }: PosterProps) {
  const w = words(view);
  const [main, b] = shots(view, 2);
  return (
    <div className={`${s.root} ${f.patrick.className}`}>
      <div className={s.margin} />
      <div className={`${s.tag} ${f.baloo.className}`}>{w.en ? "Invitation" : "Thư mời"}</div>
      <h1 className={`${s.title} ${f.baloo.className}`}>{w.heading}</h1>
      <div className={s.of}>{w.of} ✿</div>
      <div className={s.pol}>
        <div className={s.tape1} />
        <Photo shot={main} />
        <div className={s.cap}>{w.en ? `Class of ${w.classOf}` : `Khoá ${w.classOf}`} ♡</div>
      </div>
      <div className={s.pol2}>
        <div className={s.tape2} />
        <Photo shot={b} />
      </div>
      <div className={s.me}>
        {w.en ? "that's me!" : "đây là tui nè!"} <span className={s.arrow}>↙</span>
      </div>
      <div className={s.note}>
        <div className={s.hey}>{w.en ? `Hey ${w.guest}!` : `Ê ${w.guest} ơi!`}</div>
        <div className={s.line}>{w.line} 🎓</div>
      </div>
      <div className={`${s.sticky} ${s.yellow}`}>
        <small>{w.labels.date}</small>
        <b>{w.date}</b>
        <span>{w.weekday}</span>
      </div>
      <div className={`${s.sticky} ${s.pink}`}>
        <small>{w.labels.time}</small>
        <b>{w.timeLong}</b>
        <span>{w.en ? "come early for photos" : "tới sớm chụp hình nha"}</span>
      </div>
      <div className={`${s.sticky} ${s.green}`}>
        <small>{w.labels.place}</small>
        <b>{w.venue}</b>
        <span>{w.address}</span>
      </div>
      <div className={s.qrNote}>
        <div className={s.pin} />
        <Qr qr={qr} size={118} label={w.scan} labelClass={s.scan} />
      </div>
      <div className={`${s.sign} ${f.dancing.className}`}>{w.host}</div>
    </div>
  );
}
