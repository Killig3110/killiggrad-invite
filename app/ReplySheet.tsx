"use client";

/* "Reply" button next to the language and style pills. Opens a sheet where the guest says whether they can come
   (and how many people come with them), writes in the guestbook, contacts the owner (Zalo, Messenger, phone) and,
   on the day of the ceremony, sends check-in photos. Only rendered for signed guest links; each part shows only
   when it is available. Also notes, once per tab, that the guest opened the link. */
import { useEffect, useRef, useState, useTransition } from "react";
import { common, locale, type Lang } from "@/lib/i18n";
import type { CheckinError } from "@/lib/checkin";
import { markOpened, sendMessage, sendRsvp, type ReplyError } from "./reply-actions";
import s from "./reply.module.css";

export type ShownMessage = { id: number; who: string; body: string; at: string };
export type Replies = { rsvp: { attending: boolean; companions: number } | null; messages: ShownMessage[]; pending: number };
export type ContactLink = { kind: "zalo" | "messenger" | "phone"; href: string };

type Props = {
  token: string;
  /** Whose invite this is (lib/owner.ts) */
  site: string;
  lang: Lang;
  owner: string;
  replies: Replies | null;
  contacts: ContactLink[];
  checkin: { count: number } | null;
};

const MAX_COMPANIONS = 10;
const MAX_MESSAGE = 500;

/** Shrink a photo to at most 1600px and re-encode it as JPEG (this also strips EXIF data such as GPS) */
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return new Promise((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error("toBlob"))), "image/jpeg", 0.85));
}

export default function ReplySheet({ token, site, lang, owner, replies, contacts, checkin }: Props) {
  const t = common[lang].reply;
  const [open, setOpen] = useState(false);

  // Count the open once per tab (reloads don't count again)
  useEffect(() => {
    const key = "kg.opened." + token.slice(-12);
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // private mode: still count
    }
    markOpened(token, site).catch(() => {});
  }, [token, site]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (!replies && !contacts.length && !checkin) return null;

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
            {checkin && <CheckinPart token={token} site={site} lang={lang} owner={owner} count={checkin.count} />}
            {replies && <RsvpPart token={token} site={site} lang={lang} saved={replies.rsvp} />}
            {replies && <BookPart token={token} site={site} lang={lang} owner={owner} messages={replies.messages} pending={replies.pending} />}
            {contacts.length > 0 && (
              <section aria-labelledby="contact-h">
                <h3 id="contact-h">{t.contact(owner)}</h3>
                <div className={s.contacts}>
                  {contacts.map((c) => (
                    <a key={c.kind} href={c.href} target={c.kind === "phone" ? undefined : "_blank"} rel="noopener noreferrer" data-kind={c.kind}>
                      {t[c.kind]}
                    </a>
                  ))}
                </div>
              </section>
            )}
            {replies && <p className={s.privacy}>{t.openNote(owner)}</p>}
          </div>
        </>
      )}
    </>
  );
}

function RsvpPart({ token, site, lang, saved: initial }: { token: string; site: string; lang: Lang; saved: Replies["rsvp"] }) {
  const t = common[lang].reply;
  const [saved, setSaved] = useState(initial);
  const [attending, setAttending] = useState<boolean | null>(initial?.attending ?? null);
  const [companions, setCompanions] = useState(initial?.companions ?? 0);
  const [note, setNote] = useState("");
  const [busy, start] = useTransition();
  const changed = attending !== null && (attending !== saved?.attending || (attending && companions !== saved?.companions));

  function submit() {
    if (attending === null) return;
    setNote("");
    start(async () => {
      const r = await sendRsvp(token, site, attending, attending ? companions : 0).catch(() => ({ ok: false as const, error: "failed" as ReplyError }));
      if (r.ok) {
        setSaved({ attending: r.attending, companions: r.companions });
        setCompanions(r.companions);
        setNote(t.thanks);
      } else setNote(t.errors[r.error]);
    });
  }

  return (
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
      {note && (
        <p className={s.note} role="status">
          {note}
        </p>
      )}
    </section>
  );
}

function BookPart({ token, site, lang, owner, messages, pending }: { token: string; site: string; lang: Lang; owner: string; messages: ShownMessage[]; pending: number }) {
  const t = common[lang].reply;
  const [body, setBody] = useState("");
  const [waiting, setWaiting] = useState(pending);
  const [note, setNote] = useState("");
  const [busy, start] = useTransition();
  const dateFmt = new Intl.DateTimeFormat(locale(lang), { day: "numeric", month: "short", timeZone: "Asia/Ho_Chi_Minh" });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return setNote(t.errors.empty);
    setNote("");
    start(async () => {
      const r = await sendMessage(token, site, body).catch(() => ({ ok: false as const, error: "failed" as ReplyError }));
      if (r.ok) {
        setBody("");
        setWaiting((n) => n + 1);
        setNote(t.sent(owner));
      } else setNote(t.errors[r.error]);
    });
  }

  return (
    <section aria-labelledby="book-h">
      <h3 id="book-h">{t.book}</h3>
      <form onSubmit={submit}>
        <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={MAX_MESSAGE} rows={3} placeholder={t.placeholder(owner)} aria-labelledby="book-h" />
        <button type="submit" className={s.main} disabled={busy || !body.trim()}>
          {busy ? t.sending : t.send}
        </button>
      </form>
      {note ? (
        <p className={s.note} role="status">
          {note}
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
  );
}

function CheckinPart({ token, site, lang, owner, count }: { token: string; site: string; lang: Lang; owner: string; count: number }) {
  const t = common[lang].reply;
  const input = useRef<HTMLInputElement>(null);
  const [sent, setSent] = useState(count);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setNote("");
    try {
      let photo: Blob;
      try {
        photo = await shrink(file);
      } catch {
        setNote(t.checkinErrors.badPhoto);
        return;
      }
      const form = new FormData();
      form.set("to", token);
      form.set("u", site);
      form.set("photo", photo, "checkin.jpg");
      const res = await fetch("/api/checkin", { method: "POST", body: form });
      const r = (await res.json().catch(() => ({ ok: false, error: "failed" }))) as { ok: boolean; error?: CheckinError };
      if (r.ok) {
        setSent((n) => n + 1);
        setNote(t.uploaded);
      } else setNote(t.checkinErrors[r.error ?? "failed"] ?? t.checkinErrors.failed);
    } catch {
      setNote(t.checkinErrors.failed);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <section aria-labelledby="checkin-h">
      <h3 id="checkin-h">{t.checkin}</h3>
      <p className={s.hint}>{t.checkinIntro(owner)}</p>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
      <button type="button" className={s.main} onClick={() => input.current?.click()} disabled={busy}>
        {busy ? t.uploading : t.takePhoto}
      </button>
      {note ? (
        <p className={s.note} role="status">
          {note}
        </p>
      ) : (
        sent > 0 && <p className={s.hint}>{t.photoCount(sent)}</p>
      )}
    </section>
  );
}
