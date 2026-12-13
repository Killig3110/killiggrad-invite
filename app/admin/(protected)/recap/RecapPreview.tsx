"use client";

/* Live recap preview in a phone frame, next to the recap settings: an iframe of /admin-preview/recap that gets the
   unsaved settings by postMessage, like the card preview on the Send invites page. */
import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/i18n";
import type { Recap } from "@/lib/recap";
import type { RecapDraftMessage } from "../../../admin-preview/recap/RecapLive";
import g from "../../generator.module.css";

const W = 390;
const H = 844;

export default function RecapPreview({ recap, lang, title }: { recap: Recap; lang: Lang; title: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [scale, setScale] = useState(0.7);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin === location.origin && e.data?.type === "kg-recap-ready" && e.source === frame.current?.contentWindow) setReady(true);
    };
    addEventListener("message", onMsg);
    return () => removeEventListener("message", onMsg);
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(Math.min(0.8, e.contentRect.width / W)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // A short wait so typing in the thank-you note doesn't redraw on every key
  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => {
      const msg: RecapDraftMessage = { type: "kg-recap", recap, lang };
      frame.current?.contentWindow?.postMessage(msg, location.origin);
    }, 250);
    return () => clearTimeout(id);
  }, [ready, recap, lang]);

  return (
    <div className={g.introBox} ref={box}>
      <div className={g.introFit} style={{ width: W * scale, height: H * scale }}>
        <iframe ref={frame} src="/admin-preview/recap" title={title} style={{ width: W, height: H, transform: `scale(${scale})` }} />
      </div>
    </div>
  );
}
