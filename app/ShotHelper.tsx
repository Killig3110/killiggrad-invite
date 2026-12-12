"use client";

/* Export of the whole card from the admin ("Export" on Send invites, app/admin/export.ts): the invite is loaded in a
   hidden iframe with ?shot=1, envelopes already open and no guest bar. This helper, inside that iframe, loads every
   image, then draws the page into a PNG when the admin page asks, and sends it back. Same origin only. */
import { useEffect } from "react";

export type ShotRequest = { kg: "shot"; scale: number };
export type ShotReply = { kg: "shot-ready" } | { kg: "shot-done"; blob: Blob; w: number; h: number } | { kg: "shot-fail"; error: string };

async function settle() {
  // next/image is lazy below the fold: load everything now
  const imgs = [...document.images];
  for (const img of imgs) img.loading = "eager";
  await Promise.all(imgs.map((img) => (img.complete ? img.decode().catch(() => {}) : new Promise((r) => ((img.onload = r), (img.onerror = r))))));
  await document.fonts?.ready;
  await new Promise((r) => setTimeout(r, 1200)); // entrance animations
}

export default function ShotHelper() {
  useEffect(() => {
    if (window.parent === window) return;
    const post = (m: ShotReply) => window.parent.postMessage(m, location.origin);
    const ready = settle();
    ready.then(() => post({ kg: "shot-ready" }));
    const onMsg = async (e: MessageEvent<ShotRequest>) => {
      if (e.origin !== location.origin || e.data?.kg !== "shot") return;
      try {
        await ready;
        const { domToBlob } = await import("modern-screenshot");
        const root = document.documentElement;
        const w = root.scrollWidth;
        const h = root.scrollHeight;
        // Canvas limit is 32767px a side: lower the scale for very long cards
        const scale = Math.max(1, Math.min(e.data.scale || 3, Math.floor(32000 / h)));
        const blob = await domToBlob(root, { width: w, height: h, scale, type: "image/png", backgroundColor: getComputedStyle(document.body).backgroundColor || "#fff" });
        post({ kg: "shot-done", blob, w: Math.round(w * scale), h: Math.round(h * scale) });
      } catch (err) {
        post({ kg: "shot-fail", error: String(err).slice(0, 200) });
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);
  return null;
}
