"use client";

/* Nút đổi mẫu thiệp nổi ở góc trên. Đổi mẫu = thêm ?mau=<id> vào link hiện tại, giữ nguyên tên khách. */
import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { templateOptions } from "@/lib/templates-meta";
import s from "./switcher.module.css";

export default function TemplateSwitcher({ current }: { current: string }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  function pick(id: string) {
    const q = new URLSearchParams(params.toString());
    q.set("mau", id);
    setOpen(false);
    router.replace(`${pathname}?${q}`, { scroll: false });
  }

  return (
    <div className={s.wrap}>
      <button type="button" className={s.btn} aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen((o) => !o)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 7h11M4 17h6M17 4l3 3-3 3M13 14l3 3-3 3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Đổi mẫu
      </button>
      {open && (
        <ul className={s.menu} role="menu">
          {templateOptions.map((t) => (
            <li key={t.id}>
              <button type="button" role="menuitemradio" aria-checked={t.id === current} onClick={() => pick(t.id)}>
                {t.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
