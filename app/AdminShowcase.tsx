/* "What you get after logging in" section of the public home page (app/Landing.tsx).
   The dashboard picture is plain HTML/CSS with made-up sample data (no real guests, links or photos),
   and it uses the page's theme tokens, so it follows the look the visitor picked. */
import type { Lang } from "@/lib/i18n";
import { landingText } from "@/lib/landing";
import { templateOptions } from "@/lib/templates-meta";
import s from "./admin-showcase.module.css";

const ICON: Record<string, React.ReactNode> = {
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  edit: <path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />,
  code: <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" />,
  rsvp: <path d="M4 5h16v14H4zM8 12l3 3 5-6" />,
  bell: <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0" />,
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  poster: <path d="M7 3h10v18H7zM10 17h4M14 7h.01M14 10h.01M10 7h1v3h-1z" />,
  album: <path d="M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4M15.5 9a1 1 0 1 0 0-.01" />,
  shield: <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6zM9 12l2 2 4-4" />,
};

// A 15 x 15 pattern that only looks like a QR code (three corner squares + fixed noise; it encodes nothing)
const Q = 15;
const finder = (x: number, y: number) => {
  const m = Math.max(Math.abs(x - 3), Math.abs(y - 3));
  return m <= 3 && m !== 2;
};
const QR = Array.from({ length: Q * Q }, (_, i) => {
  const x = i % Q, y = Math.floor(i / Q);
  if (x < 8 && y < 8) return finder(x, y);
  if (x >= Q - 8 && y < 8) return finder(x - (Q - 7), y);
  if (x < 8 && y >= Q - 8) return finder(x, y - (Q - 7));
  return ((x * 7 + y * 13 + x * y) % 5) < 2;
});

export default function AdminShowcase({ lang }: { lang: Lang }) {
  const t = landingText[lang].admin;
  const m = t.mock;
  return (
    <section id="admin" className={s.section}>
      <div className={s.wrap}>
        <div className={s.head}>
          <p className={s.eyebrow}>{t.eyebrow}</p>
          <h2>{t.title}</h2>
          <p>{t.sub}</p>
        </div>

        <div className={s.stage} role="img" aria-label={t.sub}>
          <div className={s.window} aria-hidden="true">
            <div className={s.bar}>
              <i />
              <i />
              <i />
              <span>{m.url}</span>
            </div>
            <div className={s.body}>
              <div className={s.stats}>
                {m.stats.map(([n, l]) => (
                  <div key={l}>
                    <b>{n}</b>
                    <small>{l}</small>
                  </div>
                ))}
              </div>
              <ul className={s.guests}>
                {m.guests.map(([name, st], i) => (
                  <li key={name}>
                    <span className={s.avatar}>{name.split(" ").pop()![0]}</span>
                    <span className={s.gname}>
                      <b>{name}</b>
                      {i === 0 && (
                        <small className={s.link}>
                          <svg viewBox="0 0 24 24">{ICON.link}</svg>
                          {m.link}
                        </small>
                      )}
                    </span>
                    <span className={s.pill} data-st={i}>
                      {st}
                    </span>
                  </li>
                ))}
              </ul>
              <div className={s.swatches}>
                {templateOptions.map((o) => (
                  <i key={o.id} style={{ background: o.swatch }} />
                ))}
              </div>
            </div>
          </div>

          <div className={s.toast} aria-hidden="true">
            <span className={s.toastIcon}>
              <svg viewBox="0 0 24 24">{ICON.bell}</svg>
            </span>
            <span>
              <small>{m.pushApp}</small>
              <b>{m.push}</b>
            </span>
          </div>

          <div className={s.poster} aria-hidden="true">
            <span className={s.posterTop}>{m.poster}</span>
            <span className={s.posterName}>Minh Anh</span>
            <span className={s.qr}>
              {QR.map((on, i) => (
                <i key={i} data-on={on || undefined} />
              ))}
            </span>
          </div>
        </div>

        <div className={s.groups}>
          {t.groups.map((g) => (
            <div key={g.title} className={s.group}>
              <h3>{g.title}</h3>
              <ul>
                {g.items.map(([icon, h, p, soon]) => (
                  <li key={h} className={s.item} data-soon={soon ? "" : undefined}>
                    <span className={s.icon}>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        {ICON[icon]}
                      </svg>
                    </span>
                    <span>
                      <b>
                        {h}
                        {soon && <em className={s.soon}>{t.soon}</em>}
                      </b>
                      <small>{p}</small>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
