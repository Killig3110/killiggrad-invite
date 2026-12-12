"use client";

/* "Edit on the card": the real invitation in a phone frame. Clicking a text or photo on it opens the matching field
   in the panel beside it; every keystroke shows on the card right away (unsaved draft, sent by postMessage). */
import { useEffect, useRef, useState } from "react";
import type { Invite } from "@/lib/invite";
import { templateOptions, optionText } from "@/lib/templates-meta";
import type { Lang } from "@/lib/i18n";
import type { PickMessage, PreviewMessage } from "@/app/admin-preview/Preview";
import { Field, FileButton, PhotoSlot, type EditorText } from "./Editor";
import s from "./editor.module.css";

type Shot = Invite["photos"]["gallery"][number];
type Props = {
  d: Invite;
  t: EditorText;
  lang: Lang;
  setD: (f: (x: Invite) => Invite) => void;
  withUpload: (files: File[], done: (urls: string[]) => void) => void;
};

/** Fields shown together when one of them is clicked */
const GROUPS: { id: string; keys: string[] }[] = [
  { id: "me", keys: ["graduate.name", "graduate.shortName"] },
  {
    id: "study",
    keys: ["graduate.degree", "graduate.school", "graduate.classOf"],
  },
  { id: "when", keys: ["event.start"] },
  { id: "where", keys: ["event.venue", "event.address", "event.city"] },
  { id: "message", keys: ["message"] },
  { id: "letter", keys: ["letter"] },
];

export default function VisualEditor({ d, t, lang, setD, withUpload }: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [scale, setScale] = useState(1);
  const [sel, setSel] = useState<string | null>(null);
  const [view, setView] = useState(d.template); // template shown in the frame (not saved)

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== location.origin) return;
      if (e.data?.type === "kg-preview-ready") setReady(true);
      if (e.data?.type === "kg-pick") {
        setSel((e.data as PickMessage).key);
        // On phones the panel sits under the card: bring it into view
        if (!matchMedia("(min-width: 860px)").matches)
          requestAnimationFrame(() =>
            panelRef.current?.scrollIntoView({
              behavior: "smooth",
              block: "start",
            }),
          );
      }
    };
    addEventListener("message", onMsg);
    return () => removeEventListener("message", onMsg);
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      setScale(
        Math.min(
          1,
          (e.contentRect.height - 16) / 844,
          (e.contentRect.width - 16) / 390,
        ),
      ),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => {
      const msg: PreviewMessage = {
        type: "kg-preview",
        invite: d,
        template: view,
        lang: "vi",
        prefix: "anh",
        name: "Tuấn",
        selected: sel,
      };
      frame.current?.contentWindow?.postMessage(msg, location.origin);
    }, 120);
    return () => clearTimeout(id);
  }, [ready, d, view, sel]);

  const setG = (k: keyof Invite["graduate"], v: string) =>
    setD((x) => ({ ...x, graduate: { ...x.graduate, [k]: v } }));
  const setE = (k: keyof Invite["event"], v: string | number) =>
    setD((x) => ({ ...x, event: { ...x.event, [k]: v } }));
  const setPhotos = (p: Partial<Invite["photos"]>) =>
    setD((x) => ({ ...x, photos: { ...x.photos, ...p } }));
  const setShot = (i: number, p: Partial<Shot>) =>
    setD((x) => ({
      ...x,
      photos: {
        ...x.photos,
        gallery: x.photos.gallery.map((g, j) => (j === i ? { ...g, ...p } : g)),
      },
    }));
  const date = d.event.start.slice(0, 10);
  const time = d.event.start.slice(11, 16);
  const setStart = (nd: string, nt: string) =>
    setE("start", `${nd}T${nt}:00+07:00`);

  const group = sel ? GROUPS.find((g) => g.keys.includes(sel))?.id : null;
  const auto = (key: string) => sel === key; // focus the clicked field

  function panel() {
    if (!sel) return null;
    if (sel.startsWith("photo:")) {
      if (sel === "photo:portrait")
        return (
          <PhotoSlot
            t={t}
            title={t.portrait}
            hint={t.portraitHint}
            src={d.photos.portrait.src}
            position={d.photos.portrait.position}
            onPosition={(position) =>
              setPhotos({ portrait: { ...d.photos.portrait, position } })
            }
            onFile={(f) =>
              withUpload([f], ([src]) =>
                setPhotos({
                  portrait: { ...d.photos.portrait, src, position: "50% 40%" },
                }),
              )
            }
          />
        );
      if (sel === "photo:stamp")
        return (
          <PhotoSlot
            t={t}
            title={t.stamp}
            hint={t.stampHint}
            src={d.photos.stamp}
            onFile={(f) =>
              withUpload([f], ([src]) => setPhotos({ stamp: src }))
            }
          />
        );
      const i = Number(sel.split(":")[2]);
      const p = d.photos.gallery[i];
      if (!p) return <p className={s.fhint}>{t.vNotFound}</p>;
      const n = d.photos.gallery.length;
      const move = (by: number) => {
        const a = [...d.photos.gallery];
        [a[i], a[i + by]] = [a[i + by], a[i]];
        setPhotos({ gallery: a });
        setSel(`photo:g:${i + by}`);
      };
      return (
        <div className={s.vgroup}>
          <PhotoSlot
            t={t}
            title={t.vAlbumPhoto(i + 1)}
            hint={t.albumHint}
            src={p.src}
            position={p.position ?? "50% 50%"}
            onPosition={(position) => setShot(i, { position })}
            onFile={(f) => withUpload([f], ([src]) => setShot(i, { src }))}
          />
          <Field label={t.caption}>
            <input
              value={p.caption}
              maxLength={60}
              autoFocus
              onChange={(e) => setShot(i, { caption: e.target.value })}
            />
          </Field>
          <label className={s.check}>
            <input
              type="checkbox"
              checked={!!p.wide}
              onChange={(e) => setShot(i, { wide: e.target.checked })}
            />
            {t.wide}
          </label>
          <div className={s.vrow}>
            <button type="button" disabled={i === 0} onClick={() => move(-1)}>
              {t.vEarlier}
            </button>
            <button
              type="button"
              disabled={i === n - 1}
              onClick={() => move(1)}
            >
              {t.vLater}
            </button>
            <button
              type="button"
              onClick={() => {
                setPhotos({
                  gallery: d.photos.gallery.filter((_, j) => j !== i),
                });
                setSel(null);
              }}
            >
              {t.vRemovePhoto}
            </button>
          </div>
        </div>
      );
    }
    switch (group) {
      case "me":
        return (
          <div className={s.vgroup}>
            <Field label={t.fullName}>
              <input
                value={d.graduate.name}
                maxLength={80}
                autoFocus={auto("graduate.name")}
                onChange={(e) => setG("name", e.target.value)}
              />
            </Field>
            <Field label={t.shortName} hint={t.shortNameHint}>
              <input
                value={d.graduate.shortName}
                maxLength={40}
                autoFocus={auto("graduate.shortName")}
                onChange={(e) => setG("shortName", e.target.value)}
              />
            </Field>
            <Field label={t.self} hint={t.selfHint}>
              <input
                value={d.graduate.selfPronoun}
                maxLength={20}
                onChange={(e) => setG("selfPronoun", e.target.value)}
              />
            </Field>
          </div>
        );
      case "study":
        return (
          <div className={s.vgroup}>
            <Field label={t.degree}>
              <input
                value={d.graduate.degree}
                maxLength={120}
                autoFocus={auto("graduate.degree")}
                onChange={(e) => setG("degree", e.target.value)}
              />
            </Field>
            <Field label={t.school}>
              <input
                value={d.graduate.school}
                maxLength={160}
                autoFocus={auto("graduate.school")}
                onChange={(e) => setG("school", e.target.value)}
              />
            </Field>
            <Field label={t.classOf}>
              <input
                value={d.graduate.classOf}
                maxLength={10}
                autoFocus={auto("graduate.classOf")}
                onChange={(e) => setG("classOf", e.target.value)}
              />
            </Field>
          </div>
        );
      case "when":
        return (
          <div className={s.vgroup}>
            <Field label={t.date}>
              <input
                type="date"
                value={date}
                autoFocus
                onChange={(e) =>
                  e.target.value && setStart(e.target.value, time)
                }
              />
            </Field>
            <Field label={t.time} hint={t.timeHint}>
              <input
                type="time"
                value={time}
                onChange={(e) =>
                  e.target.value && setStart(date, e.target.value)
                }
              />
            </Field>
            <Field label={t.duration} hint={t.durationHint}>
              <input
                type="number"
                min={15}
                max={720}
                step={15}
                value={d.event.durationMinutes}
                onChange={(e) =>
                  setE("durationMinutes", Number(e.target.value))
                }
              />
            </Field>
          </div>
        );
      case "where":
        return (
          <div className={s.vgroup}>
            <Field label={t.venue}>
              <input
                value={d.event.venue}
                maxLength={160}
                autoFocus={auto("event.venue")}
                onChange={(e) => setE("venue", e.target.value)}
              />
            </Field>
            <Field label={t.address}>
              <input
                value={d.event.address}
                maxLength={200}
                autoFocus={auto("event.address")}
                onChange={(e) => setE("address", e.target.value)}
              />
            </Field>
            <Field label={t.city} hint={t.cityHint}>
              <input
                value={d.event.city}
                maxLength={30}
                autoFocus={auto("event.city")}
                onChange={(e) => setE("city", e.target.value)}
              />
            </Field>
            <Field label={t.map} hint={t.mapHint}>
              <input
                type="url"
                value={d.event.mapUrl}
                onChange={(e) => setE("mapUrl", e.target.value)}
                placeholder="https://maps.app.goo.gl/..."
              />
            </Field>
          </div>
        );
      case "message":
      case "letter": {
        const k = group;
        return (
          <div className={s.vgroup}>
            <Field
              label={k === "message" ? t.message : t.letter}
              hint={`${t.guestHint1}{guest}${t.guestHint2}`}
            >
              <textarea
                value={d[k]}
                rows={k === "message" ? 4 : 9}
                maxLength={k === "message" ? 600 : 1500}
                autoFocus
                onChange={(e) => setD((x) => ({ ...x, [k]: e.target.value }))}
              />
            </Field>
          </div>
        );
      }
    }
    return <p className={s.fhint}>{t.vNotFound}</p>;
  }

  const body = panel();
  return (
    <div className={s.visual}>
      <div className={s.vstage} ref={box}>
        <div
          className={s.fitbox}
          style={{ width: 390 * scale, height: 844 * scale }}
        >
          <iframe
            ref={frame}
            src="/admin-preview?edit=1"
            title={t.modeVisual}
            style={{ transform: `scale(${scale})` }}
          />
        </div>
      </div>
      <div className={s.vpanel} ref={panelRef}>
        {body ? (
          <>
            <button
              type="button"
              className={s.vback}
              onClick={() => {
                setSel(null);
                if (!matchMedia("(min-width: 860px)").matches)
                  box.current?.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                  });
              }}
            >
              {t.vBack}
            </button>
            <div key={sel ?? ""}>{body}</div>
          </>
        ) : (
          <>
            <p className={s.vhint}>{t.vHint}</p>
            <Field label={t.tpl} hint={t.tplHint}>
              <select
                value={view}
                onChange={(e) => {
                  setView(e.target.value);
                  setD((x) => ({ ...x, template: e.target.value }));
                }}
              >
                {templateOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {optionText(o, lang).label}
                  </option>
                ))}
              </select>
            </Field>
            <div className={s.vrow}>
              <FileButton
                multiple
                label={t.vAddPhotos}
                onFiles={(fs) =>
                  withUpload(
                    fs.slice(0, 16 - d.photos.gallery.length),
                    (urls) =>
                      setD((x) => ({
                        ...x,
                        photos: {
                          ...x.photos,
                          gallery: [
                            ...x.photos.gallery,
                            ...urls.map((src) => ({ src, caption: "" })),
                          ],
                        },
                      })),
                  )
                }
              />
            </div>
            <p className={s.fhint}>{t.vOther}</p>
          </>
        )}
      </div>
    </div>
  );
}
