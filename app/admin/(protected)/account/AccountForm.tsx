"use client";

import { useEffect, useState, useTransition } from "react";
import { adminText } from "@/lib/admin-dict";
import type { Lang } from "@/lib/i18n";
import { changeMyPassword } from "../../user-actions";
import g from "../../generator.module.css";
import { linkOrigin } from "@/lib/link-origin";

export default function AccountForm({ lang, name, main, path }: { lang: Lang; name: string; main: boolean; path: string }) {
  const t = adminText[lang].account;
  const [origin, setOrigin] = useState("");
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, start] = useTransition();
  useEffect(() => setOrigin(linkOrigin()), []);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setNote(null);
    start(async () => {
      const r = await changeMyPassword(String(f.get("current")), String(f.get("next")), String(f.get("again")));
      if (r.ok) {
        form.reset();
        setNote({ ok: true, text: t.done });
      } else setNote({ ok: false, text: r.error === "weak" ? t.weak(8) : t[r.error] });
    });
  }

  return (
    <>
      <header className={g.header}>
        <div>
          <h1>{t.title}</h1>
          <p>{t.intro(name)}</p>
        </div>
      </header>
      <main className={g.main}>
        <section className={g.section}>
          <h2>{t.inviteAt}</h2>
          <p className={g.linkbox}>
            <a href={path} target="_blank" rel="noopener">
              {origin + path}
            </a>
          </p>
        </section>
        <section className={g.section} style={{ maxWidth: 520 }}>
          <h2>{t.change}</h2>
          {main ? (
            <p className={g.hint}>{t.mainNote}</p>
          ) : (
            <form onSubmit={submit} style={{ display: "grid", gap: 14, marginTop: 10 }}>
              <label>
                {t.current}
                <input type="password" name="current" autoComplete="current-password" required />
              </label>
              <label>
                {t.next}
                <input type="password" name="next" autoComplete="new-password" required minLength={8} />
              </label>
              <label>
                {t.again}
                <input type="password" name="again" autoComplete="new-password" required minLength={8} />
              </label>
              {note && (
                <p role={note.ok ? "status" : "alert"} style={{ margin: 0, color: note.ok ? undefined : "var(--red)" }}>
                  {note.text}
                </p>
              )}
              <div>
                <button className={g.go} disabled={busy}>
                  {t.save}
                </button>
              </div>
            </form>
          )}
        </section>
      </main>
    </>
  );
}
