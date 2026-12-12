"use client";

/* Mẫu "Báo xưa": trang nhất một tờ báo cũ đưa tin người tốt nghiệp. Ảnh đen trắng, chấm nửa tông. */
import { Noto_Serif, Old_Standard_TT, Playfair_Display } from "next/font/google";
import type { InviteView } from "@/lib/view";
import { useCountdown } from "@/lib/hooks";
import Pic, { type Shot } from "../shared/Pic";
import s from "./newspaper.module.css";
import AddToCalendar from "../shared/AddToCalendar";

const body = Noto_Serif({ subsets: ["latin", "vietnamese"], weight: ["400", "600"], variable: "--f-body" });
const head = Playfair_Display({ subsets: ["latin", "vietnamese"], weight: ["900"], variable: "--f-head" });
const old = Old_Standard_TT({ subsets: ["latin", "vietnamese"], weight: ["400", "700"], style: ["normal", "italic"], variable: "--f-old" });

const lowerFirst = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

export default function NewspaperCard({ view }: { view: InviteView }) {
  const { graduate: g, date: d, event: e, photos, links } = view;
  const { left } = useCountdown(d.iso);
  const days = left === null ? "--" : String(Math.ceil(left / 86400));
  const portrait: Shot = { ...photos.portrait, caption: `Ảnh tân cử nhân ${g.name}` };
  const thumbs = photos.gallery.slice(0, 3);
  const call = view.guest.call;

  return (
    <div className={`${s.root} ${body.variable} ${head.variable} ${old.variable}`}>
      <main className={s.card}>
        <header className={s.mast}>
          <small>Số đặc biệt · phát hành một lần duy nhất</small>
          <h1>Thời Báo Tốt Nghiệp</h1>
        </header>
        <div className={s.line}>
          <span>
            {d.weekday}, {d.day}.{d.month}.{d.year}
          </span>
          <span>{e.city}</span>
          <span>Giá: một nụ cười</span>
        </div>

        <p className={s.kick}>Tin nóng</p>
        <h2 className={s.big}>{g.shortName} chính thức ra trường sau bốn năm “chiến đấu”</h2>
        <p className={s.dek}>Tân khoa {lowerFirst(g.degree)} mời bạn bè tới chung vui trong ngày khoác áo cử nhân.</p>

        <figure className={s.photo}>
          <div className={s.ht}>
            <Pic shot={portrait} sizes="(max-width: 620px) 100vw, 600px" priority blankClass={s.blank} />
          </div>
          <figcaption>Tân cử nhân {g.name} vui vẻ trả lời phỏng vấn sau khi nộp xong khoá luận. Ảnh: tư liệu.</figcaption>
        </figure>

        <div className={s.cols}>
          <div className={s.body}>
            <p>
              Theo nguồn tin riêng của toà soạn, {g.name} đã hoàn thành chương trình {lowerFirst(g.degree)} tại {g.school}.
            </p>
            <p>
              Trả lời phóng viên, tân cử nhân chia sẻ: “{view.message}” Ban tổ chức khuyến cáo khách mời tới sớm để kịp chụp ảnh.
            </p>
          </div>
          <div>
            <div className={s.box}>
              <h3>Thông báo</h3>
              <dl>
                <dt>Ngày</dt>
                <dd>
                  {d.weekday}, {d.short}
                </dd>
                <dt>Giờ</dt>
                <dd>
                  {d.time}
                  <small>kéo dài tới khoảng {d.endTime}</small>
                </dd>
                <dt>Địa điểm</dt>
                <dd>
                  {e.venue}
                  <small>{e.address}</small>
                </dd>
              </dl>
              <div className={s.count}>
                <b>{days}</b>
                <span>ngày nữa là tới</span>
              </div>
            </div>
          </div>
        </div>

        <div className={s.letter}>
          <small>Thư riêng gửi độc giả</small>
          <b>{view.guest.label}</b>
          <p>
            Toà soạn trân trọng kính mời {call} tới dự và đưa tin trực tiếp. Có {call}, số báo này mới trọn vẹn.
          </p>
        </div>

        {thumbs.length > 0 && (
          <div className={s.strip}>
            <h3>Ảnh tư liệu</h3>
            <div className={s.thumbs}>
              {thumbs.map((sh, i) => (
                <figure key={i}>
                  <Pic shot={sh} sizes="(max-width: 620px) 32vw, 190px" blankClass={s.blank} />
                  <figcaption>{sh.caption}.</figcaption>
                </figure>
              ))}
            </div>
          </div>
        )}

        <div className={s.letter2}>
          <p>{view.letter}</p>
        </div>

        <div className={s.foot}>
          <span>Tổng biên tập: {g.shortName}</span>
          <span>Khoá {g.classOf}</span>
        </div>
      </main>

      <nav className={s.bar} aria-label="Hành động">
        <div>
          <AddToCalendar links={links}>
            Lưu lịch
          </AddToCalendar>
          <a href={links.map} target="_blank" rel="noopener noreferrer">
            Chỉ đường
          </a>
          {links.contact && (
            <a className={s.go} href={links.contact} target="_blank" rel="noopener noreferrer">
              Xác nhận tới
            </a>
          )}
        </div>
      </nav>
    </div>
  );
}
