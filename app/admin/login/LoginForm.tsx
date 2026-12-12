"use client";

import { useActionState } from "react";
import { login } from "../actions";
import { adminText } from "@/lib/admin-dict";
import type { Lang } from "@/lib/i18n";
import s from "../generator.module.css";

export default function LoginForm({ problem, lang }: { problem: string | null; lang: Lang }) {
  const t = adminText[lang].login;
  const [error, action, pending] = useActionState(login, null);
  return (
    <main className={s.auth}>
      <div className={s.authBox}>
        <span className={s.logo} aria-hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 9l10-5 10 5-10 5zM6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6" />
          </svg>
        </span>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
        <section className={s.section}>
          {!problem ? (
            <form action={action} style={{ display: "grid", gap: 14 }}>
              <label>
                {t.username}
                <input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={24} autoFocus />
                <small style={{ fontWeight: 400, fontSize: 12 }}>{t.usernameHint}</small>
              </label>
              <label>
                {t.password}
                <input type="password" name="password" autoComplete="current-password" required />
              </label>
              {error && (
                <p role="alert" style={{ color: "var(--red)", margin: 0 }}>
                  {error}
                </p>
              )}
              <button className={s.go} disabled={pending}>
                {pending ? t.checking : t.enter}
              </button>
            </form>
          ) : (
            <p className={s.hint} style={{ margin: 0 }}>
              {problem} {t.setup}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
