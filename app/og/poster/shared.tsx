/* Pieces every 9:16 poster uses: the props, texts in both languages, a photo and the QR code. */
import Image from "next/image";
import type { InviteView } from "@/lib/view";
import s from "./shared.module.css";

export type PosterProps = { view: InviteView; qr: string };

/** Fixed words of the posters */
export function words(v: InviteView) {
  const en = v.lang === "en";
  const host = v.graduate.shortName;
  return {
    en,
    host,
    full: v.graduate.name,
    guest: v.guest.label,
    heading: en ? "Graduation" : "Lễ tốt nghiệp",
    invited: en ? "You're invited" : "Trân trọng kính mời",
    dear: en ? "Dear" : "Thân mời",
    of: en ? `of ${host}` : `của ${host}`,
    line: en ? `${host} would love you to be there` : `${host} mời ${v.guest.call} đến chung vui`,
    scan: en ? "Scan to open your invite" : "Quét mã để mở thiệp",
    date: v.date.short,
    dots: `${v.date.day}.${v.date.month}.${v.date.year}`,
    time: v.date.time,
    timeLong: `${v.date.time} ${v.date.daypart}`,
    weekday: v.date.weekday,
    venue: v.event.venue,
    address: v.event.address,
    school: v.graduate.school,
    degree: v.graduate.degree,
    classOf: v.graduate.classOf,
    labels: en
      ? { date: "Date", time: "Time", place: "Venue", guest: "Guest" }
      : { date: "Ngày", time: "Giờ", place: "Địa điểm", guest: "Khách mời" },
  };
}

type Shot = { src: string; position?: string };

/** The main portrait, then the album photos, then the portrait again: always n shots */
export function shots(v: InviteView, n: number): Shot[] {
  const all: Shot[] = [v.photos.portrait, ...v.photos.gallery].filter((p) => p.src);
  if (!all.length) return [];
  return Array.from({ length: n }, (_, i) => all[i % all.length]);
}

export function Photo({ shot, className, gray }: { shot?: Shot; className?: string; gray?: boolean }) {
  if (!shot?.src) return <div className={`${s.blank} ${className ?? ""}`} />;
  return (
    <Image
      src={shot.src}
      alt=""
      width={1080}
      height={1080}
      sizes="1080px"
      quality={88}
      priority
      className={`${s.photo} ${className ?? ""}`}
      style={{ objectPosition: shot.position || "50% 30%", filter: gray ? "grayscale(1) contrast(1.1)" : undefined }}
    />
  );
}

/** QR code to the guest's link with the site logo in the middle (error correction H keeps it readable) */
export function Qr({ qr, size = 132, className, label, labelClass }: { qr: string; size?: number; className?: string; label?: string; labelClass?: string }) {
  return (
    <div className={`${s.qrWrap} ${className ?? ""}`}>
      <div className={s.qr} style={{ width: size, height: size }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt="" width={size} height={size} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon.png" alt="" className={s.logo} style={{ width: size * 0.2, height: size * 0.2 }} />
      </div>
      {label && <div className={labelClass}>{label}</div>}
    </div>
  );
}
