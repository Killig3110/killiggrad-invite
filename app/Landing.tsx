/* Public home page: "/" (and "/<username>") for visitors without a guest link who aren't the owner.
   Shows what the site does, every template as a live sample (app/demo/[template]), what the admin can do
   (app/AdminShowcase.tsx), and a form to request an account (app/RequestDialog.tsx). Nobody's real invite is shown here. */
import { Suspense } from "react";
import { cookies } from "next/headers";
import { Inter } from "next/font/google";
import { cleanSiteTheme, SITE_THEME_COOKIE } from "@/lib/site-theme";
import { themeFonts } from "./theme-fonts";
import SiteThemePicker from "./SiteThemePicker";
import "./themes.css";
import type { Lang } from "@/lib/i18n";
import { landingText, REQUEST_HASH } from "@/lib/landing";
import { optionText, templateOptions } from "@/lib/templates-meta";
import LanguageSwitcher from "./LanguageSwitcher";
import AdminShowcase from "./AdminShowcase";
import RequestDialog from "./RequestDialog";
import s from "./landing.module.css";

const sans = Inter({ subsets: ["latin", "vietnamese"], weight: ["400", "500", "600", "700"], variable: "--font-sans" });

const ICONS = [
  <path key="a" d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  <path key="b" d="M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5c-2.2 4.6-9.2 9-9.2 9z" />,
  <path key="c" d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" />,
  <path key="d" d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
];
const Svg = ({ d, className }: { d: React.ReactNode; className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);
const MAIL = <path d="M12 5v14M5 12h14" />;

export default async function Landing({ lang }: { lang: Lang }) {
  const theme = cleanSiteTheme((await cookies()).get(SITE_THEME_COOKIE)?.value);
  const t = landingText[lang];
  const mail = `#${REQUEST_HASH}`;
  const q = lang === "en" ? "&lang=en" : "";
  // The big sample follows the look the visitor picked
  const hero = templateOptions.find((o) => o.id === theme) ?? templateOptions[0];
  return (
    <div className={`${s.page} ${sans.variable} ${themeFonts}`} data-theme-root data-admin-theme={theme || undefined}>
      <header className={s.top}>
        <div className={s.wrap}>
          <span className={s.brand}>
            <span className={s.logo}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icon.png" alt="" width={64} height={64} />
            </span>
            {t.brand}
          </span>
          <nav className={s.topNav}>
            <SiteThemePicker initial={theme} lang={lang} label={t.theme} defaultLabel={t.themeDefault} className={s.themePick} />
            <Suspense>
              <LanguageSwitcher current={lang} className={s.ghost} />
            </Suspense>
            <a className={s.ghost} href="/admin/login">
              {t.login}
            </a>
          </nav>
        </div>
      </header>

      <main>
        <section className={`${s.wrap} ${s.hero}`}>
          <div className={s.heroText}>
            <p className={s.eyebrow}>{t.eyebrow}</p>
            <h1>{t.title}</h1>
            <p className={s.lead}>{t.lead}</p>
            <div className={s.ctas}>
              <a className={s.primary} href={mail}>
                <Svg d={MAIL} />
                {t.request}
              </a>
              <a className={s.secondary} href="#templates">
                {t.browse}
              </a>
            </div>
            <form className={s.try} action={`/demo/${hero.id}`} method="get">
              <label htmlFor="try-name">{t.tryTitle}</label>
              <div>
                <input id="try-name" name="name" maxLength={24} autoComplete="given-name" placeholder={t.tryPlaceholder} required />
                {lang === "en" && <input type="hidden" name="lang" value="en" />}
                <button type="submit">{t.tryGo} →</button>
              </div>
              <small>{t.tryHint}</small>
            </form>
            <p className={s.note}>{t.note}</p>
          </div>
          <a className={s.heroPhone} href={`/demo/${hero.id}${lang === "en" ? "?lang=en" : ""}`} aria-label={`${t.open}: ${optionText(hero, lang).label}`} data-hero-demo>
            <span className={s.phone} data-size="lg">
              <iframe src={`/demo/${hero.id}?embed=1${q}`} title={optionText(hero, lang).label} tabIndex={-1} />
            </span>
          </a>
        </section>

        <section className={`${s.wrap} ${s.features}`}>
          {t.features.map(([h, p], i) => (
            <div key={h} className={s.feature}>
              <span className={s.fIcon}>
                <Svg d={ICONS[i]} />
              </span>
              <h2>{h}</h2>
              <p>{p}</p>
            </div>
          ))}
        </section>

        <section id="templates" className={`${s.wrap} ${s.gallery}`}>
          <div className={s.secHead}>
            <h2>{t.galleryTitle}</h2>
            <p>{t.gallerySub}</p>
          </div>
          <ul className={s.grid}>
            {templateOptions.map((o) => {
              const ot = optionText(o, lang);
              return (
                <li key={o.id}>
                  <a className={s.card} href={`/demo/${o.id}${lang === "en" ? "?lang=en" : ""}`}>
                    <span className={s.phone}>
                      <iframe src={`/demo/${o.id}?embed=1${q}`} title={ot.label} loading="lazy" tabIndex={-1} />
                    </span>
                    <span className={s.cardText}>
                      <b>{ot.label}</b>
                      <small>{ot.desc}</small>
                      <em>{t.open} →</em>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>

        <AdminShowcase lang={lang} />

        <section className={s.cta}>
          <div className={s.wrap}>
            <div>
              <h2>{t.ctaTitle}</h2>
              <p>{t.ctaText}</p>
            </div>
            <div className={s.ctaSide}>
              <a className={s.primaryLight} href={mail}>
                <Svg d={MAIL} />
                {t.request}
              </a>
              <span>{t.ctaNote}</span>
            </div>
          </div>
        </section>
      </main>
      <RequestDialog lang={lang} />
      <footer className={`${s.wrap} ${s.foot}`}>
        <span>© {new Date().getFullYear()} {t.brand}</span>
      </footer>
    </div>
  );
}
