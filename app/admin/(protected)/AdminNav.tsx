"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { logout } from "../actions";
import { adminActivity, type Activity, type ActivityItem, type ActivityKind } from "../activity-actions";
import { adminText } from "@/lib/admin-dict";
import { common, LANG_COOKIE, type Lang } from "@/lib/i18n";
import s from "../generator.module.css";

const POLL_MS = 30000;
/** Which page clears which badge: new RSVPs show in Stats, wishes in Guestbook, check-ins in Check-in photos */
const PAGE: Record<Exclude<ActivityKind, "chat">, string> = { rsvp: "/admin/stats", book: "/admin/guestbook", checkins: "/admin/checkins" };
const SEEN = Object.keys(PAGE) as Exclude<ActivityKind, "chat">[];

const local = {
  get: (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string) => {
    try {
      localStorage.setItem(k, v);
    } catch {}
  },
};

/** name = who is logged in; main = the main admin (sees Users); path = their invite's address; owner = whose invite.
    The menu shows what is new since the owner last opened each page (remembered on this browser), polls every
    30 seconds, puts the total in the tab's title and, if the owner turns it on, shows a browser notification. */
export default function AdminNav({ lang, name, main, invite, unread, owner }: { lang: Lang; name: string; main: boolean; invite: string; unread: number; owner: string }) {
  const path = usePathname();
  const router = useRouter();
  const t = adminText[lang].nav;
  const [act, setAct] = useState<Activity | null>(null);
  const [bell, setBell] = useState<"off" | "on" | "blocked" | "none">("none");
  const notified = useRef("");
  const count = (k: ActivityKind) => (act ? act.counts[k] : k === "chat" ? unread : 0);
  const badge = (label: string, k: ActivityKind) => (count(k) ? `${label} (${count(k)})` : label);
  const items = [
    { href: "/admin", label: t.links },
    { href: "/admin/content", label: t.content },
    { href: "/admin/stats", label: badge(t.stats, "rsvp") },
    { href: "/admin/guestbook", label: badge(t.book, "book") },
    { href: "/admin/checkins", label: badge(t.checkins, "checkins") },
    { href: "/admin/day", label: t.day },
    { href: "/admin/chat", label: badge(t.chat, "chat") },
    main ? { href: "/admin/users", label: t.users } : { href: "/admin/account", label: t.account },
  ];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    if (typeof Notification === "undefined") return;
    setBell(Notification.permission === "denied" ? "blocked" : Notification.permission === "granted" && local.get(`kg.bell.${owner}`) === "on" ? "on" : "off");
  }, [owner]);

  // Poll: the page being looked at counts as seen; the first visit on a browser starts from now
  useEffect(() => {
    let stop = false;
    const key = (k: string) => `kg.seen.${owner}.${k}`;
    const now = new Date().toISOString();
    if (!local.get(`kg.notified.${owner}`)) local.set(`kg.notified.${owner}`, now);
    notified.current = local.get(`kg.notified.${owner}`) ?? now;
    const tick = async () => {
      if (document.hidden && local.get(`kg.bell.${owner}`) !== "on") return;
      const since: Partial<Record<(typeof SEEN)[number], string>> = {};
      for (const k of SEEN) {
        if (PAGE[k] === path || !local.get(key(k))) local.set(key(k), new Date().toISOString());
        since[k] = local.get(key(k)) ?? now;
      }
      const r = await adminActivity(since).catch(() => null);
      if (stop || !r) return;
      setAct(r);
      const fresh = r.latest.filter((i) => i.at > notified.current);
      if (fresh.length) {
        notified.current = fresh[0].at;
        local.set(`kg.notified.${owner}`, fresh[0].at);
        if (local.get(`kg.bell.${owner}`) === "on" && typeof Notification !== "undefined" && Notification.permission === "granted") {
          for (const i of fresh.slice(0, 3).reverse()) notify(i);
        }
      }
    };
    const notify = (i: ActivityItem) => {
      const title = i.kind === "rsvp" ? t.nRsvp(i.who, !!i.yes) : i.kind === "book" ? t.nBook(i.who) : i.kind === "checkins" ? t.nCheckins(i.who) : t.nChat(i.who);
      try {
        const n = new Notification(title, { body: i.text, tag: `kg-${i.kind}-${i.at}`, icon: "/icon.png" });
        n.onclick = () => {
          window.focus();
          router.push(i.kind === "chat" ? "/admin/chat" : PAGE[i.kind]);
        };
      } catch {}
    };
    tick();
    const timer = setInterval(tick, POLL_MS);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [owner, path, router, t]);

  // The total in the tab's title, so a pinned admin tab shows there is something new
  // (kept when Next.js rewrites the title on navigation)
  useEffect(() => {
    if (!act) return;
    const total = act.counts.rsvp + act.counts.book + act.counts.checkins + act.counts.chat;
    const apply = () => {
      const base = document.title.replace(/^\(\d+\) /, "");
      const want = total ? `(${total}) ${base}` : base;
      if (document.title !== want) document.title = want;
    };
    apply();
    const el = document.querySelector("title");
    const obs = el ? new MutationObserver(apply) : null;
    if (el && obs) obs.observe(el, { childList: true, characterData: true, subtree: true });
    const later = setTimeout(apply, 500);
    return () => {
      obs?.disconnect();
      clearTimeout(later);
    };
  }, [act, path]);

  async function toggleBell() {
    if (bell === "on") {
      local.set(`kg.bell.${owner}`, "off");
      setBell("off");
      return;
    }
    if (bell === "blocked") {
      alert(t.bellBlocked);
      return;
    }
    const p = await Notification.requestPermission().catch(() => "denied" as const);
    if (p === "granted") {
      local.set(`kg.bell.${owner}`, "on");
      setBell("on");
    } else setBell(p === "denied" ? "blocked" : "off");
  }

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
        {bell !== "none" && (
          <button type="button" onClick={toggleBell} aria-pressed={bell === "on"} aria-label={bell === "on" ? t.bellOn : t.bell} title={bell === "blocked" ? t.bellBlocked : bell === "on" ? t.bellOn : t.bell}>
            {bell === "on" ? "🔔" : "🔕"}
          </button>
        )}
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
