"use client";

/* Floating "Change template" button in the top corner; opens a bottom sheet to pick a template.
   Changing the template = adding ?m=<id> to the current link; the guest name stays the same. */
import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { templateOptions, optionText } from "@/lib/templates-meta";
import { common, type Lang } from "@/lib/i18n";
import s from "./switcher.module.css";

export default function TemplateSwitcher({ current, lang }: { current: string; lang: Lang }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const t = common[lang];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  function pick(id: string) {
    setOpen(false);
    if (id === current) return;
    const q = new URLSearchParams(params.toString());
    q.delete("mau");
    q.set("m", id);
    router.replace(`${pathname}?${q}`, { scroll: false });
  }

  return (
    <>
      <button type="button" className={s.pill} aria-expanded={open} aria-controls="tpl-sheet" onClick={() => setOpen((o) => !o)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M4 7h13l-3-3M20 17H7l3 3" />
        </svg>
        {t.changeTemplate}
      </button>
      {open && (
        <>
          <div className={s.scrim} onClick={() => setOpen(false)} />
          <div className={s.sheet} id="tpl-sheet" role="dialog" aria-modal="true" aria-labelledby="tpl-h">
            <h2 id="tpl-h">{t.pickTemplate}</h2>
            <div className={s.row}>
              {templateOptions.map((o) => (
                <button key={o.id} type="button" aria-pressed={o.id === current} onClick={() => pick(o.id)} title={optionText(o, lang).desc}>
                  <span className={s.sw} style={{ background: o.swatch }} />
                  {optionText(o, lang).label}
                </button>
              ))}
            </div>
            <p>{t.pickTemplateNote}</p>
          </div>
        </>
      )}
    </>
  );
}
