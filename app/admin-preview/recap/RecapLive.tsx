"use client";

/* The recap as guests will see it, drawn from the unsaved settings on /admin/recap (style, thank-you note, photos,
   cover, hidden photos, privacy switches, language). The parent page sends them with postMessage (RecapDraftMessage). */
import { useEffect, useMemo, useState } from "react";
import Recap from "../../Recap";
import { guestTheme } from "@/lib/guest-theme";
import type { Lang } from "@/lib/i18n";
import { MAIN_OWNER } from "@/lib/owner";
import { recapStyle, shownPhotos, type Recap as RecapSettings } from "@/lib/recap";
import type { RecapData, RecapPic } from "@/lib/recap-data";
import { recapText } from "@/lib/recap-text";

/** Sample photos (public/photos/test/) shown while there is nothing to show yet, so the preview isn't empty */
const SAMPLES = ["p0361", "p0336", "p0279", "p0281", "p0414", "p0278", "p0327", "p0282"].map((f): RecapPic => {
  const src = `/photos/test/${f}.jpg`;
  return { src, raw: src, caption: "", who: "" };
});

export type RecapDraftMessage = { type: "kg-recap"; recap: RecapSettings; lang: Lang };

type Props = {
  owner: string;
  initial: RecapSettings;
  template: string;
  host: string;
  dates: Partial<Record<Lang, string>>;
  /** Loaded with names and the photo wall on and none of the owner's photos (page.tsx) */
  data: Partial<Record<Lang, RecapData>>;
  fonts: string;
};

export default function RecapLive({ owner, initial, template, host, dates, data, fonts }: Props) {
  const [recap, setRecap] = useState(initial);
  const [lang, setLang] = useState<Lang>("vi");

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== parent || e.data?.type !== "kg-recap") return;
      const m = e.data as RecapDraftMessage;
      setRecap(m.recap);
      setLang(data[m.lang] ? m.lang : "vi");
    };
    addEventListener("message", onMsg);
    parent.postMessage({ type: "kg-recap-ready" }, location.origin);
    return () => removeEventListener("message", onMsg);
  }, [data]);

  const base = data[lang] ?? data.vi!;
  const view = useMemo<RecapData>(() => {
    const q = owner === MAIN_OWNER ? "" : `?u=${encodeURIComponent(owner)}`;
    const own: RecapPic[] = shownPhotos(recap).map((p) => {
      const src = `/api/recap/${p.id}${q}`;
      return { src, raw: `${src}${q ? "&" : "?"}raw=1`, caption: p.caption, who: "" };
    });
    const real = [...own, ...(recap.wall ? base.photos : [])];
    const photos = real.length ? real : SAMPLES;
    return {
      ...base,
      photos,
      stats: base.stats && { ...base.stats, photos: real.length },
      came: recap.showNames ? base.came : [],
    };
  }, [recap, base, owner]);

  const t = recapText[lang];
  const sample = view.photos === SAMPLES;
  const style = recapStyle(recap, template);
  const thanks = lang === "en" && recap.thanksEn.trim() ? recap.thanksEn : recap.thanks;
  // Remount the photo show when the photos change, so it starts again from the cover
  const key = `${style}|${view.photos.map((p) => p.src).join(",")}`;

  return (
    <div className={fonts} data-theme-root data-admin-theme={style}>
      {sample && (
        <p style={{ position: "sticky", top: 0, zIndex: 50, margin: 0, padding: "8px 14px", background: "#111827", color: "#fff", font: "500 13px/1.4 system-ui, sans-serif", textAlign: "center" }}>
          {lang === "en" ? "Sample photos: upload ceremony photos to see yours here." : "Ảnh mẫu: tải ảnh lễ lên để thấy ảnh của bạn ở đây."}
        </p>
      )}
      <Recap
        key={key}
        lang={lang}
        style={style}
        colors={guestTheme(style)}
        host={host}
        guest=""
        date={dates[lang] ?? dates.vi ?? ""}
        thanks={thanks.replaceAll("{guest}", t.everyone)}
        data={view}
        inviteHref="#"
        preview
      />
    </div>
  );
}
