"use client";

/* Ceremony day page:
   1. Remind guests: a message with each guest's own link, to copy one by one or all at once.
   2. Meeting spots and map: a note for the day, a map picture with a pin per spot, the spots themselves.
   3. Who is where: what guests set on the invite, and where the owner is (shown to guests). */
import { ownerOfPath } from "@/lib/owner";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { SAFETY_POLL_MS, useLive } from "@/lib/live-client";
import { adminText } from "@/lib/admin-dict";
import { LEFT, MAX_SPOTS, newSpotId, WAY, type DayPlan, type Spot } from "@/lib/day";
import { locale, type Lang } from "@/lib/i18n";
import { loadBoard, saveDay, setMySpot, type Board } from "../../day-actions";
import { FileButton, sendPhoto, type Store } from "../content/Editor";
import g from "../../generator.module.css";
import s from "./day.module.css";
import { linkOrigin } from "@/lib/link-origin";


export type RemindGuest = { id: string; label: string; call: string; coming: boolean | null; token: string };

type Props = {
  lang: Lang;
  plan: DayPlan;
  path: string;
  guests: RemindGuest[] | null;
  window: { from: number; to: number } | null;
  store: Store;
};

export default function DayAdmin({ lang, plan, path, guests, window: w, store }: Props) {
  const t = adminText[lang].day;
  const fmt = new Intl.DateTimeFormat(locale(lang), { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  return (
    <>
      <header className={g.header}>
        <div>
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
        </div>
      </header>
      <main className={g.main}>
        {w && (
          <section className={`${g.section} ${g.warn}`}>
            <p>{t.when(fmt.format(w.from), fmt.format(w.to))}</p>
          </section>
        )}
        <Remind lang={lang} path={path} guests={guests} />
        <Plan lang={lang} initial={plan} store={store} owner={ownerOfPath(path)} />
        <BoardView lang={lang} plan={plan} />
      </main>
    </>
  );
}

/* ---------- 1. Remind guests ---------- */

function Remind({ lang, path, guests }: { lang: Lang; path: string; guests: RemindGuest[] | null }) {
  const t = adminText[lang].day;
  const [template, setTemplate] = useState(t.remindTemplate);
  const [who, setWho] = useState<"coming" | "all">("coming");
  const [copied, setCopied] = useState("");
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(linkOrigin()), []);

  const list = (guests ?? []).filter((x) => (who === "coming" ? x.coming === true : x.coming !== false));
  const msg = (x: RemindGuest) => template.replaceAll("{guest}", x.call).replaceAll("{link}", `${origin}${path}?to=${x.token}`);
  async function copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(""), 1800);
    } catch {}
  }

  return (
    <section className={g.section} aria-labelledby="h-remind">
      <h2 id="h-remind">{t.remindTitle}</h2>
      <p className={g.hint}>{t.remindHint}</p>
      <div className={g.btns} style={{ marginBottom: 10 }}>
        <button type="button" className={g.sm} onClick={() => setTemplate(t.remindTemplate)}>
          {t.useTomorrow}
        </button>
        <button type="button" className={g.sm} onClick={() => setTemplate(t.remindTemplateToday)}>
          {t.useToday}
        </button>
      </div>
      <textarea value={template} onChange={(e) => setTemplate(e.target.value)} rows={3} aria-label={t.remindTitle} style={{ minHeight: 90 }} />
      <div className={s.seg} role="radiogroup" aria-label={t.who}>
        <span>{t.who}:</span>
        <button type="button" role="radio" aria-checked={who === "coming"} onClick={() => setWho("coming")}>
          {t.whoComing}
        </button>
        <button type="button" role="radio" aria-checked={who === "all"} onClick={() => setWho("all")}>
          {t.whoAll}
        </button>
      </div>
      {guests === null ? null : list.length ? (
        <>
          <ul className={s.remind}>
            {list.map((x) => (
              <li key={x.id}>
                <span>{x.label}</span>
                <button type="button" className={g.sm} onClick={() => copy(msg(x), x.id)}>
                  {copied === x.id ? t.copied : t.copyOne}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => copy(list.map((x) => `${x.label}:\n${msg(x)}`).join("\n\n"), "all")}>
            {copied === "all" ? t.copied : t.copyAll(list.length)}
          </button>
        </>
      ) : (
        <p className={g.hint}>{t.noGuests}</p>
      )}
    </section>
  );
}

/* ---------- 2. Meeting spots and map ---------- */

function Plan({ lang, initial, store, owner }: { lang: Lang; initial: DayPlan; store: Store; owner: string }) {
  const t = adminText[lang].day;
  const te = adminText[lang].editor;
  const [plan, setPlan] = useState(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [placing, setPlacing] = useState<string | null>(null);
  const mapBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (placing) mapBox.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [placing]);
  const [note, setNote] = useState("");
  const [busy, start] = useTransition();
  const [uploading, setUploading] = useState(false);
  const dirty = JSON.stringify(plan) !== saved;

  const setSpot = (id: string, patch: Partial<Spot>) => setPlan((p) => ({ ...p, spots: p.spots.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  const move = (i: number, by: number) =>
    setPlan((p) => {
      const spots = [...p.spots];
      const j = i + by;
      if (j < 0 || j >= spots.length) return p;
      [spots[i], spots[j]] = [spots[j], spots[i]];
      return { ...p, spots };
    });

  function addSpot() {
    setPlan((p) => ({ ...p, spots: [...p.spots, { id: newSpotId(p.spots), name: "", note: "", mapUrl: "", x: null, y: null }] }));
  }

  function clickMap(e: React.MouseEvent<HTMLDivElement>) {
    if (!placing) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - r.left) / r.width) * 1000) / 10;
    const y = Math.round(((e.clientY - r.top) / r.height) * 1000) / 10;
    setSpot(placing, { x, y });
    setPlacing(null);
  }

  async function uploadMap(files: File[]) {
    if (!files[0]) return;
    setUploading(true);
    setNote("");
    try {
      const url = await sendPhoto(files[0], store, te, owner);
      setPlan((p) => ({ ...p, mapImage: url }));
    } catch (e) {
      setNote(e instanceof Error ? e.message : te.uploadFail);
    } finally {
      setUploading(false);
    }
  }

  function save() {
    setNote("");
    start(async () => {
      const clean = { ...plan, spots: plan.spots.filter((x) => x.name.trim()) };
      const r = await saveDay(clean);
      if (r.ok) {
        setPlan(r.plan);
        setSaved(JSON.stringify(r.plan));
        setNote(t.saved);
      } else setNote(t.saveFail);
    });
  }

  const placingSpot = plan.spots.find((x) => x.id === placing);

  return (
    <section className={g.section} aria-labelledby="h-plan">
      <h2 id="h-plan">{t.planTitle}</h2>
      <p className={g.hint}>{t.planHint}</p>
      <div className={s.form}>
        <label>
          {t.welcome}
          <input value={plan.welcome} onChange={(e) => setPlan((p) => ({ ...p, welcome: e.target.value.slice(0, 300) }))} placeholder={t.welcomePh} />
        </label>
        <div>
          <span className={s.lbl}>{t.map}</span>
          <p className={g.hint}>{t.mapHint}</p>
          <div className={g.btns}>
            {store !== "none" && <FileButton label={uploading ? te.uploading(1) : t.mapUpload} onFiles={uploadMap} />}
            {plan.mapImage && (
              <button type="button" className={g.sm} onClick={() => setPlan((p) => ({ ...p, mapImage: "" }))}>
                {t.mapRemove}
              </button>
            )}
          </div>
          {plan.mapImage && (
            <>
              <div ref={mapBox} className={s.map} onClick={clickMap} data-placing={!!placing}>
                {placingSpot && (
                  <p className={s.placing} role="status">
                    {t.placing(placingSpot.name || "…")}
                  </p>
                )}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={plan.mapImage} alt={t.map} />
                {plan.spots.map((x, i) =>
                  x.x !== null && x.y !== null ? (
                    <span key={x.id} className={s.pin} style={{ left: `${x.x}%`, top: `${x.y}%` }}>
                      <b>{i + 1}</b>
                    </span>
                  ) : null,
                )}
              </div>
            </>
          )}
        </div>
        <ol className={s.spots}>
          {plan.spots.map((x, i) => (
            <li key={x.id}>
              <span className={s.num}>{i + 1}</span>
              <div className={s.spotFields}>
                <label>
                  {t.spotName}
                  <input value={x.name} onChange={(e) => setSpot(x.id, { name: e.target.value.slice(0, 60) })} placeholder="Cổng chính" />
                </label>
                <label>
                  {t.spotNote}
                  <input value={x.note} onChange={(e) => setSpot(x.id, { note: e.target.value.slice(0, 200) })} />
                </label>
                <label>
                  {t.spotLink}
                  <input value={x.mapUrl} onChange={(e) => setSpot(x.id, { mapUrl: e.target.value.slice(0, 500) })} inputMode="url" placeholder="https://maps.app.goo.gl/…" />
                </label>
                <div className={g.btns}>
                  {plan.mapImage && (
                    <button type="button" className={g.sm} aria-pressed={placing === x.id} onClick={() => setPlacing(placing === x.id ? null : x.id)}>
                      {x.x !== null ? `${t.pinned} · ${t.pin}` : t.pin}
                    </button>
                  )}
                  {x.x !== null && (
                    <button type="button" className={g.sm} onClick={() => setSpot(x.id, { x: null, y: null })}>
                      {t.unpin}
                    </button>
                  )}
                  <button type="button" className={g.sm} onClick={() => move(i, -1)} disabled={i === 0} aria-label={t.up}>
                    ↑
                  </button>
                  <button type="button" className={g.sm} onClick={() => move(i, 1)} disabled={i === plan.spots.length - 1} aria-label={t.down}>
                    ↓
                  </button>
                  <button type="button" className={g.sm} onClick={() => setPlan((p) => ({ ...p, spots: p.spots.filter((y) => y.id !== x.id) }))}>
                    {t.removeSpot}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ol>
        <div className={g.btns}>
          <button type="button" onClick={addSpot} disabled={plan.spots.length >= MAX_SPOTS}>
            + {t.addSpot}
          </button>
          <button type="button" className={g.go} onClick={save} disabled={busy || !dirty}>
            {t.save}
          </button>
          {(note || dirty) && (
            <span role="status" className={g.hint} style={{ margin: 0, alignSelf: "center" }}>
              {note || t.unsaved}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---------- 3. Who is where ---------- */

function BoardView({ lang, plan }: { lang: Lang; plan: DayPlan }) {
  const t = adminText[lang].day;
  const [board, setBoard] = useState<Board | null>(null);
  const [busy, start] = useTransition();
  const now = useRef(Date.now());

  const tick = useCallback(() => {
    if (document.hidden) return;
    loadBoard().then((b) => {
      now.current = Date.now();
      if (b) setBoard(b);
    });
  }, []);
  const live = useLive("day", tick);
  useEffect(() => {
    tick();
  }, [tick]);
  useEffect(() => {
    const id = setInterval(tick, live ? SAFETY_POLL_MS : 15000);
    return () => clearInterval(id);
  }, [tick, live]);

  const name = (spot: string) => (spot === WAY ? t.way : spot === LEFT ? t.left : (plan.spots.find((x) => x.id === spot)?.name ?? spot));
  const groups = [...plan.spots.map((x) => x.id), WAY, LEFT].map((id) => ({ id, rows: (board?.rows ?? []).filter((r) => r.spot === id) })).filter((x) => x.rows.length);
  const mins = (iso: string) => Math.max(0, Math.floor((now.current - Date.parse(iso)) / 60000));

  function pick(spot: string) {
    start(async () => {
      const b = await setMySpot(board?.me === spot ? "" : spot);
      if (b) setBoard(b);
    });
  }

  return (
    <section className={g.section} aria-labelledby="h-board">
      <h2 id="h-board">{t.boardTitle}</h2>
      <p className={g.hint}>{t.boardHint}</p>
      <div className={s.me}>
        <span>
          {t.me}: <b>{board?.me ? name(board.me) : t.meNone}</b>
        </span>
        <div className={g.btns}>
          {[...plan.spots.map((x) => x.id), WAY, LEFT].map((id) => (
            <button key={id} type="button" className={g.sm} aria-pressed={board?.me === id} onClick={() => pick(id)} disabled={busy}>
              {name(id)}
            </button>
          ))}
        </div>
      </div>
      {groups.length ? (
        <ul className={s.board}>
          {groups.map((grp) => (
            <li key={grp.id}>
              <b>
                {name(grp.id)} · {grp.rows.length}
              </b>
              <span>{grp.rows.map((r) => `${r.who} (${t.ago(mins(r.at))})`).join(", ")}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={g.hint}>{t.nobody}</p>
      )}
    </section>
  );
}
