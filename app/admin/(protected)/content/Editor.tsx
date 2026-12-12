"use client";

import { useEffect, useRef, useState } from "react";
import { upload } from "@vercel/blob/client";
import type { Invite } from "@/lib/invite";
import { templateOptions, optionText } from "@/lib/templates-meta";
import { adminText, type AdminText } from "@/lib/admin-dict";
import type { Lang } from "@/lib/i18n";
import { save } from "../../actions";
import g from "../../generator.module.css";
import s from "./editor.module.css";
import LivePreview from "./LivePreview";
import VisualEditor from "./VisualEditor";

type Shot = Invite["photos"]["gallery"][number];
export type Store = "blob" | "local" | "none";
export type EditorText = AdminText["editor"];

/* ---------- Photo upload: shrink to at most 2000px (which also strips EXIF/GPS data), then upload ---------- */
async function shrink(file: File, t: EditorText): Promise<Blob> {
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(t.readFail(file.name));
  }
  const k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return new Promise((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error(t.shrinkFail))), "image/jpeg", 0.85));
}

export async function sendPhoto(file: File, store: Store, t: EditorText): Promise<string> {
  const blob = await shrink(file, t);
  const base =
    file.name
      .replace(/\.[^.]+$/, "")
      .normalize("NFD")
      .replace(/[^\w-]+/g, "-")
      .slice(0, 40) || "photo";
  if (store === "blob") {
    const r = await upload(`photos/${base}.jpg`, blob, { access: "public", handleUploadUrl: "/admin/api/upload", contentType: "image/jpeg" });
    return r.url;
  }
  const fd = new FormData();
  fd.append("file", new File([blob], `${base}.jpg`, { type: "image/jpeg" }));
  const res = await fetch("/admin/api/upload", { method: "POST", body: fd });
  const j = await res.json();
  if (!res.ok) throw new Error(j.error || t.uploadFail);
  return j.url;
}

/* ---------- Inputs ---------- */
export function Field({ label, hint, wide, children }: { label: string; hint?: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <label className={wide ? s.wide : undefined}>
      {label}
      {children}
      {hint && <span className={s.fhint}>{hint}</span>}
    </label>
  );
}

export default function Editor({ initial, store, lang }: { initial: Invite; store: Store; lang: Lang }) {
  const t = adminText[lang].editor;
  const [d, setD] = useState<Invite>(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [status, setStatus] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [preview, setPreview] = useState(false);
  const [mode, setMode] = useState<"visual" | "form">("visual");
  const dirty = JSON.stringify(d) !== saved;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Short nested update: set("graduate", "name", v)
  const setG = (k: keyof Invite["graduate"], v: string) => setD((x) => ({ ...x, graduate: { ...x.graduate, [k]: v } }));
  const setE = (k: keyof Invite["event"], v: string | number) => setD((x) => ({ ...x, event: { ...x.event, [k]: v } }));
  const setTop = (k: "message" | "letter" | "contactUrl" | "contactLabel" | "fallbackGuest" | "shareTemplate" | "template", v: string) =>
    setD((x) => ({ ...x, [k]: v }));
  const setC = (k: keyof Invite["contacts"], v: string) => setD((x) => ({ ...x, contacts: { ...x.contacts, [k]: v } }));
  const setEn = (k: keyof Invite["en"], v: string) => setD((x) => ({ ...x, en: { ...x.en, [k]: v } }));
  const setPhotos = (p: Partial<Invite["photos"]>) => setD((x) => ({ ...x, photos: { ...x.photos, ...p } }));
  const setShot = (i: number, p: Partial<Shot>) => setPhotos({ gallery: d.photos.gallery.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  const move = (i: number, by: number) => {
    const a = [...d.photos.gallery];
    const j = i + by;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]];
    setPhotos({ gallery: a });
  };

  const date = d.event.start.slice(0, 10);
  const time = d.event.start.slice(11, 16);
  const setStart = (nd: string, nt: string) => setE("start", `${nd}T${nt}:00+07:00`);

  async function withUpload(files: File[], done: (urls: string[]) => void) {
    if (store === "none") return setStatus({ kind: "err", text: t.noStore });
    setUploading((n) => n + files.length);
    setStatus(null);
    const urls: string[] = [];
    for (const f of files) {
      try {
        urls.push(await sendPhoto(f, store, t));
      } catch (e) {
        setStatus({ kind: "err", text: e instanceof Error ? e.message : t.uploadFail });
      }
      setUploading((n) => n - 1);
    }
    if (urls.length) done(urls);
  }

  async function onSave() {
    setBusy(true);
    setStatus(null);
    const r = await save(d);
    setBusy(false);
    if (r.ok) {
      setD(r.invite);
      setSaved(JSON.stringify(r.invite));
      setStatus({ kind: "ok", text: t.saved });
    } else setStatus({ kind: "err", text: r.error });
  }

  return (
    <>
      <header className={g.header}>
        <div>
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
        </div>
      </header>

      <main className={`${g.main} ${s.main} ${mode === "visual" ? s.wideMain : ""} ${preview ? s.shift : ""}`}>
        {store !== "blob" && (
          <section className={`${g.section} ${s.notice}`}>
            {store === "local" ? (
              <p>{t.local}</p>
            ) : (
              <>
                <h2>{t.storeTitle}</h2>
                <ol>
                  {t.storeSteps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
                <p>{t.storeNote}</p>
              </>
            )}
          </section>
        )}

        <div className={s.modes} role="tablist" aria-label={t.title}>
          <button type="button" role="tab" aria-selected={mode === "visual"} onClick={() => setMode("visual")}>
            {t.modeVisual}
          </button>
          <button type="button" role="tab" aria-selected={mode === "form"} onClick={() => setMode("form")}>
            {t.modeForm}
          </button>
        </div>
        {mode === "visual" ? (
          <VisualEditor d={d} t={t} lang={lang} setD={setD} withUpload={withUpload} />
        ) : (
          <>
            <section className={g.section} aria-labelledby="h-tpl">
              <h2 id="h-tpl">{t.tpl}</h2>
              <p className={g.hint}>{t.tplHint}</p>
              <div className={s.tpls} role="radiogroup" aria-labelledby="h-tpl">
                {templateOptions.map((o) => (
                  <button key={o.id} type="button" role="radio" aria-checked={d.template === o.id} className={s.tpl} onClick={() => setTop("template", o.id)}>
                    <span className={s.sw} style={{ background: o.swatch }} aria-hidden />
                    <b>{optionText(o, lang).label}</b>
                    <small>{optionText(o, lang).desc}</small>
                  </button>
                ))}
              </div>
            </section>

            <section className={g.section} aria-labelledby="h-me">
              <h2 id="h-me">{t.me}</h2>
              <div className={s.grid}>
                <Field label={t.fullName} wide>
                  <input value={d.graduate.name} onChange={(e) => setG("name", e.target.value)} maxLength={80} />
                </Field>
                <Field label={t.shortName} hint={t.shortNameHint}>
                  <input value={d.graduate.shortName} onChange={(e) => setG("shortName", e.target.value)} maxLength={40} />
                </Field>
                <Field label={t.self} hint={t.selfHint}>
                  <input value={d.graduate.selfPronoun} onChange={(e) => setG("selfPronoun", e.target.value)} maxLength={20} />
                </Field>
                <Field label={t.degree} wide>
                  <input value={d.graduate.degree} onChange={(e) => setG("degree", e.target.value)} maxLength={120} />
                </Field>
                <Field label={t.school} wide>
                  <input value={d.graduate.school} onChange={(e) => setG("school", e.target.value)} maxLength={160} />
                </Field>
                <Field label={t.classOf}>
                  <input value={d.graduate.classOf} onChange={(e) => setG("classOf", e.target.value)} maxLength={10} inputMode="numeric" />
                </Field>
              </div>
            </section>

            <section className={g.section} aria-labelledby="h-ev">
              <h2 id="h-ev">{t.ev}</h2>
              <div className={s.grid}>
                <Field label={t.date}>
                  <input type="date" value={date} onChange={(e) => e.target.value && setStart(e.target.value, time)} />
                </Field>
                <Field label={t.time} hint={t.timeHint}>
                  <input type="time" value={time} onChange={(e) => e.target.value && setStart(date, e.target.value)} />
                </Field>
                <Field label={t.duration} hint={t.durationHint}>
                  <input
                    type="number"
                    min={15}
                    max={720}
                    step={15}
                    value={d.event.durationMinutes}
                    onChange={(e) => setE("durationMinutes", Number(e.target.value))}
                  />
                </Field>
                <Field label={t.city} hint={t.cityHint}>
                  <input value={d.event.city} onChange={(e) => setE("city", e.target.value)} maxLength={30} />
                </Field>
                <Field label={t.venue} wide>
                  <input value={d.event.venue} onChange={(e) => setE("venue", e.target.value)} maxLength={160} />
                </Field>
                <Field label={t.address} wide>
                  <input value={d.event.address} onChange={(e) => setE("address", e.target.value)} maxLength={200} />
                </Field>
                <Field label={t.map} hint={t.mapHint} wide>
                  <input type="url" value={d.event.mapUrl} onChange={(e) => setE("mapUrl", e.target.value)} placeholder="https://maps.app.goo.gl/..." />
                </Field>
              </div>
            </section>

            <section className={g.section} aria-labelledby="h-msg">
              <h2 id="h-msg">{t.msgs}</h2>
              <p className={g.hint}>
                {t.guestHint1}
                <code>{"{guest}"}</code>
                {t.guestHint2}
              </p>
              <div className={s.grid}>
                <Field label={t.message} wide>
                  <textarea value={d.message} onChange={(e) => setTop("message", e.target.value)} maxLength={600} rows={3} />
                </Field>
                <Field label={t.letter} wide>
                  <textarea value={d.letter} onChange={(e) => setTop("letter", e.target.value)} maxLength={1500} rows={6} />
                </Field>
              </div>
            </section>

            <section className={g.section} aria-labelledby="h-ph">
              <h2 id="h-ph">{t.photos}</h2>
              <p className={g.hint}>{t.photosHint}</p>
              <div className={s.slots}>
                <PhotoSlot
                  t={t}
                  title={t.portrait}
                  hint={t.portraitHint}
                  src={d.photos.portrait.src}
                  position={d.photos.portrait.position}
                  onPosition={(position) => setPhotos({ portrait: { ...d.photos.portrait, position } })}
                  onFile={(f) => withUpload([f], ([src]) => setPhotos({ portrait: { ...d.photos.portrait, src, position: "50% 40%" } }))}
                />
                <PhotoSlot
                  t={t}
                  title={t.stamp}
                  hint={t.stampHint}
                  src={d.photos.stamp}
                  onFile={(f) => withUpload([f], ([src]) => setPhotos({ stamp: src }))}
                />
              </div>

              <h3 className={s.h3}>{t.album(d.photos.gallery.length)}</h3>
              <p className={g.hint}>{t.albumHint}</p>
              <ol className={s.gallery}>
                {d.photos.gallery.map((p, i) => (
                  <li key={p.src + i} className={s.shot}>
                    <div className={s.thumb}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.src} alt="" style={{ objectPosition: p.position }} />
                      <span className={s.num}>{i + 1}</span>
                    </div>
                    <input
                      aria-label={t.captionOf(i + 1)}
                      value={p.caption}
                      placeholder={t.caption}
                      maxLength={60}
                      onChange={(e) => setShot(i, { caption: e.target.value })}
                    />
                    <input
                      aria-label={t.captionEnOf(i + 1)}
                      value={p.captionEn ?? ""}
                      placeholder={t.captionEn}
                      lang="en"
                      maxLength={60}
                      onChange={(e) => setShot(i, { captionEn: e.target.value })}
                    />
                    <div className={s.tools}>
                      <label className={s.check}>
                        <input type="checkbox" checked={!!p.wide} onChange={(e) => setShot(i, { wide: e.target.checked })} />
                        {t.wide}
                      </label>
                      <span>
                        <button type="button" aria-label={t.earlier(i + 1)} onClick={() => move(i, -1)} disabled={i === 0}>
                          ←
                        </button>
                        <button type="button" aria-label={t.later(i + 1)} onClick={() => move(i, 1)} disabled={i === d.photos.gallery.length - 1}>
                          →
                        </button>
                        <button type="button" aria-label={t.remove(i + 1)} onClick={() => setPhotos({ gallery: d.photos.gallery.filter((_, j) => j !== i) })}>
                          ✕
                        </button>
                      </span>
                    </div>
                  </li>
                ))}
                {d.photos.gallery.length < 16 && (
                  <li className={s.add}>
                    <FileButton
                      multiple
                      label={t.add}
                      onFiles={(fs) =>
                        withUpload(fs.slice(0, 16 - d.photos.gallery.length), (urls) =>
                          setPhotos({ gallery: [...d.photos.gallery, ...urls.map((src) => ({ src, caption: "" }))] }),
                        )
                      }
                    />
                  </li>
                )}
              </ol>
            </section>

            <section className={g.section} aria-labelledby="h-more">
              <h2 id="h-more">{t.more}</h2>
              <div className={s.grid}>
                <Field label={t.contactUrl} hint={t.contactUrlHint} wide>
                  <input type="url" value={d.contactUrl} onChange={(e) => setTop("contactUrl", e.target.value)} placeholder="https://zalo.me/..." />
                </Field>
                <Field label={t.contactLabel}>
                  <input value={d.contactLabel} onChange={(e) => setTop("contactLabel", e.target.value)} maxLength={40} />
                </Field>
                <Field label={t.zalo} hint={t.zaloHint}>
                  <input inputMode="tel" value={d.contacts.zalo} onChange={(e) => setC("zalo", e.target.value)} maxLength={80} placeholder="0901234567" />
                </Field>
                <Field label={t.messenger} hint={t.messengerHint}>
                  <input value={d.contacts.messenger} onChange={(e) => setC("messenger", e.target.value)} maxLength={80} placeholder="m.me/..." />
                </Field>
                <Field label={t.phone} hint={t.phoneHint}>
                  <input type="tel" value={d.contacts.phone} onChange={(e) => setC("phone", e.target.value)} maxLength={20} placeholder="0901234567" />
                </Field>
                <Field label={t.fallback} hint={t.fallbackHint}>
                  <input value={d.fallbackGuest} onChange={(e) => setTop("fallbackGuest", e.target.value)} maxLength={20} />
                </Field>
                <Field label={t.share} hint={t.shareHint} wide>
                  <textarea value={d.shareTemplate} onChange={(e) => setTop("shareTemplate", e.target.value)} maxLength={500} rows={3} />
                </Field>
              </div>
            </section>

            <section className={g.section} aria-labelledby="h-en" lang="en">
              <h2 id="h-en">{t.en}</h2>
              <p className={g.hint}>{t.enHint}</p>
              <div className={s.grid}>
                <Field label={t.degree} wide>
                  <input value={d.en.degree} placeholder={d.graduate.degree} onChange={(e) => setEn("degree", e.target.value)} maxLength={120} />
                </Field>
                <Field label={t.school} wide>
                  <input value={d.en.school} placeholder={d.graduate.school} onChange={(e) => setEn("school", e.target.value)} maxLength={160} />
                </Field>
                <Field label={t.evTitle} wide>
                  <input value={d.en.title} placeholder={d.event.title} onChange={(e) => setEn("title", e.target.value)} maxLength={60} />
                </Field>
                <Field label={t.city} hint={t.cityHint}>
                  <input value={d.en.city} placeholder={d.event.city} onChange={(e) => setEn("city", e.target.value)} maxLength={30} />
                </Field>
                <Field label={t.contactLabel}>
                  <input value={d.en.contactLabel} placeholder={d.contactLabel} onChange={(e) => setEn("contactLabel", e.target.value)} maxLength={40} />
                </Field>
                <Field label={t.venue} wide>
                  <input value={d.en.venue} placeholder={d.event.venue} onChange={(e) => setEn("venue", e.target.value)} maxLength={160} />
                </Field>
                <Field label={t.address} wide>
                  <input value={d.en.address} placeholder={d.event.address} onChange={(e) => setEn("address", e.target.value)} maxLength={200} />
                </Field>
                <Field label={t.message} wide>
                  <textarea value={d.en.message} placeholder={d.message} onChange={(e) => setEn("message", e.target.value)} maxLength={600} rows={3} />
                </Field>
                <Field label={t.letter} wide>
                  <textarea value={d.en.letter} placeholder={d.letter} onChange={(e) => setEn("letter", e.target.value)} maxLength={1500} rows={6} />
                </Field>
                <Field label={t.share} hint={t.enShareHint} wide>
                  <textarea
                    value={d.en.shareTemplate}
                    placeholder={d.shareTemplate}
                    onChange={(e) => setEn("shareTemplate", e.target.value)}
                    maxLength={500}
                    rows={3}
                  />
                </Field>
              </div>
            </section>
          </>
        )}
      </main>

      <div className={`${s.bar} ${preview ? s.shift : ""}`}>
        <div>
          <span role="status" aria-live="polite" className={status?.kind === "err" ? s.err : undefined}>
            {uploading ? t.uploading(uploading) : status ? status.text : dirty ? t.dirty : t.clean}
          </span>
          <span className={s.barBtns}>
            {mode === "form" && (
              <button type="button" onClick={() => setPreview((v) => !v)} aria-expanded={preview}>
                {t.preview}
              </button>
            )}
            <button type="button" className={g.go} onClick={onSave} disabled={busy || !!uploading || !dirty || store === "none"}>
              {busy ? t.saving : t.save}
            </button>
          </span>
        </div>
      </div>
      {preview && <LivePreview draft={d} t={t} lang={lang} onClose={() => setPreview(false)} />}
    </>
  );
}

export function FileButton({ label, multiple, onFiles }: { label: string; multiple?: boolean; onFiles: (f: File[]) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" onClick={() => ref.current?.click()}>
        {label}
      </button>
      <input
        ref={ref}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={multiple}
        hidden
        onChange={(e) => {
          const fs = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (fs.length) onFiles(fs);
        }}
      />
    </>
  );
}

export function PhotoSlot(props: {
  t: EditorText;
  title: string;
  hint: string;
  src: string;
  position?: string;
  onPosition?: (p: string) => void;
  onFile: (f: File) => void;
}) {
  const { t, title, hint, src, position, onPosition, onFile } = props;
  const pick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onPosition) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - r.left) / r.width) * 100);
    const y = Math.round(((e.clientY - r.top) / r.height) * 100);
    onPosition(`${x}% ${y}%`);
  };
  const [px, py] = (position ?? "50% 50%").split(" ");
  return (
    <div className={s.slot}>
      <b>{title}</b>
      <div className={s.full} onClick={pick} style={{ cursor: onPosition ? "crosshair" : undefined }}>
        {/* Full photo; the red dot is the focal point kept when cropping */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src ? <img src={src} alt="" /> : <span className={s.blank}>{t.noPhoto}</span>}
        {src && onPosition && <span className={s.dot} style={{ left: px, top: py }} aria-hidden />}
      </div>
      {src && onPosition && (
        <div className={s.crop} aria-label={t.cropPreview}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" style={{ objectPosition: position }} />
        </div>
      )}
      <span className={s.fhint}>{hint}</span>
      <FileButton label={src ? t.change : t.choose} onFiles={([f]) => onFile(f)} />
    </div>
  );
}
