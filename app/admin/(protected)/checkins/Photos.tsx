"use client";

/* Check-in photos guests sent, newest first. Images load through an admin-only route. */
import { useState, useTransition } from "react";
import { adminText } from "@/lib/admin-dict";
import { locale, type Lang } from "@/lib/i18n";
import { removeCheckin } from "../../checkin-actions";
import g from "../../generator.module.css";
import s from "./photos.module.css";

export type Photo = { id: number; who: string; at: string };

export default function Photos({ lang, initial, window: w }: { lang: Lang; initial: Photo[] | null; window: { from: number; to: number } | null }) {
  const t = adminText[lang].checkins;
  const [list, setList] = useState(initial ?? []);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const fmt = new Intl.DateTimeFormat(locale(lang), { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const who = (p: Photo) => p.who || t.unknown;

  function drop(p: Photo) {
    if (!confirm(t.delConfirm(who(p)))) return;
    setError("");
    start(async () => {
      if (await removeCheckin(p.id)) setList((l) => l.filter((x) => x.id !== p.id));
      else setError(t.failed);
    });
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
        {initial === null ? (
          <section className={`${g.section} ${g.warn}`}>
            <p>{t.noStore}</p>
          </section>
        ) : (
          <section className={g.section} aria-labelledby="h-photos">
            <h2 id="h-photos">{t.count(list.length)}</h2>
            {w && <p className={g.hint}>{t.window(fmt.format(w.from), fmt.format(w.to))}</p>}
            {error && (
              <p className={g.warn} role="alert">
                {error}
              </p>
            )}
            {list.length ? (
              <ul className={s.grid}>
                {list.map((p) => (
                  <li key={p.id}>
                    <a href={`/admin/api/checkin/${p.id}`} target="_blank" rel="noopener" title={t.open}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- private, short-lived URLs; not for next/image */}
                      <img src={`/admin/api/checkin/${p.id}`} alt={who(p)} loading="lazy" />
                    </a>
                    <div className={s.meta}>
                      <span>{who(p)}</span>
                      <span>{fmt.format(new Date(p.at))}</span>
                    </div>
                    <button type="button" onClick={() => drop(p)} disabled={busy}>
                      {t.del}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={g.hint}>{t.none}</p>
            )}
          </section>
        )}
      </main>
    </>
  );
}
