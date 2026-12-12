"use client";

import { useState, useTransition } from "react";
import { adminText } from "@/lib/admin-dict";
import type { Lang } from "@/lib/i18n";
import { changeOwnPassword } from "../../user-actions";
import g from "../../generator.module.css";

export default function Account({ lang, user, minPassword }: { lang: Lang; user: string | null; minPassword: number }) {
  const t = adminText[lang].account;
  const errs = adminText[lang].users.errors;
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (next !== again) return setMsg({ ok: false, text: t.mismatch });
    start(async () => {
      const r = await changeOwnPassword(cur, next).catch(() => ({ ok: false as const, error: "failed" as const }));
      if (r.ok) {
        setCur("");
        setNext("");
        setAgain("");
        setMsg({ ok: true, text: t.done });
      } else
        setMsg({
          ok: false,
          text: r.error === "wrong" ? t.wrong : r.error === "shortPassword" ? errs.shortPassword(minPassword) : r.error === "owner" ? t.ownerNote : errs.failed,
        });
    });
  }

  return (
    <>
      <header className={g.header}>
        <div>
          <h1>{t.title}</h1>
          {user && <p>{t.intro(user)}</p>}
        </div>
      </header>
      <main className={g.main}>
        <section className={g.section} style={{ maxWidth: 460 }}>
          {!user ? (
            <p className={g.hint} style={{ margin: 0 }}>
              {t.ownerNote}
            </p>
          ) : (
            <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
              <label>
                {t.current}
                <input type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" required />
              </label>
              <label>
                {t.next}
                <input type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" minLength={minPassword} required />
              </label>
              <label>
                {t.again}
                <input type="password" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" minLength={minPassword} required />
              </label>
              {msg && (
                <p role={msg.ok ? "status" : "alert"} style={{ margin: 0, color: msg.ok ? "var(--green, #1e7a46)" : "var(--red)" }}>
                  {msg.text}
                </p>
              )}
              <button className={g.go} disabled={busy}>
                {busy ? t.saving : t.save}
              </button>
            </form>
          )}
        </section>
      </main>
    </>
  );
}
