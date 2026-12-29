"use client";

/* Everything a guest can do on top of the invite, in the template's colours (lib/guest-theme.ts):
   - a row of buttons above the template's bottom bar: Reply (RSVP, wishes, private chat), the ceremony-day button on
     the day, and the owner's Zalo / Messenger / phone right there (not hidden in a sheet);
   - a hint bubble with a bouncing arrow pointing at the button the guest hasn't used yet (Today on the day, else
     RSVP), and a pulsing ring around it;
   - wishes rising over the card like comments on a live stream (also for the owner looking at their own invite);
   - a note when the owner wrote to the guest, and an unread dot on the chat button.
   New wishes and unread messages arrive at once through the live channels (lib/live-client.tsx); without them they
   are checked every 20 seconds while the page is visible (ping in reply-actions.ts).
   token = "" for the owner viewing their own invite without a guest link: then only the wishes show. */
import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { common, type Lang } from "@/lib/i18n";
import type { DayPlan } from "@/lib/day";
import { themeVars, type GuestTheme } from "@/lib/guest-theme";
import { LiveProvider, SAFETY_POLL_MS, useLive } from "@/lib/live-client";
import type { LiveConfig } from "@/lib/live-types";
import { markOpened, ping } from "./reply-actions";
import ReplySheet, { openKey, type ContactLink, type Replies, type ReplyTab, type Rsvp, type ShownMessage } from "./ReplySheet";
import DayHub from "./DayHub";
import LanguageSwitcher from "./LanguageSwitcher";
import s from "./reply.module.css";

type Props = {
  token: string;
  site: string;
  lang: Lang;
  /** The graduate's short name */
  owner: string;
  theme: GuestTheme;
  /** The invite has an English version: show the language button */
  english: boolean;
  replies: Replies | null;
  contacts: ContactLink[];
  /** Meeting spots before the day (shown read-only in the Reply sheet) */
  spots: DayPlan | null;
  chat: boolean;
  /** An open link: the RSVP asks for the person's name and makes them their own link (ReplySheet) */
  open?: boolean;
  /** Ceremony day: the plan, whether this is the owner's preview, check-in photos sent (null = no photos) */
  day: { plan: DayPlan; preview: boolean; photos: number | null } | null;
  /** Wishes to float on the card (newest first); null = don't show them */
  wishes: ShownMessage[] | null;
  /** Live update channels (lib/live.ts); null = poll only */
  live: LiveConfig;
};

const PING_MS = 20000;
const WISH_EVERY = 2600; // a new bubble every 2.6 s
const WISH_LIFE = 9000; // each one rises for 9 s
const ICON = {
  reply: <path d="M4 5h16v11H8l-4 4z" />,
  star: <path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z" />,
  chat: (
    <>
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
      <path d="M8.5 12h.01M12 12h.01M15.5 12h.01" />
    </>
  ),
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />,
  messenger: (
    <>
      <path d="M12 3C7 3 3 6.7 3 11.3c0 2.6 1.3 4.9 3.3 6.4V21l3-1.7c.9.3 1.8.4 2.7.4 5 0 9-3.7 9-8.4S17 3 12 3z" />
      <path d="m7.5 13.5 3-3.2 2.2 2.2 3.8-3.2-3 3.2-2.2-2.2z" />
    </>
  ),
  contact: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
  down: <path d="M12 4v15M6 13l6 6 6-6" />,
  heart: <path d="M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5c-2.2 4.6-9.2 9-9.2 9z" />,
};
const Svg = ({ d }: { d: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);

/** Remembered on this device: localStorage, or nothing in private mode */
const store = {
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

export default function GuestLayer(p: Props) {
  return (
    <LiveProvider config={p.live}>
      <Layer {...p} />
    </LiveProvider>
  );
}

function Layer(p: Props) {
  const { token, site, lang, owner, replies, contacts, day } = p;
  const t = common[lang].reply;
  const td = common[lang].day;
  const guest = !!token;
  const id = token.slice(-12);

  const [sheet, setSheet] = useState<null | "reply" | "day">(null);
  const [tab, setTab] = useState<ReplyTab>("rsvp");
  const [rsvp, setRsvp] = useState<Rsvp>(replies?.rsvp ?? null);
  const [wishes, setWishes] = useState<ShownMessage[]>(p.wishes ?? []);
  const [fresh, setFresh] = useState<ShownMessage[]>([]); // just arrived: float these first
  const [unread, setUnread] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [hint, setHint] = useState<null | "day" | "rsvp">(null);
  const [dayOpened, setDayOpened] = useState(true);
  const [stream, setStream] = useState(true);
  const lastWish = useRef(Math.max(0, ...(p.wishes ?? []).map((w) => w.id)));
  const lastUnread = useRef(0);
  const dayBtn = useRef<HTMLButtonElement>(null);
  const replyBtn = useRef<HTMLButtonElement>(null);
  const bubble = useRef<HTMLDivElement>(null);

  // Point the hint's arrow at the button it is about
  useLayoutEffect(() => {
    if (!hint) return;
    const place = () => {
      const b = bubble.current;
      const to = (hint === "day" ? dayBtn : replyBtn).current;
      if (!b || !to) return;
      const br = b.getBoundingClientRect();
      const tr = to.getBoundingClientRect();
      const x = Math.min(br.width - 24, Math.max(24, tr.left + tr.width / 2 - br.left));
      b.style.setProperty("--ax", `${x}px`);
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [hint]);

  // Someone who already answered through this open link goes straight to their own link
  useEffect(() => {
    if (!p.open) return;
    const mine = store.get(openKey(id));
    if (mine && /^[A-Za-z0-9_.-]{20,300}$/.test(mine)) {
      const u = new URL(location.href);
      u.searchParams.set("to", mine);
      location.replace(u.toString());
    }
  }, [p.open, id]);

  // Count the open once per tab (reloads don't count again)
  useEffect(() => {
    if (!guest) return;
    const key = "kg.opened." + id;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {}
    markOpened(token, site).catch(() => {});
  }, [guest, id, token, site]);

  // Which hint to show, a moment after the page opens (behind the envelope until it is opened)
  useEffect(() => {
    setStream(store.get("kg.wishes") !== "off");
    if (!guest) return;
    const dayDone = !day || store.get(`kg.hint.day.${id}`) === "1";
    setDayOpened(dayDone);
    const rsvpDone = !replies || !!replies.rsvp || store.get(`kg.hint.rsvp.${id}`) === "1";
    let session = "";
    try {
      session = sessionStorage.getItem(`kg.hint.x.${id}`) ?? "";
    } catch {}
    const next = !dayDone ? "day" : !rsvpDone ? "rsvp" : null;
    if (!next || session === next) return;
    const timer = setTimeout(() => setHint(next), 2500);
    return () => clearTimeout(timer);
  }, [guest, id, day, replies]);

  const openReply = useCallback(
    (to?: ReplyTab) => {
      setTab(to ?? (rsvp || !replies ? (replies ? "wish" : "chat") : "rsvp"));
      setSheet("reply");
      if (to === "chat") setUnread(0);
      if (hint === "rsvp") setHint(null);
      store.set(`kg.hint.rsvp.${id}`, "1");
    },
    [rsvp, replies, hint, id],
  );
  const openDay = useCallback(() => {
    setSheet("day");
    setDayOpened(true);
    if (hint === "day") setHint(null);
    store.set(`kg.hint.day.${id}`, "1");
  }, [hint, id]);
  const close = useCallback(() => setSheet(null), []);
  const closeHint = () => {
    try {
      if (hint) sessionStorage.setItem(`kg.hint.x.${id}`, hint);
    } catch {}
    setHint(null);
  };

  // New wishes and unread messages
  const alive = useRef(true);
  const enabled = p.wishes !== null || guest;
  const tick = useCallback(async () => {
    if (document.hidden) return;
    const r = await ping(site, token, lang, lastWish.current).catch(() => null);
    if (!alive.current || !r?.ok) return;
    if (r.wishes.length) {
      lastWish.current = Math.max(lastWish.current, ...r.wishes.map((w) => w.id));
      setWishes((old) => [...r.wishes.filter((w) => !old.some((o) => o.id === w.id)), ...old]);
      setFresh((f) => [...f, ...r.wishes]);
    }
    if (r.unread > lastUnread.current) setToast(t.toastChat(owner));
    lastUnread.current = r.unread;
    setUnread(r.unread);
  }, [site, token, lang, owner, t]);
  const liveWish = useLive("wish", tick);
  const liveChat = useLive("guest", tick);
  const connected = liveWish && (!guest || liveChat);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const first = setTimeout(tick, 1500);
    return () => clearTimeout(first);
  }, [enabled, tick]);

  useEffect(() => {
    if (!enabled) return;
    const timer = setInterval(tick, connected ? SAFETY_POLL_MS : PING_MS);
    return () => clearInterval(timer);
  }, [enabled, tick, connected]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 8000);
    return () => clearTimeout(timer);
  }, [toast]);

  const toggleStream = () => {
    setStream((on) => {
      store.set("kg.wishes", on ? "off" : "on");
      return !on;
    });
  };

  // Buttons: contacts get their own buttons unless the row would be too long for a phone
  const many = contacts.length >= 3 || (!!day && contacts.length >= 2);
  const showWishes = p.wishes !== null && wishes.length > 0;
  const style = themeVars(p.theme) as React.CSSProperties;

  return (
    <div className={s.layer} style={style}>
      <div className={s.tools}>
        {showWishes && (
          <button type="button" className={s.pill} aria-pressed={stream} onClick={toggleStream} title={stream ? t.wishesHide : t.wishesShow} aria-label={stream ? t.wishesHide : t.wishesShow}>
            <Svg d={ICON.heart} />
            <span>{wishes.length}</span>
          </button>
        )}
        {p.english && (
          <Suspense>
            <LanguageSwitcher current={lang} className={s.pill} />
          </Suspense>
        )}
      </div>

      {showWishes && stream && !sheet && <WishStream wishes={wishes} fresh={fresh} onShown={(wid) => setFresh((f) => f.filter((w) => w.id !== wid))} />}

      {guest && (
        <nav className={s.dock} aria-label={t.heading}>
          <div className={s.dockIn}>
            {day && (
              <button ref={dayBtn} type="button" className={`${s.dMain} ${s.dDay} ${dayOpened ? "" : s.pulse}`} onClick={openDay} aria-haspopup="dialog">
                <Svg d={ICON.star} />
                {td.open}
              </button>
            )}
            {(replies || p.chat || p.spots) && (
              <button
                ref={replyBtn}
                type="button"
                className={day ? `${s.dBtn} ${!rsvp && replies ? s.pulse : ""}` : `${s.dMain} ${!rsvp && replies ? s.pulse : ""}`}
                onClick={() => openReply()}
                aria-haspopup="dialog"
                aria-label={day ? (rsvp ? t.dockReply : t.dockRsvp) : undefined}
                title={day ? (rsvp ? t.dockReply : t.dockRsvp) : undefined}
              >
                <Svg d={ICON.reply} />
                {!day && (rsvp || !replies ? t.dockReply : t.dockRsvp)}
              </button>
            )}
            {p.chat && (
              <button type="button" className={s.dBtn} onClick={() => openReply("chat")} aria-label={t.chatBtn(owner)} title={t.chatBtn(owner)}>
                <Svg d={ICON.chat} />
                {unread > 0 && <span className={s.dot}>{unread}</span>}
              </button>
            )}
            {contacts.length > 0 && <span className={s.sep} aria-hidden />}
            {many ? <ContactMenu contacts={contacts} lang={lang} /> : contacts.map((c) => <ContactLinkButton key={c.kind} c={c} lang={lang} />)}
          </div>
        </nav>
      )}

      {hint && !sheet && (
        <div className={s.hintBox}>
          <div ref={bubble} className={s.bubble} role="button" tabIndex={0} onClick={() => (hint === "day" ? openDay() : openReply())} onKeyDown={(e) => e.key === "Enter" && (hint === "day" ? openDay() : openReply())}>
            <span>
              <b>{hint === "day" ? td.bannerToday(owner) : t.hintRsvp(owner)}</b>
              <small>{hint === "day" ? (day?.preview ? td.bannerPreview : td.bannerSub) : t.hintRsvpSub}</small>
            </span>
            <button
              type="button"
              className={s.bx}
              aria-label={td.dismiss}
              onClick={(e) => {
                e.stopPropagation();
                closeHint();
              }}
            >
              ×
            </button>
            <i className={s.arrow} aria-hidden />
            <i className={s.bounce} aria-hidden>
              <Svg d={ICON.down} />
            </i>
          </div>
        </div>
      )}

      {toast && !sheet && (
        <button
          type="button"
          className={s.toast}
          role="status"
          onClick={() => {
            setToast(null);
            openReply("chat");
          }}
        >
          <Svg d={ICON.chat} />
          <span>{toast}</span>
          <b>{t.toastOpen}</b>
        </button>
      )}

      {sheet === "reply" && (
        <ReplySheet
          token={token}
          site={site}
          lang={lang}
          owner={owner}
          replies={replies}
          spots={p.spots}
          chat={p.chat}
          open={!!p.open}
          tab={tab}
          onTab={(x) => {
            setTab(x);
            if (x === "chat") setUnread(0);
          }}
          onClose={close}
          onRsvp={setRsvp}
          onWish={(w) => {
            lastWish.current = Math.max(lastWish.current, w.id);
            setWishes((old) => [w, ...old]);
            setFresh((f) => [...f, w]);
          }}
          wishes={wishes}
        />
      )}
      {sheet === "day" && day && (
        <DayHub token={token} site={site} lang={lang} owner={owner} plan={day.plan} preview={day.preview} photos={day.photos} onClose={close} onChatSeen={() => setUnread(0)} />
      )}
    </div>
  );
}

function contactLabel(c: ContactLink, lang: Lang) {
  return common[lang].reply[c.kind];
}

function ContactIcon({ kind }: { kind: ContactLink["kind"] }) {
  if (kind === "zalo") return <b style={{ font: "800 12px/1 system-ui,sans-serif", letterSpacing: "-.02em" }}>Zalo</b>;
  return <Svg d={kind === "phone" ? ICON.phone : ICON.messenger} />;
}

function ContactLinkButton({ c, lang }: { c: ContactLink; lang: Lang }) {
  const label = contactLabel(c, lang);
  return (
    <a className={s.dBtn} href={c.href} target={c.kind === "phone" ? undefined : "_blank"} rel="noopener noreferrer" aria-label={label} title={label}>
      <ContactIcon kind={c.kind} />
    </a>
  );
}

function ContactMenu({ contacts, lang }: { contacts: ContactLink[]; lang: Lang }) {
  const [open, setOpen] = useState(false);
  const t = common[lang].reply;
  return (
    <span className={s.wrap}>
      <button type="button" className={s.dBtn} aria-expanded={open} onClick={() => setOpen((o) => !o)} aria-label={t.contactBtn} title={t.contactBtn}>
        <Svg d={ICON.contact} />
      </button>
      {open && (
        <span className={s.menu}>
          {contacts.map((c) => (
            <a key={c.kind} href={c.href} target={c.kind === "phone" ? undefined : "_blank"} rel="noopener noreferrer">
              <ContactIcon kind={c.kind} />
              {contactLabel(c, lang)}
            </a>
          ))}
        </span>
      )}
    </span>
  );
}

/* ---------- Wishes rising over the card ---------- */
type Bubble = { key: number; wish: ShownMessage; isNew: boolean };

function initial(who: string) {
  const w = who.trim().split(/\s+/);
  return (w[w.length - 1]?.[0] ?? "♥").toUpperCase();
}

function WishStream({ wishes, fresh, onShown }: { wishes: ShownMessage[]; fresh: ShownMessage[]; onShown: (id: number) => void }) {
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const next = useRef(0); // position in the loop through all wishes (oldest first)
  const seq = useRef(0);
  const latest = useRef({ wishes, fresh, onShown });
  latest.current = { wishes, fresh, onShown };

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const add = () => {
      const { wishes: all, fresh: news, onShown: shown } = latest.current;
      let wish: ShownMessage | undefined;
      let isNew = false;
      if (news.length) {
        wish = news[0];
        isNew = true;
        shown(wish.id);
      } else if (all.length) {
        const ordered = [...all].reverse();
        // After a full round, a short pause before starting again
        if (next.current >= ordered.length) {
          next.current = -2;
          return;
        }
        if (next.current < 0) {
          next.current++;
          return;
        }
        wish = ordered[next.current++];
      }
      if (!wish) return;
      const key = ++seq.current;
      setBubbles((b) => [...b.slice(-5), { key, wish: wish!, isNew }]);
      setTimeout(() => setBubbles((b) => b.filter((x) => x.key !== key)), WISH_LIFE);
    };
    add();
    const timer = setInterval(add, WISH_EVERY);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className={s.stream} aria-hidden="true">
      {bubbles.map((b) => (
        <div key={b.key} className={s.wish} data-new={b.isNew}>
          <span className={s.av}>{initial(b.wish.who)}</span>
          <span>
            <b>{b.wish.who}</b>
            <p>{b.wish.body}</p>
          </span>
        </div>
      ))}
    </div>
  );
}
