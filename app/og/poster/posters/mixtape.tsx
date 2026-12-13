/* Mixtape: 90s cream paper with orange, yellow and teal stripes. The portrait plays in a VHS frame (PLAY, timecode),
   a cassette label carries the guest's name, the details are the tracklist and the QR code is side B. */
import { f } from "../fonts";
import { Photo, Qr, shots, words, type PosterProps } from "../shared";
import s from "./mixtape.module.css";

export default function Mixtape({ view, qr }: PosterProps) {
  const w = words(view);
  const [main] = shots(view, 1);
  const tracks: [string, string, string][] = [
    ["01", `${w.weekday}, ${w.date}`, w.labels.date],
    ["02", w.timeLong, w.labels.time],
    ["03", w.venue, w.address],
  ];
  return (
    <div className={`${s.root} ${f.vietnam.className}`}>
      <div className={s.stripes}>
        <i />
        <i />
        <i />
      </div>
      <div className={`${s.kicker} ${f.patrick.className}`}>{w.en ? "a tape made just for you" : "một cuộn băng gửi riêng"}</div>
      <h1 className={`${s.title} ${f.bungee.className}`}>{w.en ? "Graduation mixtape" : "Mixtape tốt nghiệp"}</h1>
      <div className={s.vhs}>
        <Photo shot={main} />
        <div className={`${s.osd} ${f.vt323.className}`}>
          <span>▶ PLAY</span>
          <span>SP</span>
        </div>
        <div className={`${s.tc} ${f.vt323.className}`}>{`${view.date.stamp.replace("'", "")}  ${w.time}:00`}</div>
        <div className={s.scan} />
      </div>
      <div className={s.cassette}>
        <div className={s.label}>
          <div className={`${s.labelText} ${f.patrick.className}`}>
            {w.en ? "For" : "Gửi"} <b>{w.guest}</b> ♪ {w.en ? "from" : "từ"} {w.host}
          </div>
          <div className={s.sideA}>A</div>
        </div>
        <div className={s.reels}>
          <i />
          <span />
          <i />
        </div>
      </div>
      <div className={s.list}>
        <div className={`${s.listHead} ${f.bungee.className}`}>{w.en ? "Side A" : "Mặt A"}</div>
        {tracks.map(([n, a, b]) => (
          <div key={n} className={s.track}>
            <span className={f.vt323.className}>{n}</span>
            <div>
              <b>{a}</b>
              <small>{b}</small>
            </div>
          </div>
        ))}
      </div>
      <div className={s.sideB}>
        <div className={`${s.listHead} ${f.bungee.className}`}>{w.en ? "Side B" : "Mặt B"}</div>
        <Qr qr={qr} size={116} label={w.scan} labelClass={s.scanTxt} />
      </div>
      <div className={`${s.foot} ${f.bungee.className}`}>{w.full}</div>
    </div>
  );
}
