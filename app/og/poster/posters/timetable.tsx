/* Thời khoá biểu: lavender school notebook. A notebook label with the guest's name, the week's timetable with the
   ceremony day circled in red, the portrait as a report card (học bạ) with an "approved" stamp, and the QR code. */
import { f } from "../fonts";
import { Photo, Qr, shots, words, type PosterProps } from "../shared";
import s from "./timetable.module.css";

const DAYS_VI = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const DAYS_EN = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

export default function Timetable({ view, qr }: PosterProps) {
  const w = words(view);
  const [main] = shots(view, 1);
  const d = new Date(view.date.iso);
  const wd = (new Date(d.getTime() + 7 * 3600_000).getUTCDay() + 6) % 7; // Monday = 0, Vietnam time
  const days = w.en ? DAYS_EN : DAYS_VI;
  return (
    <div className={`${s.root} ${f.lexend.className}`}>
      <div className={s.term}>{w.en ? `Final term · Class of ${w.classOf}` : `Học kỳ cuối · Khoá ${w.classOf}`}</div>
      <h1 className={s.title}>{w.en ? "Timetable" : "Thời khoá biểu"}</h1>
      <div className={s.rainbow}>
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className={s.label}>
        <div className={s.labelHead}>{w.en ? "NOTEBOOK LABEL" : "NHÃN VỞ"}</div>
        <div className={s.lrow}>
          <span>{w.en ? "Name" : "Họ tên"}:</span>
          <b className={f.itim.className}>{w.guest}</b>
        </div>
        <div className={s.lrow}>
          <span>{w.en ? "Class" : "Lớp"}:</span>
          <em className={f.itim.className}>{w.en ? "Very special guest" : "Khách mời đặc biệt"}</em>
        </div>
        <div className={s.lrow}>
          <span>{w.en ? "Subject" : "Môn"}:</span>
          <em className={f.itim.className}>{w.en ? `${w.host}'s graduation` : `Lễ tốt nghiệp của ${w.host}`}</em>
        </div>
      </div>
      <div className={s.week}>
        {days.map((x, i) => (
          <div key={x} className={i === wd ? s.today : undefined}>
            <small>{x}</small>
            {i === wd && <b>{view.date.day}</b>}
          </div>
        ))}
      </div>
      <div className={s.lesson}>
        <div className={s.lessonTop}>
          <span>
            {w.weekday}, {w.date}
          </span>
          <span className={s.star}>★ {w.en ? "Special period" : "Tiết đặc biệt"}</span>
        </div>
        <div className={s.lessonName}>{w.heading}</div>
        <div className={s.lessonRow}>
          <span>{w.en ? "Bell" : "Giờ vào lớp"}</span>
          <b>{w.timeLong}</b>
        </div>
        <div className={s.lessonRow}>
          <span>{w.en ? "Room" : "Phòng học"}</span>
          <b>
            {w.venue}
            <small>{w.address}</small>
          </b>
        </div>
      </div>
      <div className={s.report}>
        <div className={s.rphoto}>
          <Photo shot={main} />
        </div>
        <div className={s.rinfo}>
          <div className={s.rhead}>{w.en ? "Report card" : "Học bạ"}</div>
          <b>{w.full}</b>
          <small>{w.degree}</small>
          <div className={s.grade}>
            {w.en ? "Graduated" : "Xếp loại"}: <em className={f.itim.className}>{w.en ? "with love" : "Đủ điều kiện tốt nghiệp"}</em>
          </div>
          <div className={s.stamp}>{w.en ? "APPROVED" : "ĐÃ DUYỆT"}</div>
        </div>
        <Qr qr={qr} size={104} label={w.scan} labelClass={s.scan} />
      </div>
    </div>
  );
}
