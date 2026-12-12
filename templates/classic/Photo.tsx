import Image from "next/image";
import s from "./classic.module.css";

/** Ảnh thật nếu có, không thì khung ảnh tạm có hoạ tiết mũ tốt nghiệp. */
export default function Photo({ src, alt, label, sizes, priority, monogram }: { src: string; alt: string; label?: string; sizes: string; priority?: boolean; monogram?: string }) {
  if (src) return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={s.img} />;
  return (
    <div className={s.placeholder} role="img" aria-label={`${alt} (ảnh sẽ cập nhật)`}>
      {monogram ? (
        <div className={s.mono}>{monogram}</div>
      ) : (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 14 4 26l28 12 28-12z" fill="currentColor" opacity=".9" />
        <path d="M16 31v10c0 4 7 8 16 8s16-4 16-8V31l-16 7z" fill="currentColor" opacity=".55" />
        <path d="M56 27v14" stroke="currentColor" strokeWidth="2" />
        <circle cx="56" cy="43" r="2.5" fill="currentColor" />
      </svg>
      )}
      {label && <span>{label}</span>}
    </div>
  );
}
