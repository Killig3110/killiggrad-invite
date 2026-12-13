"use client";

/* Recap settings and ceremony photos. Photos are shrunk in the browser (2000px JPEG, no EXIF/GPS) and uploaded one at
   a time to /admin/api/recap; captions, order, cover, hide and delete are saved with saveRecap. */
import { useMemo, useRef, useState, useTransition } from "react";
import { locale, type Lang } from "@/lib/i18n";
import { MAIN_OWNER } from "@/lib/owner";
import { MAX_RECAP_CAPTION, MAX_RECAP_PHOTOS, type Recap, type RecapMode, type RecapPhoto } from "@/lib/recap";
import { recapAdminText } from "@/lib/recap-text";
import { saveRecap } from "../../recap-actions";
import { optionText, templateOptions } from "@/lib/templates-meta";
import g from "../../generator.module.css";
import s from "./recap.module.css";
import RecapPreview from "./RecapPreview";

type Props = { lang: Lang; owner: string; initial: Recap; path: string; english: boolean; autoFrom: number | null; activeNow: boolean; store: boolean; template: string };

/** Shrink to at most 2000px and re-encode as JPEG (this also strips EXIF data such as GPS) */
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return new Promise((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error("toBlob"))), "image/jpeg", 0.85));
}

export default function RecapAdmin({ lang, owner, initial, path, english, autoFrom, activeNow, store, template }: Props) {
  const t = recapAdminText[lang];
  const [recap, setRecap] = useState(initial);
  const [deleted, setDeleted] = useState<string[]>([]);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [upload, setUpload] = useState<{ i: number; n: number } | null>(null);
  const [busy, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const q = owner === MAIN_OWNER ? "" : `?u=${encodeURIComponent(owner)}`;
  const previewHref = `${path}?recap=1`;
  const fmt = useMemo(() => new Intl.DateTimeFormat(locale(lang), { dateStyle: "full", timeZone: "Asia/Ho_Chi_Minh" }), [lang]);

  const edit = (patch: Partial<Recap>) => {
    setRecap((r) => ({ ...r, ...patch }));
    setDirty(true);
    setMsg(null);
  };
  const editPhoto = (id: string, patch: Partial<RecapPhoto>) => edit({ photos: recap.photos.map((p) => (p.id === id ? { ...p, ...patch } : p)) });
  const move = (i: number, d: number) => {
    const list = [...recap.photos];
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    edit({ photos: list });
  };
  const drop = (id: string) => {
    if (!confirm(t.delConfirm)) return;
    setDeleted((d) => [...d, id]);
    edit({ photos: recap.photos.filter((p) => p.id !== id), cover: recap.cover === id ? "" : recap.cover });
  };

  function save() {
    setMsg(null);
    start(async () => {
      const r = await saveRecap(recap, deleted);
      if (r.ok) {
        setRecap(r.recap);
        setDeleted([]);
        setDirty(false);
        setMsg({ text: t.saved });
      } else setMsg({ text: t.failed, bad: true });
    });
  }

  async function add(files: FileList | null) {
    if (!files?.length) return;
    const list = [...files].slice(0, Math.max(0, MAX_RECAP_PHOTOS - recap.photos.length));
    if (!list.length) return setMsg({ text: t.upErr.tooMany, bad: true });
    setMsg(null);
    const added: RecapPhoto[] = [];
    for (let i = 0; i < list.length; i++) {
      setUpload({ i: i + 1, n: list.length });
      try {
        const form = new FormData();
        form.set("photo", new File([await shrink(list[i])], "photo.jpg", { type: "image/jpeg" }));
        const res = await fetch("/admin/api/recap", { method: "POST", body: form });
        const body = (await res.json().catch(() => ({}))) as { ok?: boolean; photo?: RecapPhoto; error?: string };
        if (!body.ok || !body.photo) {
          setMsg({ text: t.upErr[body.error ?? "failed"] ?? t.upErr.failed, bad: true });
          if (body.error === "login" || body.error === "tooMany") break;
          continue;
        }
        added.push(body.photo);
        setRecap((r) => ({ ...r, photos: [...r.photos, body.photo!] }));
      } catch {
        setMsg({ text: t.upErr.badPhoto, bad: true });
      }
    }
    setUpload(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  const [pvLang, setPvLang] = useState<Lang>(lang === "en" && english ? "en" : "vi");
  const coverId = recap.cover || recap.photos.find((p) => !p.hidden)?.id || "";

  return (
    <>
      <header className={g.header}>
        <div>
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
        </div>
      </header>
      <main className={`${g.main} ${g.wide}`}>
        <div className={s.col}>
        <section className={g.section} aria-labelledby="h-mode">
          <h2 id="h-mode">{t.modeTitle}</h2>
          <div className={s.modes} role="radiogroup">
            {(["off", "auto", "on"] as RecapMode[]).map((m) => (
              <label key={m} className={s.mode}>
                <input type="radio" name="mode" checked={recap.mode === m} onChange={() => edit({ mode: m })} />
                <span>{t.modes[m]}</span>
              </label>
            ))}
          </div>
          <p className={g.hint}>
            {activeNow ? t.activeNow : t.inactiveNow} {recap.mode === "auto" && autoFrom ? t.autoFrom(fmt.format(autoFrom)) : ""}
          </p>
          <a className={g.b} href={previewHref} target="_blank" rel="noopener">
            {t.preview}
          </a>
        </section>

        <section className={g.section} aria-labelledby="h-style">
          <h2 id="h-style">{t.styleTitle}</h2>
          <p className={g.hint}>{t.styleHint}</p>
          <label className={g.inline}>
            <select value={recap.style} onChange={(e) => edit({ style: e.target.value })} aria-label={t.styleTitle}>
              <option value="">{t.styleAuto(optionText(templateOptions.find((o) => o.id === template) ?? templateOptions[0], lang).label)}</option>
              {templateOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  {optionText(o, lang).label}
                </option>
              ))}
            </select>
          </label>
        </section>

        <section className={g.section} aria-labelledby="h-thanks">
          <h2 id="h-thanks">{t.thanksTitle}</h2>
          <p className={g.hint}>{t.thanksHint}</p>
          <label>
            <textarea className={s.thanks} value={recap.thanks} maxLength={800} onChange={(e) => edit({ thanks: e.target.value })} />
          </label>
          {english && (
            <label className={s.en}>
              {t.thanksEn}
              <textarea className={s.thanks} value={recap.thanksEn} maxLength={800} onChange={(e) => edit({ thanksEn: e.target.value })} />
            </label>
          )}
        </section>

        <section className={g.section} aria-labelledby="h-privacy">
          <h2 id="h-privacy">{t.privacyTitle}</h2>
          <p className={g.hint}>{t.privacyNote}</p>
          <label className={s.check}>
            <input type="checkbox" checked={recap.showNames} onChange={(e) => edit({ showNames: e.target.checked })} />
            <span>{t.showNames}</span>
          </label>
          <label className={s.check}>
            <input type="checkbox" checked={recap.wall} onChange={(e) => edit({ wall: e.target.checked })} />
            <span>{t.wall}</span>
          </label>
        </section>

        <section className={g.section} aria-labelledby="h-photos">
          <h2 id="h-photos">{t.photosTitle(recap.photos.length, MAX_RECAP_PHOTOS)}</h2>
          {!store ? (
            <p className={g.warn}>{t.noStore}</p>
          ) : (
            <>
              <div className={s.addRow}>
                <button type="button" className={g.go} onClick={() => fileRef.current?.click()} disabled={!!upload || recap.photos.length >= MAX_RECAP_PHOTOS}>
                  {t.add}
                </button>
                <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => add(e.target.files)} />
                {upload && <span aria-live="polite">{t.uploading(upload.i, upload.n)}</span>}
              </div>
              {recap.photos.length ? (
                <ul className={s.grid}>
                  {recap.photos.map((p, i) => (
                    <li key={p.id} data-hidden={p.hidden}>
                      <div className={s.thumb}>
                        {/* eslint-disable-next-line @next/next/no-img-element -- private, short-lived URLs */}
                        <img src={`/api/recap/${p.id}${q}`} alt="" loading="lazy" />
                        {p.id === coverId && <span className={s.badge}>{t.cover}</span>}
                        {p.hidden && <span className={s.badge}>{t.hidden}</span>}
                      </div>
                      <input aria-label={t.caption} placeholder={t.caption} value={p.caption} maxLength={MAX_RECAP_CAPTION} onChange={(e) => editPhoto(p.id, { caption: e.target.value })} />
                      <div className={s.tools}>
                        <button type="button" className={g.sm} onClick={() => move(i, -1)} disabled={i === 0} aria-label={t.up}>
                          ↑
                        </button>
                        <button type="button" className={g.sm} onClick={() => move(i, 1)} disabled={i === recap.photos.length - 1} aria-label={t.down}>
                          ↓
                        </button>
                        {p.id !== coverId && !p.hidden && (
                          <button type="button" className={g.sm} onClick={() => edit({ cover: p.id })}>
                            {t.makeCover}
                          </button>
                        )}
                        <button type="button" className={g.sm} onClick={() => editPhoto(p.id, { hidden: !p.hidden })}>
                          {p.hidden ? t.show : t.hide}
                        </button>
                        <button type="button" className={g.sm} onClick={() => drop(p.id)}>
                          {t.del}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={g.hint}>{t.none}</p>
              )}
            </>
          )}
        </section>

        <div className={s.saveBar}>
          <button type="button" className={g.go} onClick={save} disabled={busy || !!upload}>
            {busy ? t.saving : t.save}
          </button>
          {msg ? (
            <span role={msg.bad ? "alert" : "status"} className={msg.bad ? s.bad : undefined}>
              {msg.text}
            </span>
          ) : (
            dirty && <span>{t.unsaved}</span>
          )}
        </div>
        </div>

        <aside className={`${g.aside} ${s.side}`}>
          <section className={`${g.section} ${g.pv}`} aria-label={t.pvTitle}>
            <div className={g.pvh}>
              <h2>{t.pvTitle}</h2>
              <span>{t.pvLive}</span>
            </div>
            {english && (
              <div className={g.seg} role="group" aria-label="Language">
                {(["vi", "en"] as const).map((l) => (
                  <button key={l} type="button" aria-pressed={pvLang === l} onClick={() => setPvLang(l)}>
                    {l === "vi" ? "Tiếng Việt" : "English"}
                  </button>
                ))}
              </div>
            )}
            <div className={`${g.stage} ${s.stage}`}>
              <RecapPreview recap={recap} lang={pvLang} title={t.pvTitle} />
              <p>{t.pvNote}</p>
            </div>
            <a className={`${g.b} ${s.full}`} href={previewHref} target="_blank" rel="noopener">
              {t.pvOpen}
            </a>
          </section>
        </aside>
      </main>
    </>
  );
}
