"use client";

/* The Reply sheet, opened from the guest buttons (GuestLayer.tsx). Tabs: RSVP (coming or not, with how many people),
   wishes (shown right away on the invite), private chat with the owner, and the meeting spots before the day.
   Contact buttons (Zalo, Messenger, phone) are on the guest buttons themselves, not in here. */
import { useEffect, useState, useTransition } from "react";
import { common, locale, type Lang } from "@/lib/i18n";
import type { DayPlan } from "@/lib/day";
import type { ShownMessage } from "@/lib/wishes";
import { joinOpen, sendMessage, sendRsvp, type ReplyError } from "./reply-actions";
import ChatPart from "./ChatPart";
import { SpotsView } from "./DayHub";
import s from "./reply.module.css";
import d from "./day.module.css";

export type { ShownMessage };
export type Rsvp = { attending: boolean; companions: number } | null;
export type Replies = { rsvp: Rsvp; messages: ShownMessage[]; pending: number };
export type ContactLink = { kind: "zalo" | "messenger" | "phone"; href: string };
export type ReplyTab = "rsvp" | "wish" | "chat" | "spots";

type Props = {
  token: string;
  /** Whose invite this is (lib/owner.ts) */
  site: string;
  lang: Lang;
  owner: string;
  replies: Replies | null;
  /** Meeting spots to show before the day (read-only); null = none or shown in the day sheet instead */
  spots: DayPlan | null;
  /** Private chat with the owner (needs storage) */
  chat: boolean;
  tab: ReplyTab;
  onTab: (t: ReplyTab) => void;
  onClose: () => void;
  onRsvp: (r: Rsvp) => void;
  /** A wish was sent: float it on the card right away */
  onWish: (w: ShownMessage) => void;
  wishes: ShownMessage[];
  /** An open link: the RSVP asks for the person's name, and wishes/chat wait until they have their own link */
  open?: boolean;
};

const MAX_COMPANIONS = 10;

/** Where this browser keeps the own link it got from an open link */
export const openKey = (openId: string) => `kg.open.${openId}`;
const MAX_MESSAGE = 500;

export default function ReplySheet({ token, site, lang, owner, replies, spots, chat, tab, onTab, onClose, onRsvp, onWish, wishes, open = false }: Props) {
  const t = common[lang].reply;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const tabs: { id: ReplyTab; label: string }[] = [
    ...(replies ? [{ id: "rsvp" as const, label: t.tabRsvp }, ...(open ? [] : [{ id: "wish" as const, label: t.tabWish }])] : []),
    ...(chat ? [{ id: "chat" as const, label: t.tabChat }] : []),
    ...(spots ? [{ id: "spots" as const, label: t.tabSpots }] : []),
  ];
  const cur = tabs.some((x) => x.id === tab) ? tab : tabs[0]?.id;

  return (
    <>
      <div className={s.scrim} onClick={onClose} />
      <div className={s.sheet} id="reply-sheet" role="dialog" aria-modal="true" aria-labelledby="reply-h">
        <div className={s.top}>
          <h2 id="reply-h">{t.heading}</h2>
          <button type="button" className={s.x} onClick={onClose} aria-label={t.close}>
            ×
          </button>
        </div>
        {tabs.length > 1 && (
          <div className={d.tabs} role="tablist">
            {tabs.map((x) => (
              <button key={x.id} type="button" role="tab" aria-selected={cur === x.id} onClick={() => onTab(x.id)}>
                {x.label}
              </button>
            ))}
          </div>
        )}
        {cur === "rsvp" && replies && <RsvpPart token={token} site={site} lang={lang} saved={replies.rsvp} onSaved={onRsvp} open={open} />}
        {cur === "wish" && replies && <BookPart token={token} site={site} lang={lang} owner={owner} messages={wishes} onWish={onWish} />}
        {cur === "chat" && chat && (
          <section>
            <ChatPart token={token} site={site} lang={lang} owner={owner} />
          </section>
        )}
        {cur === "spots" && spots && <SpotsView lang={lang} owner={owner} plan={spots} live={null} />}
        {replies && <p className={s.privacy}>{t.openNote(owner)}</p>}
      </div>
    </>
  );
}

function RsvpPart({ token, site, lang, saved: initial, onSaved, open }: { token: string; site: string; lang: Lang; saved: Rsvp; onSaved: (r: Rsvp) => void; open: boolean }) {
  const t = common[lang].reply;
  const [saved, setSaved] = useState(initial);
  const [attending, setAttending] = useState<boolean | null>(initial?.attending ?? null);
  const [companions, setCompanions] = useState(initial?.companions ?? 0);
  const [note, setNote] = useState("");
  const [name, setName] = useState("");
  const [hp, setHp] = useState(""); // honeypot: hidden from people, bots fill it
  const [busy, start] = useTransition();
  const changed = attending !== null && (attending !== saved?.attending || (attending && companions !== saved?.companions)) && (!open || !!name.trim());

  function submit() {
    if (attending === null) return;
    setNote("");
    if (open) {
      start(async () => {
        const r = await joinOpen(token, site, name, attending, attending ? companions : 0, hp).catch(() => ({ ok: false as const, error: "failed" as ReplyError }));
        if (!r.ok) return setNote(t.errors[r.error]);
        setNote(t.thanks);
        // Switch to the person's own link: a later change updates this answer, and wishes/chat carry their name
        try {
          localStorage.setItem(openKey(token.slice(-12)), r.token);
        } catch {}
        const u = new URL(location.href);
        u.searchParams.set("to", r.token);
        setTimeout(() => location.replace(u.toString()), 700);
      });
      return;
    }
    start(async () => {
      const r = await sendRsvp(token, site, attending, attending ? companions : 0).catch(() => ({ ok: false as const, error: "failed" as ReplyError }));
      if (r.ok) {
        setSaved({ attending: r.attending, companions: r.companions });
        onSaved({ attending: r.attending, companions: r.companions });
        setCompanions(r.companions);
        setNote(t.thanks);
      } else setNote(t.errors[r.error]);
    });
  }

  return (
    <section aria-labelledby="rsvp-h">
      <h3 id="rsvp-h">{t.rsvpQ}</h3>
      {open && (
        <>
          <p className={s.hint}>{t.openIntro}</p>
          <label className={s.name}>
            <span>{t.yourName}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" placeholder={t.yourNamePh} required />
          </label>
          <input className={s.hp} tabIndex={-1} autoComplete="off" aria-hidden="true" value={hp} onChange={(e) => setHp(e.target.value)} name="website" />
        </>
      )}
      {saved && <p className={s.state}>{saved.attending ? t.savedYes(saved.companions) : t.savedNo}</p>}
      <div className={s.choices} role="radiogroup" aria-labelledby="rsvp-h">
        <button type="button" role="radio" aria-checked={attending === true} onClick={() => setAttending(true)}>
          {t.yes}
        </button>
        <button type="button" role="radio" aria-checked={attending === false} onClick={() => setAttending(false)}>
          {t.no}
        </button>
      </div>
      {attending && (
        <div className={s.count}>
          <span id="comp-l">{t.companions}</span>
          <div role="group" aria-labelledby="comp-l">
            <button type="button" onClick={() => setCompanions((n) => Math.max(0, n - 1))} disabled={companions <= 0} aria-label={t.less}>
              −
            </button>
            <output aria-live="polite">{companions}</output>
            <button type="button" onClick={() => setCompanions((n) => Math.min(MAX_COMPANIONS, n + 1))} disabled={companions >= MAX_COMPANIONS} aria-label={t.more}>
              +
            </button>
          </div>
        </div>
      )}
      <button type="button" className={s.main} onClick={submit} disabled={!changed || busy}>
        {busy ? t.saving : t.save}
      </button>
      {saved && !changed && !note && <p className={s.hint}>{t.changeHint}</p>}
      {open && !note && <p className={s.hint}>{t.openWish}</p>}
      {note && (
        <p className={s.note} role="status">
          {note}
        </p>
      )}
    </section>
  );
}

function BookPart({ token, site, lang, owner, messages, onWish }: { token: string; site: string; lang: Lang; owner: string; messages: ShownMessage[]; onWish: (w: ShownMessage) => void }) {
  const t = common[lang].reply;
  const [body, setBody] = useState("");
  const [note, setNote] = useState("");
  const [busy, start] = useTransition();
  const dateFmt = new Intl.DateTimeFormat(locale(lang), { day: "numeric", month: "short", timeZone: "Asia/Ho_Chi_Minh" });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return setNote(t.errors.empty);
    setNote("");
    start(async () => {
      const r = await sendMessage(token, site, body, lang).catch(() => ({ ok: false as const, error: "failed" as ReplyError }));
      if (r.ok) {
        setBody("");
        setNote(t.sent(owner));
        onWish(r.wish);
      } else setNote(t.errors[r.error]);
    });
  }

  return (
    <section aria-labelledby="book-h">
      <h3 id="book-h" className={s.hint}>
        {t.wishIntro(owner)}
      </h3>
      <form onSubmit={submit}>
        <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={MAX_MESSAGE} rows={3} placeholder={t.wishPh(owner)} aria-label={t.book} />
        <button type="submit" className={s.main} disabled={busy || !body.trim()}>
          {busy ? t.sending : t.sendWish}
        </button>
      </form>
      {note && (
        <p className={s.note} role="status">
          {note}
        </p>
      )}
      {messages.length ? (
        <ul className={s.msgs}>
          {messages.map((m) => (
            <li key={m.id}>
              <p>{m.body}</p>
              <span>
                {m.who} · {dateFmt.format(new Date(m.at))}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={s.hint}>{t.noMessages}</p>
      )}
    </section>
  );
}
