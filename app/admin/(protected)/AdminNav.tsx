"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { logout } from "../actions";
import { adminText } from "@/lib/admin-dict";
import { common, LANG_COOKIE, type Lang } from "@/lib/i18n";
import s from "../generator.module.css";

/** name = who is logged in; main = the main admin (sees Users); path = their invite's address */
export default function AdminNav({ lang, name, main, invite, unread }: { lang: Lang; name: string; main: boolean; invite: string; unread: number }) {
  const path = usePathname();
  const router = useRouter();
  const t = adminText[lang].nav;
  const items = [
    { href: "/admin", label: t.links },
    { href: "/admin/content", label: t.content },
    { href: "/admin/stats", label: t.stats },
    { href: "/admin/guestbook", label: t.book },
    { href: "/admin/checkins", label: t.checkins },
    { href: "/admin/day", label: t.day },
    { href: "/admin/chat", label: unread ? `${t.chat} (${unread})` : t.chat },
    main ? { href: "/admin/users", label: t.users } : { href: "/admin/account", label: t.account },
  ];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Same cookie as the invite's language switch, so both stay in step on this browser
  function switchLang() {
    document.cookie = `${LANG_COOKIE}=${lang === "vi" ? "en" : "vi"}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }

  return (
    <nav className={s.nav} aria-label={t.aria}>
      <div>
        <span className={s.brand}>
          {t.brand}
          {!main && <small> · {name}</small>}
        </span>
        {items.map((i) => (
          <Link key={i.href} href={i.href} aria-current={path === i.href ? "page" : undefined}>
            {i.label}
          </Link>
        ))}
        <a href={invite} target="_blank" rel="noopener">
          {t.view}
        </a>
        <button type="button" onClick={switchLang} aria-label={common[lang].switchLabel}>
          {common[lang].switchShort}
        </button>
        <form action={logout}>
          <button type="submit">{t.logout}</button>
        </form>
      </div>
    </nav>
  );
}
