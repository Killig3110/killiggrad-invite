/* Ống kính: the whole poster is a camera viewfinder over the portrait: corner brackets, REC, battery, a focus box
   on the face, the exposure bar; underneath, the "most important shoot" caption with the guest in lime. */
import { f } from "../fonts";
import { Photo, Qr, shots, words, type PosterProps } from "../shared";
import s from "./viewfinder.module.css";

export default function Viewfinder({ view, qr }: PosterProps) {
  const w = words(view);
  const [main] = shots(view, 1);
  return (
    <div className={`${s.root} ${f.chakra.className}`}>
      <div className={s.shot}>
        <Photo shot={main} />
        <div className={s.vf}>
          <i className={s.c1} />
          <i className={s.c2} />
          <i className={s.c3} />
          <i className={s.c4} />
          <div className={`${s.rec} ${f.jetbrains.className}`}>
            <span className={s.dot} />
            REC
          </div>
          <div className={`${s.tc} ${f.jetbrains.className}`}>{view.date.stamp}</div>
          <div className={s.batt}>
            <i />
          </div>
          <div className={s.focus}>
            <span className={f.jetbrains.className}>AF-C · {w.host}</span>
          </div>
          <div className={`${s.exp} ${f.jetbrains.className}`}>
            <span>ISO 100</span>
            <span>f/1.8</span>
            <span>1/250</span>
            <span>±0.0</span>
          </div>
        </div>
      </div>
      <div className={s.caption}>
        <div className={s.kicker}>{w.en ? "The most important shoot" : "Buổi chụp quan trọng nhất"}</div>
        <h1 className={s.title}>
          {w.heading}
          <br />
          <span>{w.of}</span>
        </h1>
        <div className={s.missing}>{w.en ? "Still missing from the frame" : "Trong khung hình còn thiếu"}</div>
        <div className={s.guest}>{w.guest}</div>
      </div>
      <div className={s.bottom}>
        <div className={`${s.specs} ${f.jetbrains.className}`}>
          <div>
            <span>{w.labels.date}</span>
            <b>{w.weekday}, {w.date}</b>
          </div>
          <div>
            <span>{w.labels.time}</span>
            <b>{w.timeLong}</b>
          </div>
          <div>
            <span>{w.labels.place}</span>
            <b>
              {w.venue}
              <small>{w.address}</small>
            </b>
          </div>
        </div>
        <Qr qr={qr} size={110} label={w.scan} labelClass={s.scan} />
      </div>
    </div>
  );
}
