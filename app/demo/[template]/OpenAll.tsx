"use client";

/* Gallery thumbnails skip each template's opening screen: the flag is read by useEnvelope (lib/hooks.ts). Set while
   rendering, before the template's own effects run. */
export default function OpenAll() {
  if (typeof document !== "undefined") document.documentElement.dataset.kgOpen = "1";
  return null;
}
