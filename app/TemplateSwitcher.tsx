"use client";

/* Floating "Change template" button in the top corner; opens a bottom sheet to pick a template.
   Changing the template = adding ?m=<id> to the current link; the guest name stays the same. */
import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { templateOptions } from "@/lib/templates-meta";
import s from "./switcher.module.css";

export default function TemplateSwitcher({ current }: { current: string }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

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
        Đổi mẫu
      </button>
      {open && (
        <>
          <div className={s.scrim} onClick={() => setOpen(false)} />
          <div className={s.sheet} id="tpl-sheet" role="dialog" aria-modal="true" aria-labelledby="tpl-h">
            <h2 id="tpl-h">Chọn kiểu thiệp bạn thích</h2>
            <div className={s.row}>
              {templateOptions.map((t) => (
                <button key={t.id} type="button" aria-pressed={t.id === current} onClick={() => pick(t.id)}>
                  <span className={s.sw} style={{ background: t.swatch }} />
                  {t.label}
                </button>
              ))}
            </div>
            <p>Thiệp vẫn ghi đúng tên bạn, chỉ đổi cách trình bày.</p>
          </div>
        </>
      )}
    </>
  );
}
