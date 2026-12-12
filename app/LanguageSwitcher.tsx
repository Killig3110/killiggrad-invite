"use client";

/* "EN / VI" pill in the top corner of the invite (only when the invite has an English version). Saves the choice in the "lang" cookie for a year, drops ?lang= from the
   address so the cookie decides from now on, then asks the server to render the page again in the new language. */
import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { common, LANG_COOKIE, type Lang } from "@/lib/i18n";
import s from "./switcher.module.css";

export default function LanguageSwitcher({ current, className }: { current: Lang; className?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const t = common[current];

  useEffect(() => {
    document.documentElement.lang = current;
  }, [current]);

  function toggle() {
    const next: Lang = current === "vi" ? "en" : "vi";
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    const q = new URLSearchParams(params.toString());
    q.delete("lang");
    const qs = q.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    router.refresh();
  }

  return (
    <button type="button" className={className ?? s.pill} onClick={toggle} aria-label={t.switchLabel} title={t.switchTo}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z" />
      </svg>
      {t.switchShort}
    </button>
  );
}
