"use client";

/* Owner only: add friends' accounts, reset passwords, lock and delete. A new or reset password is shown once,
   together with a ready-to-send message (admin address, username, password, invite address). */
import { useEffect, useState, useTransition } from "react";
import { adminText } from "@/lib/admin-dict";
import { locale, type Lang } from "@/lib/i18n";
import type { Account } from "@/lib/accounts";
import { addAccount, deleteAccount, lockAccount, resetPassword, suggestPassword, type UsersError, type UsersResult } from "../../user-actions";
import g from "../../generator.module.css";
import s from "./users.module.css";

/** Same rule as the server (lib/accounts.ts slugify), without dashes for a tidy suggestion */
const suggestId = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 30);
const tidyId = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .slice(0, 30);

export default function Users({ lang, initial, minPassword }: { lang: Lang; initial: Account[] | null; minPassword: number }) {
  const t = adminText[lang].users;
  const [list, setList] = useState<Account[]>(initial ?? []);
  const [name, setName] = useState("");
  const [id, setId] = useState("");
  const [idTouched, setIdTouched] = useState(false);
  const [pw, setPw] = useState("");
  const [error, setError] = useState(initial ? "" : t.errors.failed);
  const [info, setInfo] = useState<{ id: string; name: string; password: string } | null>(null);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, start] = useTransition();
  const [origin, setOrigin] = useState("");
  const fmt = new Intl.DateTimeFormat(locale(lang), { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });

  useEffect(() => {
    setOrigin(location.origin);
    suggestPassword()
      .then(setPw)
      .catch(() => {});
  }, []);

  const errText = (e: UsersError) => (e === "shortPassword" ? t.errors.shortPassword(minPassword) : t.errors[e]);

  function done(r: UsersResult, then?: (r: Extract<UsersResult, { ok: true }>) => void) {
    if (!r.ok) {
      setError(errText(r.error));
      return;
    }
    setError("");
    setList(r.accounts);
    then?.(r);
  }

  function create(e: React.FormEvent) {
    e.preventDefault();
    setInfo(null);
    start(async () => {
      const r = await addAccount({ name, id, password: pw }).catch(() => ({ ok: false as const, error: "failed" as const }));
      done(r, (ok) => {
        setInfo({ id: ok.id ?? id, name, password: ok.password ?? pw });
        setName("");
        setId("");
        setIdTouched(false);
        suggestPassword()
          .then(setPw)
          .catch(() => setPw(""));
      });
    });
  }

  function reset(a: Account) {
    setInfo(null);
    start(async () => {
      const r = await resetPassword(a.id).catch(() => ({ ok: false as const, error: "failed" as const }));
      done(r, (ok) => setInfo({ id: a.id, name: a.name, password: ok.password ?? "" }));
    });
  }

  function lock(a: Account) {
    start(async () => done(await lockAccount(a.id, !a.disabled).catch(() => ({ ok: false as const, error: "failed" as const }))));
  }

  function remove(a: Account) {
    setConfirmDel(null);
    if (info?.id === a.id) setInfo(null);
    start(async () => done(await deleteAccount(a.id).catch(() => ({ ok: false as const, error: "failed" as const }))));
  }

  const inviteUrl = (aid: string) => `${origin}/${aid}`;
  const infoText = info ? t.infoText(info.name || info.id, `${origin}/admin`, info.id, info.password, inviteUrl(info.id)) : "";

  async function copyInfo() {
    try {
      await navigator.clipboard.writeText(infoText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  }

  return (
    <>
      <header className={g.header}>
        <div>
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
        </div>
      </header>
      <main className={g.main}>
        <section className={g.section} aria-labelledby="u-add">
          <h2 id="u-add">{t.addTitle}</h2>
          <form className={s.form} onSubmit={create}>
            <label>
              {t.name}
              <input
                value={name}
                placeholder={t.namePh}
                maxLength={60}
                required
                onChange={(e) => {
                  setName(e.target.value);
                  if (!idTouched) setId(suggestId(e.target.value));
                }}
              />
            </label>
            <label>
              {t.username}
              <input
                value={id}
                required
                minLength={2}
                maxLength={30}
                autoCapitalize="none"
                spellCheck={false}
                pattern="[a-z0-9][a-z0-9\-]*[a-z0-9]"
                onChange={(e) => {
                  setIdTouched(true);
                  setId(tidyId(e.target.value));
                }}
              />
              <small>{t.usernameHint(`${origin || "…"}/${id || "…"}`)}</small>
            </label>
            <label className={s.full}>
              {t.password}
              <span className={s.pw}>
                <input value={pw} onChange={(e) => setPw(e.target.value)} minLength={minPassword} required autoComplete="new-password" spellCheck={false} />
                <button type="button" onClick={() => suggestPassword().then(setPw)} disabled={busy}>
                  {t.generate}
                </button>
              </span>
              <small>{t.passwordHint(minPassword)}</small>
            </label>
            {error && (
              <p role="alert" className={`${s.err} ${s.full}`}>
                {error}
              </p>
            )}
            <button className={`${g.go} ${s.full}`} disabled={busy}>
              {busy ? t.creating : t.create}
            </button>
          </form>
          {info && (
            <div className={s.info} role="status">
              <p>{t.loginInfo}</p>
              <pre>{infoText}</pre>
              <button type="button" onClick={copyInfo}>
                {copied ? t.copied : t.copyInfo}
              </button>
            </div>
          )}
        </section>

        <section className={g.section} aria-labelledby="u-list">
          <h2 id="u-list" style={{ marginBottom: 12 }}>
            {t.listTitle}
          </h2>
          <ul className={s.list}>
            <li className={`${s.row} ${s.me}`}>
              <div className={s.top}>
                <b>{t.you}</b>
                <code>/</code>
              </div>
              <p className={s.meta}>{t.youNote}</p>
            </li>
            {list.map((a) => (
              <li key={a.id} className={s.row}>
                <div className={s.top}>
                  <b>{a.name}</b>
                  <code>{a.id}</code>
                  <span className={`${s.tag} ${a.disabled ? s.off : ""}`}>{a.disabled ? t.locked : t.active}</span>
                </div>
                <p className={s.meta}>{t.created(fmt.format(new Date(a.created_at)))}</p>
                <div className={s.acts}>
                  <a className={g.b} href={`/${a.id}`} target="_blank" rel="noopener">
                    {t.openInvite} ↗
                  </a>
                  <button type="button" onClick={() => reset(a)} disabled={busy}>
                    {t.reset}
                  </button>
                  <button type="button" onClick={() => lock(a)} disabled={busy}>
                    {a.disabled ? t.unlock : t.lock}
                  </button>
                  {confirmDel === a.id ? (
                    <>
                      <button type="button" className={s.danger} onClick={() => remove(a)} disabled={busy}>
                        {t.confirmRemove}
                      </button>
                      <button type="button" onClick={() => setConfirmDel(null)}>
                        {t.cancel}
                      </button>
                    </>
                  ) : (
                    <button type="button" className={s.danger} onClick={() => setConfirmDel(a.id)} disabled={busy}>
                      {t.remove}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {!list.length && <p className={g.hint} style={{ margin: "12px 0 0" }}>{t.empty}</p>}
        </section>
      </main>
    </>
  );
}
