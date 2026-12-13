/* Vé máy bay: a sky with clouds and a big boarding pass. SV → CN (student to graduate), the guest as passenger,
   the portrait at the top of the pass, flight details, and a tear-off stub with the QR code and a barcode. */
import { f } from "../fonts";
import { Photo, Qr, shots, words, type PosterProps } from "../shared";
import s from "./boarding.module.css";

export default function Boarding({ view, qr }: PosterProps) {
  const w = words(view);
  const [main] = shots(view, 1);
  return (
    <div className={`${s.root} ${f.vietnam.className}`}>
      <div className={s.cloud1} />
      <div className={s.cloud2} />
      <div className={`${s.airline} ${f.spaceMono.className}`}>✈ {w.en ? "GRADUATION AIRLINES" : "HÃNG BAY TỐT NGHIỆP"}</div>
      <h1 className={s.title}>{w.en ? "Boarding pass" : "Thẻ lên tàu bay"}</h1>
      <div className={s.pass}>
        <div className={s.photo}>
          <Photo shot={main} />
          <div className={s.fade} />
          <div className={s.route}>
            <div>
              <b className={f.spaceMono.className}>SV</b>
              <small>{w.en ? "Student" : "Sinh viên"}</small>
            </div>
            <div className={s.plane}>
              <span />✈<span />
            </div>
            <div>
              <b className={f.spaceMono.className}>CN</b>
              <small>{w.en ? "Graduate" : "Cử nhân"}</small>
            </div>
          </div>
        </div>
        <div className={s.info}>
          <small>{w.en ? "Passenger" : "Hành khách"}</small>
          <div className={s.guest}>{w.guest}</div>
          <div className={s.grid}>
            <div>
              <small>{w.en ? "Flight" : "Chuyến bay"}</small>
              <b className={f.spaceMono.className}>TN{w.classOf}</b>
            </div>
            <div>
              <small>{w.labels.date}</small>
              <b className={f.spaceMono.className}>{w.date}</b>
            </div>
            <div>
              <small>{w.en ? "Boarding" : "Cất cánh"}</small>
              <b className={f.spaceMono.className}>{w.time}</b>
            </div>
            <div>
              <small>{w.en ? "Seat" : "Ghế"}</small>
              <b className={f.spaceMono.className}>VIP</b>
            </div>
          </div>
          <div className={s.gate}>
            <small>{w.en ? "Gate" : "Cửa ra tàu bay"}</small>
            <b>{w.venue}</b>
            <span>{w.address}</span>
          </div>
        </div>
        <div className={s.perf} />
        <div className={s.stub}>
          <Qr qr={qr} size={112} />
          <div className={s.stubTxt}>
            <b>{w.scan}</b>
            <span>{w.en ? `Captain: ${w.host}` : `Cơ trưởng: ${w.host}`}</span>
            <div className={s.barcode} />
          </div>
        </div>
      </div>
    </div>
  );
}
