"use client";

/* Guestbook: wishes show on the invite as soon as they are sent; here the owner can hide, show again or delete them. */
import { useState, useTransition } from "react";
import { adminText } from "@/lib/admin-dict";
import { guestLabel } from "@/lib/guest";
import { locale, type Lang } from "@/lib/i18n";
import type { Message } from "@/lib/store";
import { approveMessage, removeMessage } from "../../guestbook-actions";
import g from "../../generator.module.css";
import s from "./moderation.module.css";

export default function Moderation({ lang, initial }: { lang: Lang; initial: Message[] | null }) {
  const t = adminText[lang].book;
  const [list, setList] = useState(initial ?? []);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const fmt = new Intl.DateTimeFormat(locale(lang), { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const pending = list.filter((m) => !m.approved);
  const shown = list.filter((m) => m.approved);
  const who = (m: Message) => guestLabel({ prefix: m.prefix, name: m.name });

  function setApproved(m: Message, approved: boolean) {
    setError("");
    start(async () => {
      if (await approveMessage(m.id, approved)) setList((l) => l.map((x) => (x.id === m.id ? { ...x, approved } : x)));
      else setError(t.failed);
    });
  }
  function drop(m: Message) {
    if (!confirm(t.delConfirm(who(m)))) return;
    setError("");
    start(async () => {
      if (await removeMessage(m.id)) setList((l) => l.filter((x) => x.id !== m.id));
      else setError(t.failed);
    });
  }

  const item = (m: Message) => (
    <li key={m.id} className={s.item}>
      <p className={s.body}>{m.body}</p>
      <p className={s.meta}>
        {who(m)} · {fmt.format(new Date(m.created_at))}
      </p>
      <div className={g.btns}>
        {m.approved ? (
          <button type="button" onClick={() => setApproved(m, false)} disabled={busy}>
            {t.hide}
          </button>
        ) : (
          <button type="button" className={s.ok} onClick={() => setApproved(m, true)} disabled={busy}>
            {t.approve}
          </button>
        )}
        <button type="button" onClick={() => drop(m)} disabled={busy}>
          {t.del}
        </button>
      </div>
    </li>
  );

  return (
    <>
      <header className={g.header}>
        <div>
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
        </div>
      </header>
      <main className={g.main}>
        {initial === null ? (
          <section className={`${g.section} ${g.warn}`}>
            <p>{t.noStore}</p>
          </section>
        ) : (
          <>
            {error && (
              <section className={`${g.section} ${g.warn}`} role="alert">
                <p>{error}</p>
              </section>
            )}
            <section className={g.section} aria-labelledby="h-shown">
              <h2 id="h-shown">{t.approved(shown.length)}</h2>
              {shown.length ? <ul className={s.list}>{shown.map(item)}</ul> : <p className={g.hint}>{t.none}</p>}
            </section>
            {pending.length > 0 && (
              <section className={g.section} aria-labelledby="h-pending">
                <h2 id="h-pending">{t.pending(pending.length)}</h2>
                <ul className={s.list}>{pending.map(item)}</ul>
              </section>
            )}
          </>
        )}
      </main>
    </>
  );
}
