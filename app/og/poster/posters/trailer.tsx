/* Trailer phim: a black and white movie poster. Full-bleed grainy portrait, "a film by", the huge condensed title,
   the guest billed as the special guest star, a billing block of credits, the premiere date and the QR code. */
import { f } from "../fonts";
import { Photo, Qr, shots, words, type PosterProps } from "../shared";
import s from "./trailer.module.css";

export default function Trailer({ view, qr }: PosterProps) {
  const w = words(view);
  const [main] = shots(view, 1);
  return (
    <div className={`${s.root} ${f.inter.className}`}>
      <div className={s.photo}>
        <Photo shot={main} gray />
      </div>
      <div className={s.grain} />
      <div className={s.shade} />
      <div className={s.top}>
        {w.school}
        <br />
        {w.en ? `presents a film by ${w.host}` : `giới thiệu một bộ phim của ${w.host}`}
      </div>
      <div className={s.mid}>
        <div className={s.star}>
          <small>{w.en ? "Special guest star" : "Khách mời đặc biệt"}</small>
          <b className={f.anton.className}>{w.guest}</b>
        </div>
        <h1 className={`${s.title} ${f.anton.className}`}>{w.en ? "Graduation" : "Tốt nghiệp"}</h1>
        <div className={`${s.tag} ${f.playfair.className}`}>
          {w.en ? "Four years of shooting. One day of premiere." : "Bốn năm bấm máy. Một ngày công chiếu."}
        </div>
        <div className={s.premiere}>
          {w.en ? "Premieres" : "Công chiếu"} <b>{w.dots}</b>
        </div>
      </div>
      <div className={s.bottom}>
        <div className={s.billing}>
          <div>
            <span>{w.en ? "Starring" : "Diễn viên chính"}</span> {w.full}
          </div>
          <div>
            <span>{w.en ? "Showtime" : "Suất chiếu"}</span> {w.timeLong} · {w.weekday}
          </div>
          <div>
            <span>{w.en ? "Theatre" : "Rạp"}</span> {w.venue} — {w.address}
          </div>
          <div className={s.rating}>{w.en ? "RATED G · BRING SMILES" : "PHÂN LOẠI P · NHỚ MANG NỤ CƯỜI"}</div>
        </div>
        <Qr qr={qr} size={104} label={w.scan} labelClass={s.scan} />
      </div>
    </div>
  );
}
