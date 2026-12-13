"use client";

/* The recap page that replaces the invite after the ceremony (lib/recap.ts): cover, thank-you note, a "live" photo
   show with wishes rising like live-stream comments, the numbers, the guest's own part, the album, all wishes,
   who came and a 9:16 video made in the browser (app/recap-video.ts). Styled with the template's theme tokens
   (app/themes.css) and its guest colours (lib/guest-theme.ts). */
import { useCallback, useEffect, useRef, useState } from "react";
import type { RecapData, RecapPic } from "@/lib/recap-data";
import type { GuestTheme } from "@/lib/guest-theme";
import type { Lang } from "@/lib/i18n";
import { recapText } from "@/lib/recap-text";
import { MOODS, type Mood } from "./recap-music";
import { makeRecapVideo, previewMood, videoType, type Music } from "./recap-video";
import s from "./recap.module.css";

export type RecapProps = {
  lang: Lang;
  /** Template id whose recap look to use (app/recap.module.css [data-style], app/recap-video.ts frames) */
  style: string;
  colors: GuestTheme;
  host: string;
  /** "Gửi anh Tuấn" target, "" for the owner's preview */
  guest: string;
  date: string;
  thanks: string;
  data: RecapData;
  inviteHref: string;
  preview: boolean;
};

const SLIDE_MS = 4200;
const WISH_EVERY = 1800;
const WISH_LIFE = 7000;

export default function Recap(p: RecapProps) {
  const t = recapText[p.lang];
  const { data } = p;
  const cover = data.photos[0];
  const [lightbox, setLightbox] = useState<number | null>(null);
  const viewers = data.stats ? Math.max(data.stats.people, data.stats.checkedIn) : 0;

  return (
    <div className={s.page} data-style={p.style}>
      {p.preview && <p className={s.previewNote}>{t.previewNote}</p>}

      <header className={s.hero}>
        {cover && (
          // eslint-disable-next-line @next/next/no-img-element -- private, short-lived URLs; not for next/image
          <img className={s.heroImg} src={cover.src} alt="" />
        )}
        <div className={s.heroText}>
          <span className={s.kicker}>
            {t.kicker} · {p.date}
          </span>
          <h1>{t.title(p.host)}</h1>
          <p className={s.hello}>{t.hello(p.guest || t.everyone)}</p>
        </div>
      </header>

      <main className={s.main}>
        <section className={`${s.card} ${s.letter}`}>
          <p>{p.thanks}</p>
          <span className={s.sign}>♥ {p.host}</span>
        </section>

        <Show photos={data.photos} wishes={data.wishes} lang={p.lang} viewers={viewers} host={p.host} date={p.date} />

        {data.stats && Object.values(data.stats).some((n) => n > 0) && (
          <section className={s.section} aria-labelledby="rc-stats">
            <h2 id="rc-stats">{t.statsTitle}</h2>
            <ul className={s.stats}>
              {(Object.keys(t.stats) as (keyof typeof t.stats)[])
                .filter((k) => data.stats![k] > 0)
                .map((k) => (
                  <li key={k}>
                    <b>{data.stats![k]}</b>
                    <span>{t.stats[k]}</span>
                  </li>
                ))}
            </ul>
          </section>
        )}

        {data.mine && (data.mine.came || data.mine.photos.length > 0 || data.mine.wishes.length > 0) && (
          <section className={`${s.card} ${s.mine}`} aria-labelledby="rc-mine">
            <h2 id="rc-mine">{t.mineTitle(p.guest)}</h2>
            {data.mine.came && <p className={s.mineCame}>{t.mineCame}</p>}
            {data.mine.wishes.length > 0 && (
              <>
                <h3>{t.mineWish}</h3>
                {data.mine.wishes.map((w, i) => (
                  <blockquote key={i}>{w}</blockquote>
                ))}
              </>
            )}
            {data.mine.photos.length > 0 && (
              <>
                <h3>{t.minePhotos}</h3>
                <ul className={s.mineGrid}>
                  {data.mine.photos.map((ph) => (
                    <li key={ph.src}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={ph.src} alt={ph.caption} loading="lazy" />
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        )}

        {data.photos.length > 0 && (
          <section className={s.section} aria-labelledby="rc-album">
            <h2 id="rc-album">{t.albumTitle}</h2>
            <ul className={s.album}>
              {data.photos.map((ph, i) => (
                <li key={ph.src}>
                  <button type="button" onClick={() => setLightbox(i)} aria-label={ph.caption || (ph.who ? t.albumBy(ph.who) : `${i + 1}`)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={ph.src} alt="" loading="lazy" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {data.wishes.length > 0 && (
          <section className={s.section} aria-labelledby="rc-wishes">
            <h2 id="rc-wishes">{t.wishesTitle(data.wishes.length)}</h2>
            <ul className={s.wishes}>
              {data.wishes.map((w) => (
                <li key={w.id} className={s.card}>
                  <p>{w.body}</p>
                  <b>{w.who}</b>
                </li>
              ))}
            </ul>
          </section>
        )}

        {data.came.length > 0 && (
          <section className={s.section} aria-labelledby="rc-came">
            <h2 id="rc-came">{t.cameTitle}</h2>
            <ul className={s.came}>
              {data.came.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          </section>
        )}

        {data.photos.length > 0 && <Video {...p} viewers={viewers} />}

        <p className={s.back}>
          <a href={p.inviteHref}>{t.backToInvite}</a>
        </p>
      </main>

      {lightbox !== null && data.photos[lightbox] && <Lightbox photos={data.photos} start={lightbox} lang={p.lang} onClose={() => setLightbox(null)} />}
    </div>
  );
}

/* ---------- The "live" photo show ---------- */
type Bubble = { key: number; who: string; body: string };

function Show({ photos, wishes, lang, viewers, host, date }: { photos: RecapPic[]; wishes: RecapData["wishes"]; lang: Lang; viewers: number; host: string; date: string }) {
  const t = recapText[lang];
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [hearts, setHearts] = useState<number[]>([]);
  const seq = useRef(0);
  const n = photos.length;

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
  }, []);

  useEffect(() => {
    if (!playing || n < 2) return;
    const id = setInterval(() => setI((x) => (x + 1) % n), SLIDE_MS);
    return () => clearInterval(id);
  }, [playing, n]);

  useEffect(() => {
    if (!playing || !wishes.length) return;
    const ordered = [...wishes].reverse();
    let k = 0;
    const add = () => {
      const w = ordered[k++ % ordered.length];
      const key = ++seq.current;
      setBubbles((b) => [...b.slice(-4), { key, who: w.who, body: w.body }]);
      setTimeout(() => setBubbles((b) => b.filter((x) => x.key !== key)), WISH_LIFE);
    };
    add();
    const id = setInterval(add, WISH_EVERY);
    return () => clearInterval(id);
  }, [playing, wishes]);

  const heart = () => {
    const key = ++seq.current;
    setHearts((h) => [...h.slice(-8), key]);
    setTimeout(() => setHearts((h) => h.filter((x) => x !== key)), 1600);
  };

  if (!n) return <p className={`${s.card} ${s.empty}`}>{t.noPhotos}</p>;
  const ph = photos[i];
  return (
    <section className={s.show} aria-roledescription="carousel" aria-label={t.live}>
      {photos.map((x, k) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={x.src} src={x.src} alt={k === i ? x.caption : ""} className={s.slide} data-on={k === i} loading={k < 2 ? "eager" : "lazy"} aria-hidden={k !== i} />
      ))}
      {/* Per-template frame: film perforations, polaroid tape, VHS scanlines, terminal bar, ticket notches... */}
      <div className={s.deco} aria-hidden="true" data-frame={String(i + 1).padStart(2, "0")} data-date={date} />
      <div className={s.showTop}>
        <span className={s.liveBadge}>
          <i /> {t.live}
        </span>
        <span className={s.showHost}>{host}</span>
        {viewers > 0 && <span className={s.viewers}>👀 {t.viewers(viewers)}</span>}
      </div>
      {(ph.caption || ph.who) && <p className={s.caption}>{ph.caption || t.albumBy(ph.who)}</p>}
      <div className={s.stream} aria-hidden="true">
        {bubbles.map((b) => (
          <div key={b.key} className={s.bubble}>
            <span className={s.av}>{(b.who.trim().split(/\s+/).pop()?.[0] ?? "♥").toUpperCase()}</span>
            <span>
              <b>{b.who}</b>
              <p>{b.body}</p>
            </span>
          </div>
        ))}
      </div>
      <div className={s.hearts} aria-hidden="true">
        {hearts.map((h) => (
          <span key={h} style={{ left: `${(h * 37) % 60}%` }}>
            ♥
          </span>
        ))}
      </div>
      <div className={s.controls}>
        <button type="button" onClick={() => setI((x) => (x - 1 + n) % n)} aria-label={t.prev}>
          ‹
        </button>
        <button type="button" onClick={() => setPlaying((v) => !v)} aria-label={playing ? t.pause : t.play}>
          {playing ? "❚❚" : "▶"}
        </button>
        <button type="button" onClick={() => setI((x) => (x + 1) % n)} aria-label={t.next}>
          ›
        </button>
        <button type="button" className={s.heartBtn} onClick={heart} aria-label="♥">
          ♥
        </button>
      </div>
      <div className={s.dots} aria-hidden="true">
        {photos.slice(0, 30).map((x, k) => (
          <span key={x.src} data-on={k === i} />
        ))}
      </div>
    </section>
  );
}

/* ---------- Album lightbox ---------- */
function Lightbox({ photos, start, lang, onClose }: { photos: RecapPic[]; start: number; lang: Lang; onClose: () => void }) {
  const t = recapText[lang];
  const [i, setI] = useState(start);
  const ref = useRef<HTMLDialogElement>(null);
  const n = photos.length;
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setI((x) => (x + 1) % n);
      if (e.key === "ArrowLeft") setI((x) => (x - 1 + n) % n);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [n]);
  const ph = photos[i];
  return (
    <dialog ref={ref} className={s.lightbox} onClose={onClose} onClick={(e) => e.target === e.currentTarget && ref.current?.close()}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={ph.src} alt={ph.caption} />
      {(ph.caption || ph.who) && <p>{[ph.caption, ph.who && t.albumBy(ph.who)].filter(Boolean).join(" · ")}</p>}
      <button type="button" className={s.lbClose} onClick={() => ref.current?.close()} aria-label={t.close}>
        ×
      </button>
      {n > 1 && (
        <>
          <button type="button" className={s.lbPrev} onClick={() => setI((x) => (x - 1 + n) % n)} aria-label={t.prev}>
            ‹
          </button>
          <button type="button" className={s.lbNext} onClick={() => setI((x) => (x + 1) % n)} aria-label={t.next}>
            ›
          </button>
        </>
      )}
    </dialog>
  );
}

/* ---------- 9:16 video ---------- */
function Video(p: RecapProps & { viewers: number }) {
  const t = recapText[p.lang];
  const [state, setState] = useState<"idle" | "making" | "done" | "fail">("idle");
  const [pct, setPct] = useState(0);
  const [out, setOut] = useState<{ url: string; ext: string } | null>(null);
  const [supported, setSupported] = useState(true);
  const fontRef = useRef<HTMLSpanElement>(null);
  // Music: a mood composed to the video's beat, the guest's own file, or none
  const [mood, setMood] = useState<Mood | "own" | "none">("upbeat");
  const [own, setOwn] = useState<File | null>(null);
  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState<Mood | null>(null);
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => setSupported(!!videoType()), []);
  useEffect(() => () => stopRef.current?.(), []);
  const stopListen = useCallback(() => {
    stopRef.current?.();
    stopRef.current = null;
    setPlaying(null);
  }, []);
  const listen = useCallback(
    async (m: Mood) => {
      stopListen();
      setPlaying(m);
      try {
        const stop = await previewMood(m);
        stopRef.current = () => {
          stop();
        };
        setTimeout(() => setPlaying((x) => (x === m ? null : x)), 13000);
      } catch {
        setPlaying(null);
      }
    },
    [stopListen],
  );
  useEffect(() => () => {
    if (out) URL.revokeObjectURL(out.url);
  }, [out]);

  const make = useCallback(async () => {
    stopListen();
    setState("making");
    setMuted(false);
    setPct(0);
    try {
      const st = p.data.stats;
      const stats = st
        ? [
            { n: st.people, label: t.stats.people },
            { n: st.checkedIn, label: t.stats.checkedIn },
            { n: st.wishes, label: t.stats.wishes },
            { n: st.photos, label: t.stats.photos },
          ]
        : [];
      // nothing counted yet (e.g. the owner's preview): show how many moments the video holds
      if (!stats.some((x) => x.n > 0)) stats.splice(0, stats.length, { n: Math.min(p.data.photos.length, 16), label: t.stats.photos });
      const headFont = fontRef.current ? getComputedStyle(fontRef.current).fontFamily : "serif";
      const music: Music = mood === "none" ? { kind: "none" } : mood === "own" ? (own ? { kind: "file", file: own } : { kind: "none" }) : { kind: "mood", mood };
      const { blob, type, sound } = await makeRecapVideo(
        {
          photos: p.data.photos,
          wishes: p.data.wishes,
          kicker: t.kicker,
          title: t.title(p.host),
          date: p.date,
          stats,
          thanks: t.videoThanks,
          signature: p.host,
          live: t.live,
          colors: { paper: p.colors.paper, ink: p.colors.ink, accent: p.colors.accent, onAccent: p.colors.onAccent },
          headFont,
          style: p.style,
          music,
        },
        setPct,
      );
      setOut((old) => {
        if (old) URL.revokeObjectURL(old.url);
        return { url: URL.createObjectURL(blob), ext: type.includes("mp4") ? "mp4" : "webm" };
      });
      setMuted(music.kind !== "none" && !sound);
      setState("done");
    } catch {
      setState("fail");
    }
  }, [p, t, mood, own, stopListen]);

  return (
    <section className={`${s.card} ${s.video}`} aria-labelledby="rc-video">
      <span ref={fontRef} className={s.fontProbe} aria-hidden="true" />
      <h2 id="rc-video">{t.videoTitle}</h2>
      <p>{t.videoIntro}</p>
      {!supported || state === "fail" ? (
        <p role="alert">{t.videoFail}</p>
      ) : state === "making" ? (
        <>
          <progress max={100} value={pct} />
          <p aria-live="polite">
            {t.videoMaking(pct)} {t.videoKeep}
          </p>
        </>
      ) : null}
      {supported && state !== "making" && (
        <fieldset className={s.music}>
          <legend>{t.music}</legend>
          <div className={s.musicOpts}>
            {MOODS.map((m) => (
              <span key={m} className={s.musicOpt}>
                <label>
                  <input type="radio" name="rc-music" checked={mood === m} onChange={() => setMood(m)} />
                  {t.moods[m]}
                </label>
                <button type="button" className={s.musicPlay} onClick={() => (playing === m ? stopListen() : listen(m))} aria-label={`${playing === m ? t.musicStop : t.musicListen}: ${t.moods[m]}`}>
                  {playing === m ? "■" : "▶"}
                </button>
              </span>
            ))}
            <label className={s.musicOpt}>
              <input type="radio" name="rc-music" checked={mood === "own"} onChange={() => setMood("own")} />
              {t.musicOwn}
            </label>
            <label className={s.musicOpt}>
              <input type="radio" name="rc-music" checked={mood === "none"} onChange={() => setMood("none")} />
              {t.musicNone}
            </label>
          </div>
          {mood === "own" && (
            <label className={s.musicFile}>
              {t.musicPick}
              <input type="file" accept="audio/*" onChange={(e) => setOwn(e.target.files?.[0] ?? null)} />
            </label>
          )}
          <p className={s.musicHint}>{t.musicHint}</p>
        </fieldset>
      )}
      {state === "done" && muted && <p role="status">{t.videoMute}</p>}
      {state === "done" && out && <video className={s.videoOut} src={out.url} controls playsInline />}
      <div className={s.videoBtns}>
        {state === "done" && out && (
          <a className={s.btn} href={out.url} download={`recap-${p.host.replace(/\s+/g, "-")}.${out.ext}`}>
            {t.videoSave}
          </a>
        )}
        {supported && state !== "making" && (
          <button type="button" className={state === "done" ? s.btnGhost : s.btn} onClick={make}>
            {state === "done" ? t.videoAgain : t.videoMake}
          </button>
        )}
      </div>
    </section>
  );
}
