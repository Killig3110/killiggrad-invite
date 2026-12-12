"use client";

/* Send invites page: the guest's real opening screen for the chosen template, in a small phone frame.
   An iframe of /admin-preview gets the title, name, template and language; every change replays the intro. */
import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/i18n";
import type { IntroMessage } from "../admin-preview/Preview";
import s from "./generator.module.css";

const W = 390;
const H = 844;

export default function IntroPreview({
  template,
  prefix,
  name,
  lang,
  replayLabel,
  title,
}: {
  template: string;
  prefix: string;
  name: string;
  lang: Lang;
  replayLabel: string;
  title: string;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [scale, setScale] = useState(0.6);
  const [round, setRound] = useState(1);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin === location.origin && e.data?.type === "kg-preview-ready" && e.source === frame.current?.contentWindow) setReady(true);
    };
    addEventListener("message", onMsg);
    return () => removeEventListener("message", onMsg);
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(Math.min(0.62, e.contentRect.width / W)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => {
      const msg: IntroMessage = { type: "kg-preview", template, lang, prefix, name, intro: round };
      frame.current?.contentWindow?.postMessage(msg, location.origin);
    }, 350);
    return () => clearTimeout(id);
  }, [ready, template, prefix, name, lang, round]);

  return (
    <div className={s.introBox} ref={box}>
      <div className={s.introFit} style={{ width: W * scale, height: H * scale }}>
        <iframe ref={frame} src="/admin-preview" title={title} tabIndex={-1} style={{ width: W, height: H, transform: `scale(${scale})` }} />
      </div>
      <button type="button" className={s.replay} onClick={() => setRound((r) => r + 1)}>
        ↻ {replayLabel}
      </button>
    </div>
  );
}
