"use client";

import { useEffect, useRef, useState } from "react";
import type { Invite } from "@/lib/invite";
import type { Lang } from "@/lib/i18n";
import { PREFIXES } from "@/lib/guest";
import { templateOptions, optionText } from "@/lib/templates-meta";
import type { AdminText } from "@/lib/admin-dict";
import type { PreviewMessage } from "@/app/admin-preview/Preview";
import s from "./editor.module.css";

/** Side panel (drawer on phones) showing the unsaved draft in a phone-sized frame. */
export default function LivePreview({ draft, t, lang, onClose }: { draft: Invite; t: AdminText["editor"]; lang: Lang; onClose: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const close = useRef(onClose);
  close.current = onClose;
  const [ready, setReady] = useState(false);
  const [template, setTemplate] = useState(draft.template);
  const [pLang, setPLang] = useState<Lang>(lang);
  const [prefix, setPrefix] = useState("anh");
  const [name, setName] = useState("Tuấn");

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin === location.origin && e.data?.type === "kg-preview-ready") setReady(true);
    };
    addEventListener("message", onMsg);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    addEventListener("keydown", onKey);
    return () => {
      removeEventListener("message", onMsg);
      removeEventListener("keydown", onKey);
    };
  }, []);

  // Fit the 390×844 phone frame into the space left in the panel
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(Math.min(1, (e.contentRect.height - 20) / 844, (e.contentRect.width - 20) / 390)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Send the draft (debounced) whenever it or the preview options change
  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => {
      const msg: PreviewMessage = { type: "kg-preview", invite: draft, template, lang: pLang, prefix, name: name.trim() };
      frame.current?.contentWindow?.postMessage(msg, location.origin);
    }, 250);
    return () => clearTimeout(id);
  }, [ready, draft, template, pLang, prefix, name]);

  return (
    <aside className={s.preview} aria-label={t.previewTitle}>
      <div className={s.phead}>
        <b>{t.previewTitle}</b>
        <button type="button" onClick={onClose}>
          {t.close}
        </button>
      </div>
      <p className={s.fhint}>{t.previewNote}</p>
      <div className={s.popts}>
        <label>
          {t.previewTemplate}
          <select value={template} onChange={(e) => setTemplate(e.target.value)}>
            {templateOptions.map((o) => (
              <option key={o.id} value={o.id}>
                {optionText(o, lang).label}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t.previewLang}
          <select value={pLang} onChange={(e) => setPLang(e.target.value as Lang)}>
            <option value="vi">Tiếng Việt</option>
            <option value="en">English</option>
          </select>
        </label>
        <label>
          {t.previewGuest}
          <span className={s.pguest}>
            <select value={prefix} onChange={(e) => setPrefix(e.target.value)} aria-label={t.previewGuest}>
              <option value="">-</option>
              {PREFIXES.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
          </span>
        </label>
      </div>
      <div className={s.phone} ref={box}>
        <div className={s.fitbox} style={{ width: 390 * scale, height: 844 * scale }}>
          <iframe ref={frame} src="/admin-preview" title={t.previewTitle} style={{ transform: `scale(${scale})` }} />
        </div>
      </div>
    </aside>
  );
}
