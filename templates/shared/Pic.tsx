import Image from "next/image";

export type Shot = { src: string; caption: string; position?: string; wide?: boolean };

/** Ảnh dùng chung cho các mẫu: ảnh thật qua next/image, chưa có ảnh thì một khung trống có chữ. */
export default function Pic({ shot, sizes, priority, className, blankClass }: { shot: Shot; sizes: string; priority?: boolean; className?: string; blankClass?: string }) {
  if (!shot.src)
    return (
      <div className={blankClass} role="img" aria-label={`${shot.caption} (ảnh sẽ cập nhật)`}>
        <span>Ảnh sẽ cập nhật</span>
      </div>
    );
  return (
    <Image
      src={shot.src}
      alt={shot.caption}
      width={800}
      height={800}
      sizes={sizes}
      priority={priority}
      className={className}
      style={{ objectPosition: shot.position }}
    />
  );
}
