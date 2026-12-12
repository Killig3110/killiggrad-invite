import Image from "next/image";

export type Shot = { src: string; caption: string; position?: string; wide?: boolean };

/** Photo shared by templates: a real image via next/image, or an empty frame with a label when there is no photo yet. */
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
