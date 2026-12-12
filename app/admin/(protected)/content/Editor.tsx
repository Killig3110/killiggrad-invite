"use client";

import { useEffect, useRef, useState } from "react";
import { upload } from "@vercel/blob/client";
import { useRouter } from "next/navigation";
import { useThemePreview } from "../../useThemePreview";
import type { Invite } from "@/lib/invite";
import { MAIN_OWNER, nameKey, uploadPrefix } from "@/lib/owner";
import { templateOptions, optionText } from "@/lib/templates-meta";
import { adminText, type AdminText } from "@/lib/admin-dict";
import type { Lang } from "@/lib/i18n";
import { save } from "../../actions";
import g from "../../generator.module.css";
import s from "./editor.module.css";
import { gapsFor, needsOf, type Gap, type NeedKey } from "@/lib/requirements";
import type { PickMessage, PreviewMessage } from "@/app/admin-preview/Preview";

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

export async function sendPhoto(file: File, store: Store, t: EditorText, owner: string): Promise<string> {
  const blob = await shrink(file, t);
  const base =
    file.name
      .replace(/\.[^.]+$/, "")
      .normalize("NFD")
      .replace(/[^\w-]+/g, "-")
      .slice(0, 40) || "photo";
  if (store === "blob") {
    const r = await upload(`${uploadPrefix(owner)}${base}.jpg`, blob, { access: "public", handleUploadUrl: "/admin/api/upload", contentType: "image/jpeg" });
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
/** One labelled input. k = the content field it edits (also the spot outlined on the card while it has focus);
    need = required for the chosen style; miss = still empty */
export function Field({
  label,
  hint,
  wide,
  k,
  need,
  miss,
  t,
  children,
}: {
  label: string;
  hint?: string;
  wide?: boolean;
  k?: string;
  need?: boolean;
  miss?: boolean;
  t?: EditorText;
  children: React.ReactNode;
}) {
  return (
    <label className={`${wide ? s.wide : ""} ${miss ? s.miss : ""}`} data-field={k}>
      <span className={s.lab}>
        {label}
        {need && <i className={s.req} aria-hidden>*</i>}
        {miss && t && <em className={s.missTag}>{t.fillMe}</em>}
      </span>
      {children}
      {hint && <span className={s.fhint}>{hint}</span>}
    </label>
  );
}

type SecId = "tpl" | "me" | "ev" | "msg" | "photos" | "more" | "en";
/** Which section holds a field (a key from the card or a NeedKey) */
function secOf(key: string): SecId {
  if (key.startsWith("graduate.")) return "me";
  if (key.startsWith("event.")) return "ev";
  if (key === "message" || key === "letter") return "msg";
  if (key.startsWith("photo")) return "photos";
  if (key.startsWith("en.")) return "en";
  return "more";
}
/** Card fields that have an English version: edited in the English section while the card is viewed in English */
const EN_OF: Record<string, string> = {
  "graduate.degree": "en.degree",
  "graduate.school": "en.school",
  "event.venue": "en.venue",
  "event.address": "en.address",
  "event.city": "en.city",
  message: "en.message",
  letter: "en.letter",
};
const DRAFT = (owner: string) => `kg.draft.${owner}`;

/** A collapsible section of the panel with its own "x missing" / "done" badge */
function Sec(props: {
  title: string;
  hint?: React.ReactNode;
  optional?: boolean;
  n: number;
  isOpen: boolean;
  onToggle: () => void;
  t: EditorText;
  children: React.ReactNode;
}) {
  const { title, hint, optional, n, isOpen, onToggle, t, children } = props;
  return (
    <section className={`${g.section} ${s.sec}`} data-open={isOpen}>
      <button type="button" className={s.secHead} aria-expanded={isOpen} onClick={onToggle}>
        <span className={s.secTitle}>{title}</span>
        {optional ? <span className={s.badgeSoft}>{t.optional}</span> : n ? <span className={s.badgeMiss}>{t.lacks(n)}</span> : <span className={s.badgeOk}>{t.secDone}</span>}
        <span className={s.chev} aria-hidden>
          ▾
        </span>
      </button>
      {isOpen && (
        <div className={s.secBody}>
          {hint && <p className={g.hint}>{hint}</p>}
          {children}
        </div>
      )}
    </section>
  );
}


export default function Editor({ initial, store, lang, owner }: { initial: Invite; store: Store; lang: Lang; owner: string }) {
  const t = adminText[lang].editor;
  const [d, setD] = useState<Invite>(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [status, setStatus] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [draftBack, setDraftBack] = useState(false);
  const [rename, setRename] = useState<{ from: string; to: string; guests: number } | null>(null);
  const [typed, setTyped] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const [pane, setPane] = useState<"card" | "info">("info");
  const [viewLang, setViewLang] = useState<Lang>("vi");
  const [ready, setReady] = useState(false);
  const [scale, setScale] = useState(1);
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  // Phones: switching to the card puts it at the top of the screen
  const showCard = () => {
    setPane("card");
    requestAnimationFrame(() => tabs.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const dirty = JSON.stringify(d) !== saved;

  const gaps = gapsFor(d, d.template);
  const missing = new Set<string>(gaps.map((x) => x.key));
  const needs = needsOf(d.template);
  const tplName = (id: string) => {
    const o = templateOptions.find((x) => x.id === id);
    return o ? optionText(o, lang).label : id;
  };
  const gapLabel = (x: Gap) => (x.key === "photos" ? t.photosGap(x.have ?? 0, x.need ?? 0) : t.need[x.key]);
  const missIn = (sec: SecId) => gaps.filter((x) => secOf(x.key) === sec).length;
  const [open, setOpen] = useState<Set<SecId>>(() => {
    const first = gapsFor(initial, initial.template).map((x) => secOf(x.key));
    return new Set<SecId>(first.length ? first : ["me"]);
  });
  const toggle = (id: SecId) =>
    setOpen((o) => {
      const n = new Set(o);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  // Admin look follows the template ("Giao diện theo mẫu thiệp"): preview the picked template right away,
  // before saving. Leaving the page without saving puts the saved template's look back.
  const router = useRouter();
  useThemePreview(d.template);

  // Unsaved work survives a closed tab: kept in this browser until saved or discarded
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT(owner));
      if (raw && raw !== JSON.stringify(initial)) {
        const draft = JSON.parse(raw) as Invite;
        if (draft && draft.graduate && draft.photos) {
          setD({ ...initial, ...draft, day: initial.day });
          setDraftBack(true);
        }
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const id = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT(owner), JSON.stringify(d));
      } catch {}
    }, 400);
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => {
      clearTimeout(id);
      removeEventListener("beforeunload", warn);
    };
  }, [dirty, d, owner]);

  /* ---------- The card: a phone-sized preview of the draft; clicking on it opens the matching field ---------- */
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== location.origin) return;
      if (e.data?.type === "kg-preview-ready") setReady(true);
      if (e.data?.type === "kg-pick") jump((e.data as PickMessage).key);
    };
    addEventListener("message", onMsg);
    return () => removeEventListener("message", onMsg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(Math.min(1, (e.contentRect.height - 24) / 844, (e.contentRect.width - 24) / 390)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => {
      const msg: PreviewMessage = { type: "kg-preview", invite: d, template: d.template, lang: viewLang, prefix: "anh", name: "Tuấn", selected: sel, ui: lang };
      frame.current?.contentWindow?.postMessage(msg, location.origin);
    }, 120);
    return () => clearTimeout(id);
  }, [ready, d, sel, viewLang, lang]);
  // The field being edited is highlighted in the panel too
  useEffect(() => {
    const root = panel.current;
    if (!root) return;
    for (const el of root.querySelectorAll<HTMLElement>("[data-picked]")) delete el.dataset.picked;
    if (sel) for (const el of root.querySelectorAll<HTMLElement>(`[data-field="${sel}"]`)) el.dataset.picked = "1";
  }, [sel, d.photos.gallery.length]);

  /** Open the section holding this field, scroll to it and put the cursor in it */
  function jump(key: string) {
    const field = viewLangRef.current === "en" && EN_OF[key] ? EN_OF[key] : key;
    setSel(key);
    setOpen((o) => new Set(o).add(secOf(field)));
    setPane("info");
    setTimeout(() => {
      const el = panel.current?.querySelector<HTMLElement>(`[data-field="${field}"]`) ?? panel.current?.querySelector<HTMLElement>(`[data-field="photo:add"]`);
      if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.querySelector<HTMLElement>("input:not([type=checkbox]):not([type=file]),textarea,select,button")?.focus({ preventScroll: true });
    }, 60);
  }
  const viewLangRef = useRef(viewLang);
  viewLangRef.current = viewLang;

  // Short nested updates
  const setG = (k: keyof Invite["graduate"], v: string) => setD((x) => ({ ...x, graduate: { ...x.graduate, [k]: v } }));
  const setE = (k: keyof Invite["event"], v: string | number) => setD((x) => ({ ...x, event: { ...x.event, [k]: v } }));
  const setTop = (k: "message" | "letter" | "contactUrl" | "contactLabel" | "fallbackGuest" | "shareTemplate" | "template", v: string) =>
    setD((x) => ({ ...x, [k]: v }));
  const setC = (k: keyof Invite["contacts"], v: string) => setD((x) => ({ ...x, contacts: { ...x.contacts, [k]: v } }));
  const setEn = (k: Exclude<keyof Invite["en"], "on">, v: string) => setD((x) => ({ ...x, en: { ...x.en, [k]: v } }));
  const setPhotos = (p: Partial<Invite["photos"]>) => setD((x) => ({ ...x, photos: { ...x.photos, ...p } }));
  const setShot = (i: number, p: Partial<Shot>) =>
    setD((x) => ({ ...x, photos: { ...x.photos, gallery: x.photos.gallery.map((y, j) => (j === i ? { ...y, ...p } : y)) } }));
  const addShots = (urls: string[]) =>
    setD((x) => ({ ...x, photos: { ...x.photos, gallery: [...x.photos.gallery, ...urls.map((src) => ({ src, caption: "" }))].slice(0, 16) } }));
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
        urls.push(await sendPhoto(f, store, t, owner));
      } catch (e) {
        setStatus({ kind: "err", text: e instanceof Error ? e.message : t.uploadFail });
      }
      setUploading((n) => n - 1);
    }
    if (urls.length) done(urls);
  }

  async function onSave() {
    if (gaps.length) {
      setStatus({ kind: "err", text: t.saveMissing(gaps.length) });
      jump(gaps[0].key === "photos" ? `photo:g:${d.photos.gallery.length}` : gaps[0].key);
      return;
    }
    await send();
  }

  /** confirmName: the new graduate name typed again, when a friend renames after making guest links */
  async function send(confirmName?: string) {
    setBusy(true);
    setStatus(null);
    const r = await save(d, confirmName);
    setBusy(false);
    if (r.ok) {
      setRename(null);
      setD(r.invite);
      setSaved(JSON.stringify(r.invite));
      setDraftBack(false);
      try {
        localStorage.removeItem(DRAFT(owner));
      } catch {}
      setStatus({ kind: "ok", text: r.wiped ? t.renameDone(r.wiped) : t.saved });
      router.refresh(); // the admin layout (and its theme) is drawn on the server from the saved template
    } else if (r.rename) {
      setTyped("");
      setRename(r.rename);
      setStatus({ kind: "err", text: r.error });
    } else setStatus({ kind: "err", text: r.error });
  }

  const sp = (id: SecId) => ({ n: missIn(id), isOpen: open.has(id), onToggle: () => toggle(id), t });
  const m = (k: NeedKey) => missing.has(k);
  const free = Math.max(0, needs.photos - d.photos.gallery.length); // empty album spots the style still shows

  return (
    <>
      <header className={g.header}>
        <div>
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
        </div>
      </header>

      <main className={`${g.main} ${s.main} ${s.studioMain}`}>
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
        {draftBack && (
          <p className={s.draft}>
            {t.draftBack}{" "}
            <button
              type="button"
              onClick={() => {
                setD(initial);
                setDraftBack(false);
                try {
                  localStorage.removeItem(DRAFT(owner));
                } catch {}
              }}
            >
              {t.draftDrop}
            </button>
          </p>
        )}

        {/* Phones: one pane at a time */}
        <div className={s.panes} role="tablist" ref={tabs}>
          <button type="button" role="tab" aria-selected={pane === "card"} onClick={showCard}>
            {t.paneCard}
          </button>
          <button type="button" role="tab" aria-selected={pane === "info"} onClick={() => setPane("info")}>
            {t.paneInfo}
            {gaps.length > 0 && <span className={s.badgeMiss}>{gaps.length}</span>}
          </button>
        </div>

        <div className={s.studio} data-pane={pane}>
          <div className={s.stageCol}>
            <div className={s.stageBar}>
              <span>{t.stageHint}</span>
              {d.en.on && (
                <span className={s.langs} role="group" aria-label={t.viewLang}>
                  {(["vi", "en"] as const).map((l) => (
                    <button key={l} type="button" aria-pressed={viewLang === l} onClick={() => setViewLang(l)}>
                      {l.toUpperCase()}
                    </button>
                  ))}
                </span>
              )}
            </div>
            <div className={s.stage} ref={stage}>
              <div className={s.fitbox} style={{ width: 390 * scale, height: 844 * scale }}>
                <iframe ref={frame} src="/admin-preview?edit=1" title={t.paneCard} style={{ transform: `scale(${scale})` }} />
              </div>
            </div>
          </div>

          <div className={s.panel} ref={panel} onFocusCapture={(e) => {
            const f = (e.target as HTMLElement).closest<HTMLElement>("[data-field]")?.dataset.field;
            if (f) setSel(f.startsWith("en.") ? (Object.keys(EN_OF).find((k) => EN_OF[k] === f) ?? null) : f === "photo:add" ? null : f);
          }}>
            <div className={gaps.length ? s.gapsBox : s.okBox} role="status">
              {gaps.length ? (
                <>
                  <b>{t.gapsTitle(gaps.length, tplName(d.template))}</b>
                  <span className={s.fhint}>{t.gapsTap}</span>
                  <span className={s.chips}>
                    {gaps.map((x) => (
                      <button key={x.key} type="button" onClick={() => jump(x.key === "photos" ? `photo:g:${d.photos.gallery.length}` : x.key)}>
                        {gapLabel(x)}
                      </button>
                    ))}
                  </span>
                </>
              ) : (
                <b>{t.allSet(tplName(d.template))}</b>
              )}
            </div>

            <Sec {...sp("tpl")} title={t.tpl} hint={t.tplHint} optional>
              <div className={s.tpls} role="radiogroup" aria-label={t.tpl}>
                {templateOptions.map((o) => {
                  const n = gapsFor(d, o.id).length;
                  return (
                    <button key={o.id} type="button" role="radio" aria-checked={d.template === o.id} className={s.tpl} onClick={() => setTop("template", o.id)}>
                      <span className={s.sw} aria-hidden>
                        {(o.swatch.match(/#[0-9a-f]{3,8}/gi) ?? []).map((c, i) => (
                          <i key={i} style={{ background: c }} />
                        ))}
                      </span>
                      <b>{optionText(o, lang).label}</b>
                      <small className={n ? s.tplMiss : s.tplOk}>{n ? t.lacks(n) : t.ready}</small>
                    </button>
                  );
                })}
              </div>
            </Sec>

            <Sec {...sp("me")} title={t.me}>
              <div className={s.grid}>
                <Field t={t} k="graduate.name" need miss={m("graduate.name")} label={t.fullName} wide>
                  <input value={d.graduate.name} onChange={(e) => setG("name", e.target.value)} maxLength={80} />
                </Field>
                <Field t={t} k="graduate.shortName" need miss={m("graduate.shortName")} label={t.shortName} hint={t.shortNameHint}>
                  <input value={d.graduate.shortName} onChange={(e) => setG("shortName", e.target.value)} maxLength={40} />
                </Field>
                <Field t={t} k="graduate.selfPronoun" need miss={m("graduate.selfPronoun")} label={t.self} hint={t.selfHint}>
                  <input value={d.graduate.selfPronoun} onChange={(e) => setG("selfPronoun", e.target.value)} maxLength={20} />
                </Field>
                <Field t={t} k="graduate.degree" need miss={m("graduate.degree")} label={t.degree} wide>
                  <input value={d.graduate.degree} onChange={(e) => setG("degree", e.target.value)} maxLength={120} />
                </Field>
                <Field t={t} k="graduate.school" need miss={m("graduate.school")} label={t.school} wide>
                  <input value={d.graduate.school} onChange={(e) => setG("school", e.target.value)} maxLength={160} />
                </Field>
                <Field t={t} k="graduate.classOf" need miss={m("graduate.classOf")} label={t.classOf}>
                  <input value={d.graduate.classOf} onChange={(e) => setG("classOf", e.target.value)} maxLength={10} inputMode="numeric" />
                </Field>
              </div>
            </Sec>

            <Sec {...sp("ev")} title={t.ev}>
              <div className={s.grid}>
                <Field t={t} k="event.start" need label={t.date}>
                  <input type="date" value={date} onChange={(e) => e.target.value && setStart(e.target.value, time)} />
                </Field>
                <Field t={t} k="event.start" need label={t.time} hint={t.timeHint}>
                  <input type="time" value={time} onChange={(e) => e.target.value && setStart(date, e.target.value)} />
                </Field>
                <Field t={t} k="event.venue" need miss={m("event.venue")} label={t.venue} wide>
                  <input value={d.event.venue} onChange={(e) => setE("venue", e.target.value)} maxLength={160} />
                </Field>
                <Field t={t} k="event.address" need miss={m("event.address")} label={t.address} wide>
                  <input value={d.event.address} onChange={(e) => setE("address", e.target.value)} maxLength={200} />
                </Field>
                <Field t={t} k="event.city" need={needs.city} miss={m("event.city")} label={t.city} hint={t.cityHint}>
                  <input value={d.event.city} onChange={(e) => setE("city", e.target.value)} maxLength={30} />
                </Field>
                <Field t={t} k="event.duration" label={t.duration} hint={t.durationHint}>
                  <input type="number" min={15} max={720} step={15} value={d.event.durationMinutes} onChange={(e) => setE("durationMinutes", Number(e.target.value))} />
                </Field>
                <Field t={t} k="event.mapUrl" label={t.map} hint={t.mapHint} wide>
                  <input type="url" value={d.event.mapUrl} onChange={(e) => setE("mapUrl", e.target.value)} placeholder="https://maps.app.goo.gl/..." />
                </Field>
              </div>
            </Sec>

            <Sec
              {...sp("msg")}
              title={t.msgs}
              hint={
                <>
                  {t.guestHint1}
                  <code>{"{guest}"}</code>
                  {t.guestHint2}
                </>
              }
            >
              <div className={s.grid}>
                <Field t={t} k="message" need miss={m("message")} label={t.message} wide>
                  <textarea value={d.message} onChange={(e) => setTop("message", e.target.value)} maxLength={600} rows={3} />
                </Field>
                <Field t={t} k="letter" need miss={m("letter")} label={t.letter} wide>
                  <textarea value={d.letter} onChange={(e) => setTop("letter", e.target.value)} maxLength={1500} rows={6} />
                </Field>
              </div>
            </Sec>

            <Sec {...sp("photos")} title={t.photos} hint={t.photosHint}>
              <div className={s.slots}>
                <div data-field="photo:portrait" className={m("photo:portrait") ? s.miss : undefined}>
                  <PhotoSlot
                    t={t}
                    title={t.portrait}
                    need={needs.portrait}
                    miss={m("photo:portrait")}
                    hint={t.portraitHint}
                    src={d.photos.portrait.src}
                    position={d.photos.portrait.position}
                    onPosition={(position) => setPhotos({ portrait: { ...d.photos.portrait, position } })}
                    onFile={(f) => withUpload([f], ([src]) => setPhotos({ portrait: { ...d.photos.portrait, src, position: "50% 40%" } }))}
                  />
                </div>
                <div data-field="photo:stamp" className={m("photo:stamp") ? s.miss : undefined}>
                  <PhotoSlot
                    t={t}
                    title={t.stamp}
                    need={needs.stamp}
                    miss={m("photo:stamp")}
                    hint={t.stampHint}
                    src={d.photos.stamp}
                    onFile={(f) => withUpload([f], ([src]) => setPhotos({ stamp: src }))}
                  />
                </div>
              </div>

              <h3 className={s.h3}>
                {t.album(d.photos.gallery.length)}
                <i className={s.req} aria-hidden>
                  *
                </i>
                {m("photos") && <em className={s.missTag}>{t.photosGap(d.photos.gallery.length, needs.photos)}</em>}
              </h3>
              <p className={g.hint}>{t.albumNeed(needs.photos, tplName(d.template))}</p>
              <ol className={s.gallery}>
                {d.photos.gallery.map((p, i) => (
                  <li key={p.src + i} className={s.shot} data-field={`photo:g:${i}`}>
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
                        <FileButton label="↻" aria={t.change} onFiles={([f]) => withUpload([f], ([src]) => setShot(i, { src }))} />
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
                {/* Empty spots the chosen style still shows, then one more "add" tile */}
                {Array.from({ length: free }, (_, j) => d.photos.gallery.length + j).map((i) => (
                  <li key={`free${i}`} className={`${s.add} ${s.addNeed}`} data-field={`photo:g:${i}`}>
                    <FileButton multiple label={t.addAt(i + 1)} onFiles={(fs) => withUpload(fs.slice(0, 16 - d.photos.gallery.length), addShots)} />
                  </li>
                ))}
                {!free && d.photos.gallery.length < 16 && (
                  <li className={s.add} data-field="photo:add">
                    <FileButton multiple label={t.add} onFiles={(fs) => withUpload(fs.slice(0, 16 - d.photos.gallery.length), addShots)} />
                  </li>
                )}
              </ol>
            </Sec>

            <Sec {...sp("more")} title={t.more} optional>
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
            </Sec>

            <Sec {...sp("en")} title={t.en} hint={d.en.on ? t.enHint : t.enOffHint} optional>
              <label className={`${s.check} ${s.enOn}`}>
                <input
                  type="checkbox"
                  checked={d.en.on}
                  onChange={(e) => {
                    const on = e.target.checked;
                    setD((x) => ({ ...x, en: { ...x.en, on } }));
                    if (!on) setViewLang("vi");
                  }}
                />
                {t.enOn}
              </label>
              {d.en.on && (
              <div className={s.grid} lang="en">
                <Field k="en.degree" label={t.degree} wide>
                  <input value={d.en.degree} placeholder={d.graduate.degree} onChange={(e) => setEn("degree", e.target.value)} maxLength={120} />
                </Field>
                <Field k="en.school" label={t.school} wide>
                  <input value={d.en.school} placeholder={d.graduate.school} onChange={(e) => setEn("school", e.target.value)} maxLength={160} />
                </Field>
                <Field label={t.evTitle} wide>
                  <input value={d.en.title} placeholder={d.event.title} onChange={(e) => setEn("title", e.target.value)} maxLength={60} />
                </Field>
                <Field k="en.city" label={t.city} hint={t.cityHint}>
                  <input value={d.en.city} placeholder={d.event.city} onChange={(e) => setEn("city", e.target.value)} maxLength={30} />
                </Field>
                <Field label={t.contactLabel}>
                  <input value={d.en.contactLabel} placeholder={d.contactLabel} onChange={(e) => setEn("contactLabel", e.target.value)} maxLength={40} />
                </Field>
                <Field k="en.venue" label={t.venue} wide>
                  <input value={d.en.venue} placeholder={d.event.venue} onChange={(e) => setEn("venue", e.target.value)} maxLength={160} />
                </Field>
                <Field k="en.address" label={t.address} wide>
                  <input value={d.en.address} placeholder={d.event.address} onChange={(e) => setEn("address", e.target.value)} maxLength={200} />
                </Field>
                <Field k="en.message" label={t.message} wide>
                  <textarea value={d.en.message} placeholder={d.message} onChange={(e) => setEn("message", e.target.value)} maxLength={600} rows={3} />
                </Field>
                <Field k="en.letter" label={t.letter} wide>
                  <textarea value={d.en.letter} placeholder={d.letter} onChange={(e) => setEn("letter", e.target.value)} maxLength={1500} rows={6} />
                </Field>
                <Field label={t.share} hint={t.enShareHint} wide>
                  <textarea value={d.en.shareTemplate} placeholder={d.shareTemplate} onChange={(e) => setEn("shareTemplate", e.target.value)} maxLength={500} rows={3} />
                </Field>
              </div>
              )}
            </Sec>
          </div>
        </div>
      </main>

      <div className={s.bar}>
        <div>
          <span role="status" aria-live="polite" className={status?.kind === "err" ? s.err : undefined}>
            {uploading ? t.uploading(uploading) : status ? status.text : dirty ? t.dirty : t.clean}
          </span>
          <span className={s.barBtns}>
            <button type="button" className={g.go} onClick={onSave} disabled={busy || !!uploading || !dirty || store === "none"}>
              {busy ? t.saving : t.save}
            </button>
          </span>
        </div>
      </div>

      {rename && owner !== MAIN_OWNER && (
        <>
          <div className={g.qrscrim} onClick={() => !busy && setRename(null)} />
          <form
            className={g.qrdlg}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="rn-h"
            aria-describedby="rn-p"
            onSubmit={(e) => {
              e.preventDefault();
              if (nameKey(typed) === nameKey(rename.to)) send(typed);
            }}
          >
            <h2 id="rn-h">{t.renameTitle}</h2>
            <p id="rn-p" style={{ margin: 0, fontSize: 14 }}>
              {t.renameBody(rename.from, rename.to, rename.guests)}
            </p>
            <p className={g.hint} style={{ margin: 0 }}>
              {t.renameWhy}
            </p>
            <label style={{ display: "grid", gap: 6, fontSize: 14 }}>
              {t.renameType(rename.to)}
              <input value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus autoComplete="off" spellCheck={false} maxLength={80} />
            </label>
            <div className={g.btns}>
              <button type="button" onClick={() => setRename(null)} disabled={busy}>
                {t.renameCancel}
              </button>
              <button type="submit" className={g.danger} disabled={busy || nameKey(typed) !== nameKey(rename.to)}>
                {busy ? t.saving : t.renameGo}
              </button>
            </div>
          </form>
        </>
      )}
    </>
  );
}

export function FileButton({ label, aria, multiple, onFiles }: { label: string; aria?: string; multiple?: boolean; onFiles: (f: File[]) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" aria-label={aria} title={aria} onClick={() => ref.current?.click()}>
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
  need?: boolean;
  miss?: boolean;
  src: string;
  position?: string;
  onPosition?: (p: string) => void;
  onFile: (f: File) => void;
}) {
  const { t, title, hint, need, miss, src, position, onPosition, onFile } = props;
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
      <b className={s.lab}>
        {title}
        {need && <i className={s.req} aria-hidden>*</i>}
        {miss && <em className={s.missTag}>{t.fillMe}</em>}
      </b>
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
