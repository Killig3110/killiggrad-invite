/* Terminal: a dark command line window. whoami prints the graduate, "sudo invite" adds the guest in a green box,
   the portrait opens like an image file with scan lines, the details print as key: value and the QR code is the
   last command's output. */
import { f } from "../fonts";
import { Photo, Qr, shots, words, type PosterProps } from "../shared";
import s from "./terminal.module.css";

export default function Terminal({ view, qr }: PosterProps) {
  const w = words(view);
  const [main] = shots(view, 1);
  return (
    <div className={`${s.root} ${f.jetbrains.className}`}>
      <div className={s.bar}>
        <i style={{ background: "#ff5f56" }} />
        <i style={{ background: "#ffbd2e" }} />
        <i style={{ background: "#27c93f" }} />
        <span>~/tot-nghiep — zsh</span>
      </div>
      <div className={s.body}>
        <div className={s.comment}>{w.en ? "// graduation.invite" : "// thư mời"}</div>
        <h1 className={s.title}>{w.heading}</h1>
        <div className={s.cmd}>
          <span className={s.p}>~/tot-nghiep $</span> whoami
        </div>
        <div className={s.out}>
          <b className={s.yellow}>{w.full}</b>
          <div className={s.dim}>{w.degree} · {w.school}</div>
        </div>
        <div className={s.row}>
          <div className={s.pic}>
            <Photo shot={main} />
            <div className={s.lines} />
            <div className={s.picName}>chan-dung.jpg</div>
          </div>
          <div className={s.right}>
            <div className={s.cmd}>
              <span className={s.p}>$</span> sudo invite --guest
            </div>
            <div className={s.box}>
              <small>{w.en ? "NEW GUEST" : "KHÁCH MỜI MỚI"}</small>
              <b>{w.guest}</b>
            </div>
            <div className={s.ok}>✔ {w.en ? "added to the guest list" : "đã thêm vào danh sách"}</div>
          </div>
        </div>
        <div className={s.cmd}>
          <span className={s.p}>$</span> ./le-tot-nghiep --info
        </div>
        <div className={s.kv}>
          <span>ngay</span>
          <b>{w.weekday}, {w.date}</b>
          <span>gio</span>
          <b>{w.timeLong}</b>
          <span>dia_diem</span>
          <b>
            {w.venue}
            <small>{w.address}</small>
          </b>
        </div>
        <div className={s.qrRow}>
          <Qr qr={qr} size={130} className={s.qr} />
          <div>
            <div className={s.cmd}>
              <span className={s.p}>$</span> open --qr
            </div>
            <div className={s.green}>{w.scan}</div>
            <div className={s.dim}>{w.en ? `from ${w.host} with ♥` : `${w.host} chờ ${view.guest.call} nha`}</div>
            <div className={s.cursor}>
              <span className={s.p}>$</span> <i />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
