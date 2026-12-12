"use client";

/* Chat inbox: conversations newest first with unread counts; the open conversation shows new messages at once
   through the live channel (lib/live-client.tsx), or checks every few seconds without it. On phones the list and the
   conversation take turns. */
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { SAFETY_POLL_MS, useLive } from "@/lib/live-client";
import { useRouter } from "next/navigation";
import { adminText } from "@/lib/admin-dict";
import { locale, type Lang } from "@/lib/i18n";
import { loadInbox, loadThread, replyChat, type OwnerLine, type Thread } from "../../day-actions";
import g from "../../generator.module.css";
import s from "./inbox.module.css";

const POLL_MS = 5000;

export default function Inbox({ lang, initial, open: first }: { lang: Lang; initial: Thread[] | null; open: string }) {
  const t = adminText[lang].chat;
  const router = useRouter();
  const [threads, setThreads] = useState(initial ?? []);
  const [open, setOpen] = useState(first);
  const fmt = new Intl.DateTimeFormat(locale(lang), { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

  const refresh = useCallback(() => {
    if (!document.hidden) loadInbox().then((x) => x && setThreads(x));
  }, []);
  const live = useLive("admin", refresh);
  useEffect(() => {
    const id = setInterval(refresh, live ? SAFETY_POLL_MS : POLL_MS * 2);
    return () => clearInterval(id);
  }, [refresh, live]);

  function pick(id: string) {
    setOpen(id);
    setThreads((l) => l.map((x) => (x.guestId === id ? { ...x, unread: 0 } : x)));
    router.replace(`/admin/chat?g=${id}`, { scroll: false });
    router.refresh(); // updates the unread count in the menu
  }

  const current = threads.find((x) => x.guestId === open);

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
          <section className={`${g.section} ${s.wrap}`} data-open={!!current}>
            <ul className={s.list} aria-label={t.title}>
              {threads.length ? (
                threads.map((x) => (
                  <li key={x.guestId}>
                    <button type="button" aria-current={x.guestId === open} onClick={() => pick(x.guestId)}>
                      <b>
                        {x.who}
                        {x.unread > 0 && <em>{t.unread(x.unread)}</em>}
                      </b>
                      <span>
                        {x.fromOwner ? `${t.you}: ` : ""}
                        {x.last}
                      </span>
                      <small>{fmt.format(new Date(x.lastAt))}</small>
                    </button>
                  </li>
                ))
              ) : (
                <li className={g.hint}>{t.none}</li>
              )}
            </ul>
            <div className={s.thread}>
              {current ? (
                <Conversation key={current.guestId} lang={lang} thread={current} onBack={() => setOpen("")} onSent={(line) => setThreads((l) => [{ ...current, last: line.body, lastAt: line.at, fromOwner: true, unread: 0 }, ...l.filter((x) => x.guestId !== current.guestId)])} />
              ) : (
                <p className={g.hint}>{threads.length ? t.pick : ""}</p>
              )}
            </div>
          </section>
        )}
      </main>
    </>
  );
}

function Conversation({ lang, thread, onBack, onSent }: { lang: Lang; thread: Thread; onBack: () => void; onSent: (l: OwnerLine) => void }) {
  const t = adminText[lang].chat;
  const [lines, setLines] = useState<OwnerLine[]>([]);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const last = useRef(0);
  const box = useRef<HTMLOListElement>(null);
  const fmt = new Intl.DateTimeFormat(locale(lang), { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", timeZone: "Asia/Ho_Chi_Minh" });

  function add(more: OwnerLine[]) {
    if (!more.length) return;
    last.current = Math.max(last.current, ...more.map((l) => l.id));
    setLines((prev) => {
      const ids = new Set(prev.map((l) => l.id));
      return [...prev, ...more.filter((l) => !ids.has(l.id))];
    });
  }

  const tick = useCallback(() => {
    if (!document.hidden) loadThread(thread.guestId, last.current).then((x) => x && add(x));
  }, [thread.guestId]);
  const live = useLive("admin", tick);
  useEffect(() => {
    tick();
  }, [tick]);
  useEffect(() => {
    const id = setInterval(tick, live ? SAFETY_POLL_MS : POLL_MS);
    return () => clearInterval(id);
  }, [tick, live]);

  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [lines.length]);

  function send(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setError("");
    start(async () => {
      const r = await replyChat(thread.guestId, body, last.current);
      if (r) {
        add(r);
        const mine = r.filter((l) => l.mine).pop();
        if (mine) onSent(mine);
        setBody("");
      } else setError(t.failed);
    });
  }

  return (
    <>
      <div className={s.head}>
        <button type="button" className={`${g.sm} ${s.back}`} onClick={onBack}>
          {t.back}
        </button>
        <h2>{thread.who}</h2>
      </div>
      <ol className={s.lines} ref={box} aria-live="polite">
        {lines.map((l) => (
          <li key={l.id} data-mine={l.mine}>
            <p>{l.body}</p>
            <span>
              {l.mine ? t.you : thread.who} · {fmt.format(new Date(l.at))}
            </span>
          </li>
        ))}
      </ol>
      <form onSubmit={send} className={s.form}>
        <textarea value={body} onChange={(e) => setBody(e.target.value.slice(0, 500))} placeholder={t.placeholder} rows={2} aria-label={t.placeholder} />
        <button className={g.go} disabled={busy || !body.trim()}>
          {t.send}
        </button>
      </form>
      {error && (
        <p role="alert" style={{ color: "var(--red)", margin: "8px 0 0" }}>
          {error}
        </p>
      )}
    </>
  );
}
