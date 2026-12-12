"use client";

/* "Reply" button in the top-left corner of the invite. Opens a sheet where the guest says whether they can come
   (and how many people come with them) and writes in the guestbook. Approved messages show below.
   Only rendered for signed guest links. Also notes, once per tab, that the guest opened the link. */
import { useEffect, useState, useTransition } from "react";
import { common, locale, type Lang } from "@/lib/i18n";
import { markOpened, sendMessage, sendRsvp, type ReplyError } from "./reply-actions";
import s from "./reply.module.css";

export type ShownMessage = { id: number; who: string; body: string; at: string };

type Props = {
  token: string;
  lang: Lang;
  owner: string;
  rsvp: { attending: boolean; companions: number } | null;
  messages: ShownMessage[];
  pending: number;
};

const MAX_COMPANIONS = 10;
const MAX_MESSAGE = 500;

export default function ReplySheet({ token, lang, owner, rsvp, messages, pending }: Props) {
  const t = common[lang].reply;
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(rsvp);
  const [attending, setAttending] = useState<boolean | null>(rsvp?.attending ?? null);
  const [companions, setCompanions] = useState(rsvp?.companions ?? 0);
  const [rsvpNote, setRsvpNote] = useState<string>("");
  const [body, setBody] = useState("");
  const [waiting, setWaiting] = useState(pending);
  const [bookNote, setBookNote] = useState<string>("");
  const [savingRsvp, startRsvp] = useTransition();
  const [sending, startSend] = useTransition();

  // Count the open once per tab (reloads don't count again)
  useEffect(() => {
    const key = "kg.opened." + token.slice(-12);
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // private mode: still count
    }
    markOpened(token).catch(() => {});
  }, [token]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const errorText = (e: ReplyError) => t.errors[e];
  const changed = attending !== null && (attending !== saved?.attending || (attending && companions !== saved?.companions));

  function submitRsvp() {
    if (attending === null) return;
    setRsvpNote("");
    startRsvp(async () => {
      const r = await sendRsvp(token, attending, attending ? companions : 0).catch(() => ({ ok: false as const, error: "failed" as const }));
      if (r.ok) {
        setSaved({ attending: r.attending, companions: r.companions });
        setCompanions(r.companions);
        setRsvpNote(t.thanks);
      } else setRsvpNote(errorText(r.error));
    });
  }

  function submitMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return setBookNote(t.errors.empty);
    setBookNote("");
    startSend(async () => {
      const r = await sendMessage(token, body).catch(() => ({ ok: false as const, error: "failed" as const }));
      if (r.ok) {
        setBody("");
        setWaiting((n) => n + 1);
        setBookNote(t.sent(owner));
      } else setBookNote(errorText(r.error));
    });
  }

  const dateFmt = new Intl.DateTimeFormat(locale(lang), { day: "numeric", month: "short", timeZone: "Asia/Ho_Chi_Minh" });

  return (
    <>
      <button type="button" className={s.pill} aria-expanded={open} aria-controls="reply-sheet" onClick={() => setOpen((o) => !o)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M4 5h16v11H8l-4 4z" />
        </svg>
        <span className={s.label}>{t.open}</span>
      </button>
      {open && (
        <>
          <div className={s.scrim} onClick={() => setOpen(false)} />
          <div className={s.sheet} id="reply-sheet" role="dialog" aria-modal="true" aria-labelledby="reply-h">
            <div className={s.top}>
              <h2 id="reply-h">{t.heading}</h2>
              <button type="button" className={s.x} onClick={() => setOpen(false)} aria-label={t.close}>
                ×
              </button>
            </div>

            <section aria-labelledby="rsvp-h">
              <h3 id="rsvp-h">{t.rsvpQ}</h3>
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
                    <button
                      type="button"
                      onClick={() => setCompanions((n) => Math.min(MAX_COMPANIONS, n + 1))}
                      disabled={companions >= MAX_COMPANIONS}
                      aria-label={t.more}
                    >
                      +
                    </button>
                  </div>
                </div>
              )}
              <button type="button" className={s.main} onClick={submitRsvp} disabled={!changed || savingRsvp}>
                {savingRsvp ? t.saving : t.save}
              </button>
              {saved && !changed && !rsvpNote && <p className={s.hint}>{t.changeHint}</p>}
              {rsvpNote && (
                <p className={s.note} role="status">
                  {rsvpNote}
                </p>
              )}
            </section>

            <section aria-labelledby="book-h">
              <h3 id="book-h">{t.book}</h3>
              <form onSubmit={submitMessage}>
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  maxLength={MAX_MESSAGE}
                  rows={3}
                  placeholder={t.placeholder(owner)}
                  aria-labelledby="book-h"
                />
                <button type="submit" className={s.main} disabled={sending || !body.trim()}>
                  {sending ? t.sending : t.send}
                </button>
              </form>
              {bookNote ? (
                <p className={s.note} role="status">
                  {bookNote}
                </p>
              ) : (
                waiting > 0 && <p className={s.hint}>{t.pending(waiting)}</p>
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

            <p className={s.privacy}>{t.openNote(owner)}</p>
          </div>
        </>
      )}
    </>
  );
}
