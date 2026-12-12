"use client";

/* Theme picker on the public home page: shows a template's look at once and remembers it in a cookie. */
import { useState } from "react";
import { SITE_THEME_COOKIE } from "@/lib/site-theme";
import { optionText, templateOptions } from "@/lib/templates-meta";
import type { Lang } from "@/lib/i18n";

export default function SiteThemePicker({ initial, lang, label, defaultLabel, className }: { initial: string; lang: Lang; label: string; defaultLabel: string; className?: string }) {
  const [v, setV] = useState(initial);
  function pick(id: string) {
    setV(id);
    const root = document.querySelector<HTMLElement>("[data-theme-root]");
    if (root) {
      if (id) root.setAttribute("data-admin-theme", id);
      else root.removeAttribute("data-admin-theme");
    }
    // The big sample on the page shows the picked template too
    const hero = document.querySelector<HTMLAnchorElement>("[data-hero-demo]");
    const frame = hero?.querySelector("iframe");
    const tpl = id || templateOptions[0].id;
    if (hero && frame) {
      hero.href = hero.href.replace(/\/demo\/[a-z0-9-]+/, `/demo/${tpl}`);
      frame.src = frame.src.replace(/\/demo\/[a-z0-9-]+/, `/demo/${tpl}`);
    }
    document.cookie = `${SITE_THEME_COOKIE}=${id}; path=/; max-age=${id ? 31536000 : 0}; samesite=lax`;
  }
  return (
    <label className={className}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5c0-4-4-7.4-9-7.4z" />
        <circle cx="7.5" cy="11" r="1" />
        <circle cx="10.5" cy="7.5" r="1" />
        <circle cx="15" cy="7.5" r="1" />
      </svg>
      <span className="sr-only" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>
        {label}
      </span>
      <select value={v} onChange={(e) => pick(e.target.value)} aria-label={label}>
        <option value="">{defaultLabel}</option>
        {templateOptions.map((o) => (
          <option key={o.id} value={o.id}>
            {optionText(o, lang).label}
          </option>
        ))}
      </select>
    </label>
  );
}
