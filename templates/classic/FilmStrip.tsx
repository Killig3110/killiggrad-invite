"use client";

import { useState } from "react";
import Photo from "./Photo";
import s from "./filmstrip.module.css";

type Shot = { src: string; caption: string };

/**
 * Cuộn phim ảnh tự chạy ngang, lặp vô hạn.
 * - Chạm/di chuột vào để dừng, bấm nút để tạm dừng hẳn.
 * - Người dùng bật "giảm chuyển động" thì không tự chạy, vuốt tay được.
 * - speed: số giây cho một vòng (mặc định 4 giây mỗi ảnh).
 */
export default function FilmStrip({ shots, speed, reverse }: { shots: Shot[]; speed?: number; reverse?: boolean }) {
  const [paused, setPaused] = useState(false);
  if (!shots.length) return null;
  // Lặp đủ dài để không hở khi màn hình rộng, rồi nhân đôi để vòng chạy liền mạch
  const base = shots.length < 6 ? [...shots, ...shots, ...shots].slice(0, Math.max(6, shots.length)) : shots;
  const loop = [...base, ...base];
  const duration = speed ?? base.length * 4;

  return (
    <div className={`${s.wrap} ${paused ? s.paused : ""}`}>
      <div className={s.film} role="list" aria-label="Cuộn phim ảnh">
        <div className={`${s.track} ${reverse ? s.reverse : ""}`} style={{ animationDuration: `${duration}s` }}>
          {loop.map((sh, i) => (
            <figure key={i} className={s.frame} role="listitem" aria-hidden={i >= base.length}>
              <div className={s.img}>
                <Photo src={sh.src} alt={sh.caption} label={sh.src ? undefined : "Ảnh sẽ cập nhật"} sizes="(max-width: 560px) 45vw, 240px" />
              </div>
              <figcaption>
                <span>{String((i % base.length) + 1).padStart(2, "0")}A</span>
                {sh.caption}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
      <button type="button" className={s.toggle} onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
        {paused ? "Chạy tiếp" : "Tạm dừng"}
      </button>
    </div>
  );
}
