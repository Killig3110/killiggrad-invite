"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { logout } from "../actions";
import { adminActivity, type Activity, type ActivityItem, type ActivityKind } from "../activity-actions";
import { adminText } from "@/lib/admin-dict";
import { optionText, templateOptions } from "@/lib/templates-meta";
import { setAdminTheme } from "../theme-actions";
import { SAFETY_POLL_MS, useLive } from "@/lib/live-client";
import { pushKey, sendTestPush, subscribePush, unsubscribePush } from "../push-actions";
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
export default function AdminNav({ lang, name, main, invite, unread, owner, themePref, themeNow }: { lang: Lang; name: string; main: boolean; invite: string; unread: number; owner: string; themePref: string; themeNow: string }) {
  const path = usePathname();
  const router = useRouter();
  const t = adminText[lang].nav;
  const [act, setAct] = useState<Activity | null>(null);
  const [bell, setBell] = useState<"off" | "on" | "blocked" | "none">("none");
  const notified = useRef("");
  // Web Push on this device (lib/push.ts): then notifications also come with the page closed, and the page itself
  // doesn't show its own (they would be doubled). ios = iPhone/iPad Safari outside the Home Screen: no push there.
  const [push, setPush] = useState(false);
  const pushOn = useRef(false);
  pushOn.current = push;
  const [ios, setIos] = useState(false);
  const count = (k: ActivityKind) => (act ? act.counts[k] : k === "chat" ? unread : 0);
  const groups: { label: string; items: { href: string; label: string; icon: keyof typeof ICON; n?: number }[] }[] = [
    { label: t.gInvite, items: [
      { href: "/admin", label: t.links, icon: "send" },
      { href: "/admin/content", label: t.content, icon: "edit" },
      { href: "/admin/design", label: t.design, icon: "code" },
    ] },
    { label: t.gReplies, items: [
      { href: "/admin/stats", label: t.stats, icon: "chart", n: count("rsvp") },
      { href: "/admin/guestbook", label: t.book, icon: "heart", n: count("book") },
      { href: "/admin/chat", label: t.chat, icon: "chat", n: count("chat") },
    ] },
    { label: t.gDay, items: [
      { href: "/admin/day", label: t.day, icon: "pin" },
      { href: "/admin/checkins", label: t.checkins, icon: "camera", n: count("checkins") },
      { href: "/admin/recap", label: t.recap, icon: "film" },
    ] },
    { label: t.gAccount, items: main ? [{ href: "/admin/users", label: t.users, icon: "users" }, { href: "/admin/gallery", label: t.gallery, icon: "palette" }, { href: "/admin/setup", label: t.setup, icon: "check" }] : [{ href: "/admin/account", label: t.account, icon: "user" }] },
  ];
  const total = count("rsvp") + count("book") + count("checkins") + count("chat");
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const standalone = (navigator as { standalone?: boolean }).standalone === true || matchMedia("(display-mode: standalone)").matches;
    setIos(apple && !standalone && !canPush());
    if (typeof Notification === "undefined") return;
    const on = Notification.permission === "granted" && local.get(`kg.bell.${owner}`) === "on";
    setBell(Notification.permission === "denied" ? "blocked" : on ? "on" : "off");
    if (!on || !canPush()) return;
    // Still subscribed? Save it again (keeps it filed under whoever is logged in on this browser now)
    navigator.serviceWorker
      .getRegistration("/admin")
      .then((reg) => reg?.pushManager.getSubscription())
      .then(async (sub) => setPush(!!sub && (await subscribePush(sub.toJSON()))))
      .catch(() => {});
  }, [owner]);

  // Live: refresh as soon as a guest does something (then the 30-second poll is only a safety net)
  const tickRef = useRef<() => void>(() => {});
  const live = useLive("admin", () => tickRef.current());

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
        if (!pushOn.current && local.get(`kg.bell.${owner}`) === "on" && typeof Notification !== "undefined" && Notification.permission === "granted") {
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
    tickRef.current = tick;
    tick();
    const timer = setInterval(tick, live ? SAFETY_POLL_MS : POLL_MS);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [owner, path, router, t, live]);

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
      setPush(false);
      disablePush().catch(() => {});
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
      setPush(await enablePush().catch(() => false));
    } else setBell(p === "denied" ? "blocked" : "off");
  }

  // Same cookie as the invite's language switch, so both stay in step on this browser
  function switchLang() {
    document.cookie = `${LANG_COOKIE}=${lang === "vi" ? "en" : "vi"}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }

  const brand = (
    <span className={s.brand}>
      <span className={`${s.logo} ${s.brandSeal}`} aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon.png" alt="" width={64} height={64} />
      </span>
      <span>
        {t.brand}
        <small>{main ? t.mainAccount : name}</small>
      </span>
    </span>
  );

  return (
    <>
      <header className={s.top}>
        {brand}
        <button type="button" onClick={() => setOpen(true)} aria-label={t.menu} aria-expanded={open} aria-controls="admin-side">
          <Svg d={ICON.menu} />
          {total > 0 && <i className={s.dotTop} aria-hidden />}
        </button>
      </header>
      {open && <div className={s.scrim} onClick={() => setOpen(false)} aria-hidden />}
      <nav id="admin-side" className={s.side} data-open={open} aria-label={t.aria}>
        {brand}
        {groups.map((g) => (
          <div key={g.label} role="group" aria-label={g.label}>
            <p className={s.nGroup}>{g.label}</p>
            {g.items.map((i) => (
              <Link key={i.href} href={i.href} className={s.nItem} aria-current={path === i.href ? "page" : undefined}>
                <Svg d={ICON[i.icon]} />
                <span>{i.label}</span>
                {!!i.n && <b className={s.nCount}>{i.n}</b>}
              </Link>
            ))}
          </div>
        ))}
        <div className={s.sideFoot}>
          <a href={invite} target="_blank" rel="noopener" className={s.nItem}>
            <Svg d={ICON.open} />
            <span>{t.view}</span>
          </a>
          {bell !== "none" && (
            <button type="button" className={s.nItem} onClick={toggleBell} aria-pressed={bell === "on"} title={bell === "blocked" ? t.bellBlocked : undefined}>
              <Svg d={bell === "on" ? ICON.bellOn : ICON.bell} />
              <span>{bell === "on" ? t.bellOnShort : t.bellShort}</span>
            </button>
          )}
          {bell === "on" &&
            (push ? (
              <button type="button" className={s.nItem} onClick={() => sendTestPush()}>
                <Svg d={ICON.send} />
                <span>{t.pushTest}</span>
              </button>
            ) : (
              <p className={s.pushNote}>{t.pushOnlyOpen}</p>
            ))}
          {ios && <p className={s.pushNote}>{t.pushIos}</p>}
          <div className={s.nItem} title={t.themeHint}>
            <Svg d={ICON.palette} />
            <select
              className={s.themeSel}
              aria-label={t.theme}
              value={themePref}
              onChange={async (e) => {
                await setAdminTheme(e.target.value).catch(() => {});
                router.refresh();
              }}
            >
              <option value="auto">
                {t.themeAuto}
                {themeNow && themePref === "auto" ? ` (${optionText(templateOptions.find((o) => o.id === themeNow) ?? templateOptions[0], lang).label})` : ""}
              </option>
              <option value="default">{t.themeDefault}</option>
              {templateOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  {optionText(o, lang).label}
                </option>
              ))}
            </select>
          </div>
          <button type="button" className={s.nItem} onClick={switchLang} aria-label={common[lang].switchLabel}>
            <Svg d={ICON.globe} />
            <span>{t.langName}</span>
          </button>
          <form action={logout}>
            <button type="submit" className={s.nItem}>
              <Svg d={ICON.out} />
              <span>{t.logout}</span>
            </button>
          </form>
        </div>
      </nav>
    </>
  );
}

const ICON = {
  cap: <path d="M2 9l10-5 10 5-10 5zM6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  send: <path d="M21 3 10 14M21 3l-7 18-4-7-7-4z" />,
  edit: <path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" />,
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  heart: <path d="M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5c-2.2 4.6-9.2 9-9.2 9z" />,
  chat: <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />,
  pin: <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" />,
  camera: <path d="M4 8h3l2-3h6l2 3h3v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z" />,
  users: <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M18 14a6 6 0 0 1 4 7" />,
  user: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" />,
  palette: <path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5c0-4-4-7.4-9-7.4zM7.5 12.5h.01M9.5 8h.01M14.5 8h.01M17 11.5h.01" />,
  check: <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3zM8.5 12l2.5 2.5 4.5-5" />,
  open: <path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" />,
  bell: <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4" />,
  bellOn: <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4M3 6l2 1.5M21 6l-2 1.5" />,
  globe: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z" />,
  out: <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />,
  code: <path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />,
  film: <path d="M4 4h16v16H4zM8 4v16M16 4v16M4 8h4M4 12h4M4 16h4M16 8h4M16 12h4M16 16h4" />,
};

function Svg({ d }: { d: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {d}
    </svg>
  );
}

/* ---------- Web Push ---------- */

const canPush = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && typeof Notification !== "undefined";

function keyBytes(b64url: string) {
  const b64 = (b64url + "=".repeat((4 - (b64url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

/** Register the service worker, subscribe this device and save it on the server. false = not possible here. */
async function enablePush(): Promise<boolean> {
  if (!canPush()) return false;
  const key = await pushKey();
  if (!key) return false;
  await navigator.serviceWorker.register("/admin-sw.js", { scope: "/admin" });
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  // Subscribed earlier with another key (keys changed on the server): start again
  const old = sub?.options.applicationServerKey;
  if (sub && old && btoa(String.fromCharCode(...new Uint8Array(old))) !== btoa(String.fromCharCode(...keyBytes(key)))) {
    await sub.unsubscribe();
    sub = null;
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) });
  return subscribePush(sub.toJSON());
}

async function disablePush() {
  if (!canPush()) return;
  const reg = await navigator.serviceWorker.getRegistration("/admin");
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  await unsubscribePush(sub.endpoint);
  await sub.unsubscribe();
}
