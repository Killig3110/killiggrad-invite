"use client";

/* The "Request an account" form on the home page, in a dialog. Any link to #xin-tai-khoan opens it (the hero and CTA
   buttons, and the sample invitations' "Want one like this?" button, which links to /#xin-tai-khoan).
   Sent through a server action (app/request-actions.ts); nothing goes by email, and no address is shown. */
import { useEffect, useRef, useState, useTransition } from "react";
import type { Lang } from "@/lib/i18n";
import { landingText, REQUEST_HASH } from "@/lib/landing";
import { cleanUsername, USERNAME_MAX } from "@/lib/owner";
import { sendAccountRequest } from "./request-actions";
import s from "./request.module.css";

const LIMITS = { name: 60, school: 80, ceremony: 40, contact: 120, note: 500 };

export default function RequestDialog({ lang }: { lang: Lang }) {
  const t = landingText[lang].form;
  const ref = useRef<HTMLDialogElement>(null);
  const opened = useRef(0);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [username, setUsername] = useState("");
  const [busy, start] = useTransition();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const sync = () => {
      if (location.hash === `#${REQUEST_HASH}` && !d.open) {
        opened.current = Date.now();
        d.showModal();
      }
    };
    sync();
    window.addEventListener("hashchange", sync);
    // A click on a link to the form when the hash is already set doesn't fire hashchange: open it directly
    const click = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.(`a[href$="#${REQUEST_HASH}"]`);
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      history.replaceState(null, "", `#${REQUEST_HASH}`);
      sync();
    };
    document.addEventListener("click", click);
    return () => {
      window.removeEventListener("hashchange", sync);
      document.removeEventListener("click", click);
    };
  }, []);

  function close() {
    ref.current?.close();
  }
  function onClose() {
    // Drop the hash so the back button and a reload don't reopen it
    if (location.hash === `#${REQUEST_HASH}`) history.replaceState(null, "", location.pathname + location.search);
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("t", String(Date.now() - opened.current));
    fd.set("lang", lang);
    setError("");
    start(async () => {
      const r = await sendAccountRequest(fd).catch(() => ({ ok: false as const, error: "failed" as const }));
      if (!r.ok) return setError(t.errors[r.error]);
      setDone(true);
    });
  }

  return (
    <dialog ref={ref} className={s.dialog} onClose={onClose} aria-labelledby="req-title" onClick={(e) => e.target === ref.current && close()}>
      <div className={s.box}>
        <button type="button" className={s.x} onClick={close} aria-label={t.cancel}>
          ×
        </button>
        {done ? (
          <div className={s.done} role="status">
            <span className={s.check} aria-hidden="true">
              ✓
            </span>
            <h2 id="req-title">{t.doneTitle}</h2>
            <p>{t.doneText}</p>
            <div className={s.row}>
              <button type="button" className={s.primary} onClick={close}>
                {t.cancel}
              </button>
              <button
                type="button"
                className={s.secondary}
                onClick={() => {
                  setDone(false);
                  opened.current = Date.now();
                }}
              >
                {t.again}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className={s.form}>
            <h2 id="req-title">{t.title}</h2>
            <p className={s.intro}>{t.intro}</p>
            <label>
              <span>{t.name}</span>
              <input name="name" required minLength={2} maxLength={LIMITS.name} autoComplete="name" />
            </label>
            <label>
              <span>{t.contact}</span>
              <input name="contact" required minLength={5} maxLength={LIMITS.contact} autoComplete="email" inputMode="email" />
              <small>{t.contactHint}</small>
            </label>
            <label>
              <span>
                {t.username} <em>({t.optional})</em>
              </span>
              <input
                name="username"
                value={username}
                onChange={(e) => setUsername(cleanUsername(e.target.value))}
                maxLength={USERNAME_MAX}
                autoCapitalize="none"
                autoComplete="username"
                spellCheck={false}
              />
              <small>{t.usernameHint}</small>
            </label>
            <div className={s.two}>
              <label>
                <span>
                  {t.school} <em>({t.optional})</em>
                </span>
                <input name="school" maxLength={LIMITS.school} autoComplete="organization" />
              </label>
              <label>
                <span>
                  {t.ceremony} <em>({t.optional})</em>
                </span>
                <input name="ceremony" maxLength={LIMITS.ceremony} placeholder={t.ceremonyPh} />
              </label>
            </div>
            <label>
              <span>
                {t.note} <em>({t.optional})</em>
              </span>
              <textarea name="note" rows={3} maxLength={LIMITS.note} />
            </label>
            {/* Honeypot: hidden from people and screen readers; bots that fill every field get dropped */}
            <div className={s.hp} aria-hidden="true">
              <label>
                Website
                <input name="website" tabIndex={-1} autoComplete="off" />
              </label>
            </div>
            {error && (
              <p className={s.error} role="alert">
                {error}
              </p>
            )}
            <p className={s.privacy}>{t.privacy}</p>
            <div className={s.row}>
              <button className={s.primary} disabled={busy}>
                {busy ? t.sending : t.send}
              </button>
              <button type="button" className={s.secondary} onClick={close}>
                {t.cancel}
              </button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
