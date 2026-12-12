"use client";

/* Private chat between a guest and the invite's owner, inside the Reply sheet and the ceremony-day sheet.
   New messages show at once through the live channel (lib/live-client.tsx); without it, checks every few seconds. */
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { SAFETY_POLL_MS, useLive } from "@/lib/live-client";
import { common, locale, type Lang } from "@/lib/i18n";
import { loadChat, sendChat, type ChatError, type ChatLine } from "./day-actions";
import s from "./reply.module.css";
import d from "./day.module.css";

const POLL_MS = 5000;
const MAX = 500;

export default function ChatPart({ token, site, lang, owner }: { token: string; site: string; lang: Lang; owner: string }) {
  const t = common[lang].chat;
  const [lines, setLines] = useState<ChatLine[]>([]);
  const [body, setBody] = useState("");
  const [note, setNote] = useState("");
  const [busy, start] = useTransition();
  const last = useRef(0);
  const box = useRef<HTMLOListElement>(null);
  const fmt = new Intl.DateTimeFormat(locale(lang), { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", timeZone: "Asia/Ho_Chi_Minh" });

  function add(more: ChatLine[]) {
    if (!more.length) return;
    last.current = Math.max(last.current, ...more.map((l) => l.id));
    setLines((prev) => {
      const ids = new Set(prev.map((l) => l.id));
      return [...prev, ...more.filter((l) => !ids.has(l.id))];
    });
  }

  const alive = useRef(true);
  const tick = useCallback(async () => {
    if (document.hidden) return;
    const r = await loadChat(token, site, last.current).catch(() => null);
    if (alive.current && r?.ok) add(r.lines);
  }, [token, site]);
  const live = useLive("guest", tick);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    tick();
  }, [tick]);

  useEffect(() => {
    const id = setInterval(tick, live ? SAFETY_POLL_MS : POLL_MS);
    const onShow = () => !document.hidden && tick();
    document.addEventListener("visibilitychange", onShow);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, [tick, live]);

  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [lines.length]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setNote("");
    start(async () => {
      const r = await sendChat(token, site, body, last.current).catch(() => ({ ok: false as const, error: "failed" as ChatError }));
      if (r.ok) {
        add(r.lines);
        setBody("");
      } else setNote(t.errors[r.error]);
    });
  }

  return (
    <section aria-labelledby="chat-h">
      <h3 id="chat-h">{t.title(owner)}</h3>
      <p className={s.hint}>{t.intro(owner)}</p>
      {lines.length ? (
        <ol className={d.chat} ref={box} aria-live="polite">
          {lines.map((l) => (
            <li key={l.id} className={l.mine ? d.mine : d.theirs}>
              <p>{l.body}</p>
              <span>
                {l.mine ? t.me : owner} · {fmt.format(new Date(l.at))}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className={s.hint}>{t.empty(owner)}</p>
      )}
      <form onSubmit={submit} className={d.chatForm}>
        <textarea value={body} onChange={(e) => setBody(e.target.value.slice(0, MAX))} placeholder={t.placeholder} rows={2} aria-label={t.placeholder} />
        <button type="submit" className={s.main} disabled={busy || !body.trim()}>
          {t.send}
        </button>
      </form>
      {note && (
        <p className={s.note} role="status">
          {note}
        </p>
      )}
    </section>
  );
}
