import Image from "next/image";
import { common, type Lang } from "@/lib/i18n";

export type Shot = { src: string; caption: string; position?: string; wide?: boolean; kg?: string }; // kg: slot name, only in the admin's "edit on the card" preview

/** Photo shared by templates: a real image via next/image, or an empty frame with a label when there is no photo yet. */
export default function Pic({
  shot,
  sizes,
  priority,
  className,
  blankClass,
  lang = "vi",
}: {
  shot: Shot;
  sizes: string;
  priority?: boolean;
  className?: string;
  blankClass?: string;
  lang?: Lang;
}) {
  const coming = common[lang].photoComing;
  if (!shot.src)
    return (
      <div className={blankClass} role="img" aria-label={`${shot.caption} (${coming})`} data-kgslot={shot.kg}>
        <span>{coming}</span>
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
      data-kgslot={shot.kg}
    />
  );
}
