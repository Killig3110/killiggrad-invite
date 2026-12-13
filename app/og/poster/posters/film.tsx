/* Cuộn phim: kraft paper and a dark film strip. The portrait sits in a film frame with sprocket holes and an orange
   camera date stamp, polaroids hang off its corners, and the details are on a ticket with a red stub. */
import { f } from "../fonts";
import { Photo, Qr, shots, words, type PosterProps } from "../shared";
import s from "./film.module.css";

export default function Film({ view, qr }: PosterProps) {
  const w = words(view);
  const [main, a, b, c, d] = shots(view, 5);
  return (
    <div className={`${s.root} ${f.fraunces.className}`}>
      <div className={s.strip}>
        {[a, b, c, d].map((p, i) => (
          <div key={i} className={s.cell}>
            <Photo shot={p} />
          </div>
        ))}
      </div>
      <div className={s.head}>
        <div className={`${s.invited} ${f.dancing.className}`}>{w.en ? "You're invited" : "Thư mời"}</div>
        <h1 className={s.title}>{w.heading}</h1>
        <div className={`${s.sub} ${f.vietnam.className}`}>{w.of}</div>
      </div>
      <div className={s.frame}>
        <Photo shot={main} className={s.mainPh} />
        <span className={`${s.stamp} ${f.spaceMono.className}`}>{view.date.stamp}</span>
      </div>
      <div className={s.pol1}>
        <Photo shot={b} />
      </div>
      <div className={s.tape} />
      <div className={`${s.ticket} ${f.vietnam.className}`}>
        <div className={s.tmain}>
          <div className={`${s.tk} ${f.spaceMono.className}`}>{w.en ? "ADMIT ONE" : "VÉ MỜI · 01 KHÁCH"}</div>
          <div className={s.dear}>{w.dear}</div>
          <div className={`${s.guest} ${f.dancing.className}`}>{w.guest}</div>
          <div className={s.rows}>
            <div>
              <b className={f.spaceMono.className}>{w.labels.date}</b>
              <span>
                {w.weekday}, {w.date}
              </span>
            </div>
            <div>
              <b className={f.spaceMono.className}>{w.labels.time}</b>
              <span>{w.timeLong}</span>
            </div>
            <div>
              <b className={f.spaceMono.className}>{w.labels.place}</b>
              <span>
                {w.venue}
                <small>{w.address}</small>
              </span>
            </div>
          </div>
        </div>
        <div className={s.stub}>
          <Qr qr={qr} size={104} label={w.scan} labelClass={s.scan} />
        </div>
      </div>
      <div className={`${s.sign} ${f.dancing.className}`}>— {w.full} —</div>
    </div>
  );
}
