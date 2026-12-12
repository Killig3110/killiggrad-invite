"use client";

/* Ceremony day, for guests with a signed link. During the check-in window (lib/checkin.ts) the invite shows a banner
   and a "Today" pill that open a sheet with four tabs:
   - Check in: send a photo (with a caption, optionally to the shared photo wall)
   - Meeting spots: the venue map with pins, "I'm here" / "On my way", who is where, where the owner is
   - Photo wall: shared photos the owner approved
   - Chat: private messages with the owner
   The owner, logged in, sees it any time with a "preview" note, to try it before the day. */
import { useEffect, useRef, useState, useTransition } from "react";
import { common, type Lang } from "@/lib/i18n";
import type { CheckinError } from "@/lib/checkin";
import { LEFT, WAY, type DayPlan, type Spot } from "@/lib/day";
import { loadDay, setMySpot, type DayLive } from "./day-actions";
import ChatPart from "./ChatPart";
import s from "./reply.module.css";
import d from "./day.module.css";

type Tab = "checkin" | "spots" | "wall" | "chat";
type Props = {
  token: string;
  site: string;
  lang: Lang;
  /** The graduate's short name */
  owner: string;
  plan: DayPlan;
  /** The owner looking at their own invite before the day */
  preview: boolean;
  /** Check-in photos this guest already sent; null = photos can't be stored */
  photos: number | null;
};

const POLL_MS = 20000;

/** Shrink a photo to at most 1600px and re-encode it as JPEG (this also strips EXIF data such as GPS) */
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return new Promise((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error("toBlob"))), "image/jpeg", 0.85));
}

export default function DayHub({ token, site, lang, owner, plan, preview, photos }: Props) {
  const t = common[lang].day;
  const [open, setOpen] = useState(false);
  const [banner, setBanner] = useState(false);
  const [tab, setTab] = useState<Tab>(photos !== null ? "checkin" : "spots");
  const [live, setLive] = useState<DayLive | null>(null);
  const key = "kg.day." + token.slice(-12);

  // Show the banner once per tab until the guest opens or hides it
  useEffect(() => {
    try {
      if (!sessionStorage.getItem(key)) setBanner(true);
    } catch {
      setBanner(true);
    }
  }, [key]);
  const hideBanner = () => {
    setBanner(false);
    try {
      sessionStorage.setItem(key, "1");
    } catch {}
  };

  useEffect(() => {
    if (!open) return;
    let stop = false;
    const tick = async () => {
      if (document.hidden) return;
      const r = await loadDay(token, site).catch(() => null);
      if (!stop && r?.ok) setLive(r.live);
    };
    tick();
    const id = setInterval(tick, POLL_MS);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      stop = true;
      clearInterval(id);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, token, site]);

  function show(next?: Tab) {
    hideBanner();
    if (next) setTab(next);
    setOpen(true);
  }

  const tabs: { id: Tab; label: string }[] = [
    ...(photos !== null ? [{ id: "checkin" as const, label: t.checkinTitle }] : []),
    { id: "spots", label: t.spotsTitle },
    { id: "wall", label: t.wallTab },
    { id: "chat", label: common[lang].chat.tab },
  ];

  return (
    <>
      <button type="button" className={s.pill} aria-expanded={open} aria-controls="day-sheet" onClick={() => show()}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z" />
        </svg>
        <span className={s.label}>{t.open}</span>
      </button>
      {banner && !open && (
        <div className={d.banner} role="region" aria-label={t.heading}>
          <div>
            <b>{t.bannerToday(owner)}</b>
            <small>{preview ? t.bannerPreview : t.bannerSub}</small>
          </div>
          <button type="button" className={d.bOpen} onClick={() => show()}>
            {t.openFull}
          </button>
          <button type="button" className={d.bX} onClick={hideBanner} aria-label={t.dismiss}>
            ×
          </button>
        </div>
      )}
      {open && (
        <>
          <div className={s.scrim} onClick={() => setOpen(false)} />
          <div className={s.sheet} id="day-sheet" role="dialog" aria-modal="true" aria-labelledby="day-h">
            <div className={s.top}>
              <h2 id="day-h">{t.bannerToday(owner)}</h2>
              <button type="button" className={s.x} onClick={() => setOpen(false)} aria-label={t.close}>
                ×
              </button>
            </div>
            {preview && <p className={d.preview}>{t.bannerPreview}</p>}
            {plan.welcome && <p className={s.hint} style={{ marginTop: 8, fontSize: 14, color: "#2a211b" }}>{plan.welcome}</p>}
            <div className={d.tabs} role="tablist">
              {tabs.map((x) => (
                <button key={x.id} type="button" role="tab" aria-selected={tab === x.id} onClick={() => setTab(x.id)}>
                  {x.label}
                </button>
              ))}
            </div>
            {tab === "checkin" && photos !== null && <CheckinPart token={token} site={site} lang={lang} owner={owner} count={photos} onSent={() => loadDay(token, site).then((r) => r.ok && setLive(r.live))} />}
            {tab === "spots" && <SpotsView lang={lang} owner={owner} plan={plan} live={live} onPick={(spot) => setMySpot(token, site, spot)} onLive={setLive} />}
            {tab === "wall" && <Wall lang={lang} live={live} token={token} site={site} />}
            {tab === "chat" && <ChatPart token={token} site={site} lang={lang} owner={owner} />}
          </div>
        </>
      )}
    </>
  );
}

/* ---------- Check in ---------- */

function CheckinPart({ token, site, lang, owner, count, onSent }: { token: string; site: string; lang: Lang; owner: string; count: number; onSent: () => void }) {
  const t = common[lang].reply;
  const td = common[lang].day;
  const input = useRef<HTMLInputElement>(null);
  const [sent, setSent] = useState(count);
  const [caption, setCaption] = useState("");
  const [share, setShare] = useState(true);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setNote("");
    try {
      let photo: Blob;
      try {
        photo = await shrink(file);
      } catch {
        setNote(t.checkinErrors.badPhoto);
        return;
      }
      const form = new FormData();
      form.set("to", token);
      form.set("u", site);
      form.set("caption", caption);
      form.set("share", share ? "1" : "0");
      form.set("photo", photo, "checkin.jpg");
      const res = await fetch("/api/checkin", { method: "POST", body: form });
      const r = (await res.json().catch(() => ({ ok: false, error: "failed" }))) as { ok: boolean; error?: CheckinError };
      if (r.ok) {
        setSent((n) => n + 1);
        setNote(t.uploaded);
        setCaption("");
        onSent();
      } else setNote(t.checkinErrors[r.error ?? "failed"] ?? t.checkinErrors.failed);
    } catch {
      setNote(t.checkinErrors.failed);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <section aria-labelledby="checkin-h">
      <h3 id="checkin-h">{t.checkin}</h3>
      <p className={s.hint}>{td.checkinIntro(owner)}</p>
      <label className={d.field}>
        {td.caption}
        <input value={caption} onChange={(e) => setCaption(e.target.value.slice(0, 140))} placeholder={td.captionPh} maxLength={140} />
      </label>
      <label className={d.check}>
        <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} />
        <span>
          {td.share}
          <br />
          <small className={s.hint}>{td.shareHint(owner)}</small>
        </span>
      </label>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
      <button type="button" className={s.main} onClick={() => input.current?.click()} disabled={busy}>
        {busy ? t.uploading : t.takePhoto}
      </button>
      {note ? (
        <p className={s.note} role="status">
          {note}
        </p>
      ) : (
        sent > 0 && <p className={s.hint}>{t.photoCount(sent)}</p>
      )}
    </section>
  );
}

/* ---------- Meeting spots ---------- */

/** The map with pins and the list of spots. Without onPick it is read-only (shown before the day in the Reply sheet). */
export function SpotsView({
  lang,
  owner,
  plan,
  live,
  onPick,
  onLive,
}: {
  lang: Lang;
  owner: string;
  plan: DayPlan;
  live: DayLive | null;
  onPick?: (spot: string) => Promise<{ ok: true; live: DayLive } | { ok: false }>;
  onLive?: (l: DayLive) => void;
}) {
  const t = common[lang].day;
  const [busy, start] = useTransition();
  const [note, setNote] = useState("");
  const mine = live?.mine ?? "";
  const nameOf = (id: string) => plan.spots.find((x) => x.id === id)?.name ?? "";

  function pick(spot: string) {
    if (!onPick) return;
    setNote("");
    start(async () => {
      const r = await onPick(mine === spot ? "" : spot).catch(() => ({ ok: false as const }));
      if (r.ok) onLive?.(r.live);
      else setNote(t.failed);
    });
  }
  const people = (id: string) => live?.at[id] ?? [];
  const placed = plan.spots.filter((x) => x.x !== null && x.y !== null);

  return (
    <section aria-labelledby="spots-h">
      <h3 id="spots-h">{t.spotsTitle}</h3>
      {live?.ownerSpot && (
        <p className={d.owner}>{live.ownerSpot === WAY ? t.ownerWay(owner) : t.ownerAt(owner, nameOf(live.ownerSpot))}</p>
      )}
      {onPick && (
        <>
          <p className={s.hint}>{t.whereHint}</p>
          <div className={d.status}>
            <button type="button" aria-pressed={mine === WAY} onClick={() => pick(WAY)} disabled={busy}>
              {t.way}
              {people(WAY).length > 0 && ` · ${t.peopleAt(people(WAY).length)}`}
            </button>
            <button type="button" aria-pressed={mine === LEFT} onClick={() => pick(LEFT)} disabled={busy}>
              {t.left}
            </button>
          </div>
        </>
      )}
      {plan.mapImage && (
        <div className={d.map}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={plan.mapImage} alt={t.spotsTitle} />
          {placed.map((x) => (
            <a key={x.id} href={`#spot-${x.id}`} className={d.pin} style={{ left: `${x.x}%`, top: `${x.y}%` }} data-on={mine === x.id} aria-label={x.name}>
              <span>{plan.spots.indexOf(x) + 1}</span>
            </a>
          ))}
        </div>
      )}
      {plan.spots.length ? (
        <ol className={d.spots}>
          {plan.spots.map((x, i) => (
            <SpotCard key={x.id} spot={x} n={i + 1} lang={lang} on={mine === x.id} people={people(x.id)} busy={busy} onPick={onPick ? () => pick(x.id) : undefined} />
          ))}
        </ol>
      ) : (
        <p className={s.hint}>{t.noSpots}</p>
      )}
      {note && (
        <p className={s.note} role="status">
          {note}
        </p>
      )}
    </section>
  );
}

function SpotCard({ spot, n, lang, on, people, busy, onPick }: { spot: Spot; n: number; lang: Lang; on: boolean; people: string[]; busy: boolean; onPick?: () => void }) {
  const t = common[lang].day;
  return (
    <li className={d.spot} id={`spot-${spot.id}`} data-on={on}>
      <h4>
        <span className={d.num}>{n}</span>
        {spot.name}
      </h4>
      {spot.note && <p>{spot.note}</p>}
      {people.length > 0 && (
        <p className={d.who}>
          {t.peopleAt(people.length)}: {people.join(", ")}
        </p>
      )}
      <div className={d.row}>
        {onPick && (
          <button type="button" aria-pressed={on} onClick={onPick} disabled={busy}>
            {on ? t.here : t.imAt}
          </button>
        )}
        {spot.mapUrl && (
          <a href={spot.mapUrl} target="_blank" rel="noopener noreferrer">
            {t.directions}
          </a>
        )}
      </div>
    </li>
  );
}

/* ---------- Photo wall ---------- */

function Wall({ lang, live, token, site }: { lang: Lang; live: DayLive | null; token: string; site: string }) {
  const t = common[lang].day;
  const q = new URLSearchParams({ to: token, u: site }).toString();
  return (
    <section aria-labelledby="wall-h">
      <h3 id="wall-h">{t.wallTitle}</h3>
      {live?.wall.length ? (
        <ul className={d.wall}>
          {live.wall.map((p) => (
            <li key={p.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/photo/${p.id}?${q}`} alt={p.caption || p.who} loading="lazy" />
              {p.caption && <p>{p.caption}</p>}
              <span>{p.who}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={s.hint}>{t.wallEmpty}</p>
      )}
    </section>
  );
}
