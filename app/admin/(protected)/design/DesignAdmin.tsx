"use client";

/* Own HTML design page:
   1. Pick an .html file: the server cleans it (/admin/api/custom, op=check) and says what it removed and which images
      won't load (each can be replaced with an upload).
   2. Mark what changes per guest: the text standing where the guest's name goes, plus names, date, time and venue
      from Invite content found in the file (turned into {{fields}}).
   3. Preview with a sample guest: the draft is stored and shown through /frame?draft=1, so the preview runs under
      exactly the CSP and sandbox guests get. Then save and turn it on.
   Replacements are done on the browser's parsed copy of the already cleaned HTML; the server cleans it again on save. */
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { adminText } from "@/lib/admin-dict";
import { PHOTO_FIELDS, PLACEHOLDERS, usedPlaceholders, type FillValues, type PlaceholderKey } from "@/lib/custom-fill";
import type { Lang } from "@/lib/i18n";
import { FileButton, sendPhoto, type Store } from "../content/Editor";
import { designText } from "./text";
import g from "../../generator.module.css";
import s from "./design.module.css";

export type Candidate = { key: PlaceholderKey; texts: string[]; on: boolean };
type Saved = { html: string; enabled: boolean; scripts: boolean; name: string; updatedAt: string } | null;
type Report = { removed: Record<string, number>; externalImages: string[] };
type GalleryItem = { id: string; title: string; author: string; js: boolean; mine: boolean };
type MyShare = { id: string; title: string; status: "pending" | "approved" | "rejected"; js: boolean; jsApproved: boolean };
type JsScan = { ok: boolean; findings: { level: "block" | "warn"; code: string; where: string; line?: number }[] } | null;

/* ---------- Text replacement on parsed HTML (text nodes only: never inside tags, attributes or CSS) ---------- */
function parse(html: string) {
  return new DOMParser().parseFromString(html, "text/html");
}
function textNodes(doc: Document) {
  const out: Text[] = [];
  const w = doc.createTreeWalker(doc.documentElement, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement && ["STYLE", "SCRIPT"].includes(n.parentElement.tagName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let n = w.nextNode(); n; n = w.nextNode()) out.push(n as Text);
  return out;
}
const norm = (x: string) => x.normalize("NFC");
function countText(html: string, find: string) {
  const f = norm(find.trim());
  if (!f) return 0;
  return textNodes(parse(html)).reduce((n, t) => n + (norm(t.data).split(f).length - 1), 0);
}
/** Each place a text appears, with a few words around it, in document order */
function occurrences(html: string, find: string) {
  const f = norm(find.trim());
  const out: { before: string; after: string }[] = [];
  if (!f) return out;
  for (const t of textNodes(parse(html))) {
    const d = norm(t.data);
    for (let i = d.indexOf(f); i >= 0; i = d.indexOf(f, i + f.length)) {
      out.push({ before: d.slice(Math.max(0, i - 30), i).replace(/\s+/g, " "), after: d.slice(i + f.length, i + f.length + 30).replace(/\s+/g, " ") });
    }
  }
  return out;
}
/** Replace only the chosen occurrences (indexes as given by occurrences()) */
function replaceSome(html: string, find: string, repl: string, pick: Set<number>) {
  const f = norm(find.trim());
  const doc = parse(html);
  let k = 0;
  let n = 0;
  for (const t of textNodes(doc)) {
    const d = norm(t.data);
    if (!d.includes(f)) continue;
    const parts = d.split(f);
    let out = parts[0];
    for (let i = 1; i < parts.length; i++) {
      if (pick.has(k++)) {
        out += repl;
        n++;
      } else out += f;
      out += parts[i];
    }
    t.data = out;
  }
  return { html: "<!doctype html>\n" + doc.documentElement.outerHTML, n };
}
function replaceText(html: string, pairs: [string, string][]) {
  const doc = parse(html);
  let n = 0;
  const sorted = pairs.map(([a, b]) => [norm(a.trim()), b] as [string, string]).filter(([a]) => a).sort((a, b) => b[0].length - a[0].length);
  for (const t of textNodes(doc)) {
    let d = norm(t.data);
    for (const [a, b] of sorted) {
      const parts = d.split(a);
      if (parts.length > 1) {
        n += parts.length - 1;
        d = parts.join(b);
      }
    }
    if (d !== norm(t.data)) t.data = d;
  }
  return { html: "<!doctype html>\n" + doc.documentElement.outerHTML, n };
}
/** Images in the design: <img src> and CSS url(), without fonts, in-page refs, fields and tiny inline icons */
function imagesIn(html: string) {
  const out: string[] = [];
  const add = (raw: string) => {
    const v = raw.replace(/&amp;/g, "&");
    if (!v || v.startsWith("#") || v.startsWith("{{") || /fonts\.(gstatic|googleapis)\.com/.test(v)) return;
    if (/^data:/i.test(v) && (!/^data:image\//i.test(v) || v.length < 3000)) return;
    if (!out.includes(v)) out.push(v);
  };
  for (const m of html.matchAll(/<img\b[^>]*?\ssrc="([^"]*)"/gi)) add(m[1]);
  for (const m of html.matchAll(/url\((?:"([^"]+)"|&quot;(.+?)&quot;)\)/gi)) add(m[1] ?? m[2]);
  return out.slice(0, 60);
}
const BLOB = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i;
const imageLabel = (src: string, i: number, t: (typeof designText)["vi"]) =>
  /^data:/i.test(src) ? t.inlineImage(i + 1, Math.round((src.length * 3) / 4 / 1024)) : src.length > 70 ? src.slice(0, 40) + "…" + src.slice(-25) : src;

/** The words after "mời", "gửi", "Dear"... in the file (up to "đến", "tới", "dự"...): probably the sample guest */
function guessGuest(html: string) {
  const text = textNodes(parse(html)).map((t) => t.data).join("\n");
  const re = /(?:kính mời|thân mời|trân trọng mời|mời|kính gửi|thân gửi|gửi tới|gửi đến|dear)\s*[:,]?\s+((?:(?!đến\b|tới\b|dự\b|cùng\b|tham\b|về\b|đi\b)[^\s\n,.!?:;]+[^\S\n]?){1,3})/giu;
  for (const m of text.matchAll(re)) if (/\p{L}{2}/u.test(m[1])) return m[1].trim();
  return "";
}

export default function DesignAdmin(props: {
  lang: Lang;
  path: string;
  frame: string;
  saved: Saved;
  sample: FillValues;
  candidates: Candidate[];
  canStore: boolean;
  scriptsAllowed: boolean;
  store: Store;
  owner: string;
  me: string;
  gallery: GalleryItem[];
  mine: MyShare[];
}) {
  const { lang, saved } = props;
  const t = designText[lang];
  const router = useRouter();
  const [draft, setDraft] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [raw, setRaw] = useState(""); // the file as picked, to clean it again if the scripts choice changes
  const [scripts, setScripts] = useState(false);
  const [hasScripts, setHasScripts] = useState(false);
  const [scan, setScan] = useState<JsScan>(null);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [round, setRound] = useState(0); // a new file or "Keep editing" starts the steps below afresh
  const fileRef = useRef<HTMLInputElement>(null);

  async function call(body: object) {
    const r = await fetch("/admin/api/custom", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({ ok: false, error: "storeError" }));
    if (!j.ok) throw new Error(j.error || "storeError");
    return j;
  }
  const errText = (e: unknown) => t.errors[e instanceof Error ? e.message : ""] ?? t.errors.storeError;

  async function check(text: string, keep: boolean) {
    setBusy(t.reading);
    try {
      const j = await call({ op: "check", html: text, scripts: keep });
      setDraft(j.html);
      setScan(j.js ?? null);
      setScripts(j.scripts === true); // asked, allowed and passed the scan
      setReport({ removed: j.removed, externalImages: j.externalImages });
      setRound((r) => r + 1);
    } catch (e) {
      setMsg(errText(e));
    } finally {
      setBusy("");
    }
  }

  async function pick(file: File) {
    setMsg("");
    if (file.size > 4 * 1024 * 1024) return setMsg(t.errors.tooBig);
    const text = await file.text();
    if (!/<[a-z!]/i.test(text)) return setMsg(t.errors.notHtml);
    const js = /<script\b|\son[a-z]+\s*=/i.test(text);
    setRaw(text);
    setHasScripts(js);
    setScripts(js && props.scriptsAllowed);
    setName(file.name.replace(/\.html?$/i, ""));
    await check(text, js && props.scriptsAllowed);
  }

  async function save(enabled: boolean) {
    if (!draft) return;
    setBusy(t.saving);
    setMsg("");
    try {
      await call({ op: "save", html: draft, name, enabled, scripts });
      setDraft(null);
      setReport(null);
      setMsg(t.saved);
      router.refresh();
    } catch (e) {
      setMsg(errText(e));
    } finally {
      setBusy("");
    }
  }

  async function toggle(enabled: boolean) {
    setBusy(t.saving);
    try {
      await call({ op: "toggle", enabled });
      router.refresh();
    } catch (e) {
      setMsg(errText(e));
    } finally {
      setBusy("");
    }
  }

  async function remove() {
    if (!confirm(t.removeAsk)) return;
    setBusy(t.saving);
    try {
      await call({ op: "delete" });
      router.refresh();
    } catch (e) {
      setMsg(errText(e));
    } finally {
      setBusy("");
    }
  }

  const [sharing, setSharing] = useState(false);
  const [shareTitle, setShareTitle] = useState(saved?.name ?? "");
  const [shareAuthor, setShareAuthor] = useState(props.me);
  const [shareJs, setShareJs] = useState(false);

  async function share() {
    setBusy(t.saving);
    setMsg("");
    try {
      await call({ op: "share", title: shareTitle, author: shareAuthor, scripts: shareJs });
      setSharing(false);
      setMsg(t.shared);
      router.refresh();
    } catch (e) {
      setMsg(errText(e));
    } finally {
      setBusy("");
    }
  }
  async function unshare(id: string) {
    if (!confirm(t.unshareAsk)) return;
    setBusy(t.saving);
    try {
      await call({ op: "unshare", id });
      router.refresh();
    } catch (e) {
      setMsg(errText(e));
    } finally {
      setBusy("");
    }
  }
  async function use(item: GalleryItem) {
    setBusy(t.reading);
    setMsg("");
    try {
      const j = await call({ op: "use", id: item.id });
      setDraft(j.html);
      setName(j.title);
      setScripts(j.scripts === true);
      setRaw("");
      setHasScripts(false);
      setScan(null);
      setReport(null);
      setRound((r) => r + 1);
      setTimeout(() => document.getElementById("h-photos")?.scrollIntoView({ behavior: "smooth" }), 300);
    } catch (e) {
      setMsg(errText(e));
    } finally {
      setBusy("");
    }
  }

  const when = saved ? new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "vi-VN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(saved.updatedAt)) : "";

  return (
    <>
      <header className={g.header}>
        <div>
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
        </div>
      </header>
      <main className={g.main}>
        <section className={g.section} aria-labelledby="h-current">
          <h2 id="h-current">{t.current}</h2>
          {saved ? (
            <>
              <p className={s.status} data-on={saved.enabled ? "1" : "0"}>
                <span aria-hidden="true" /> {saved.enabled ? t.onLabel : t.offLabel}
              </p>
              <p className={g.hint}>
                {saved.name ? <b>{saved.name}</b> : null} {t.savedAt(when)}
              </p>
              <div className={g.btns}>
                <button type="button" onClick={() => toggle(!saved.enabled)} disabled={!!busy}>
                  {saved.enabled ? t.turnOff : t.turnOn}
                </button>
                <a className={g.b} href={props.frame} target="_blank" rel="noopener">
                  {t.view}
                </a>
                <button type="button" className={g.sm} onClick={() => { setDraft(saved.html); setName(saved.name); setScripts(saved.scripts); setRaw(""); setHasScripts(false); setScan(null); setReport(null); setRound((r) => r + 1); }} disabled={!!busy}>
                  {t.edit}
                </button>
                <button type="button" className={g.sm} onClick={remove} disabled={!!busy}>
                  {t.remove}
                </button>
                <button type="button" className={g.sm} onClick={() => setSharing((x) => !x)} disabled={!!busy} aria-expanded={sharing}>
                  {t.share}
                </button>
              </div>
              {sharing && (
                <div className={s.mode}>
                  <p className={g.hint}>{t.shareHint}</p>
                  <label className={s.field}>
                    <span>{t.shareTitle}</span>
                    <input value={shareTitle} onChange={(e) => setShareTitle(e.target.value)} maxLength={80} />
                  </label>
                  <label className={s.field}>
                    <span>{t.shareAuthor}</span>
                    <input value={shareAuthor} onChange={(e) => setShareAuthor(e.target.value)} maxLength={60} />
                  </label>
                  {saved.scripts && (
                    <label className={s.check}>
                      <input type="checkbox" checked={shareJs} onChange={(e) => setShareJs(e.target.checked)} />
                      <span>{t.shareJs}</span>
                    </label>
                  )}
                  <div className={g.btns} style={{ marginTop: 10 }}>
                    <button type="button" onClick={share} disabled={!!busy || !shareTitle.trim()}>
                      {t.shareSend}
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className={g.hint}>{t.none}</p>
          )}
        </section>

        {props.mine.length > 0 && (
          <section className={g.section} aria-labelledby="h-mine">
            <h2 id="h-mine">{t.mineTitle}</h2>
            <ul className={s.imgs}>
              {props.mine.map((m) => (
                <li key={m.id}>
                  <span>
                    <b>{m.title}</b> · {t.status[m.status]}
                    {m.js ? ` · ${m.jsApproved ? t.jsApprovedTag : t.jsPendingTag}` : ""}
                  </span>
                  <a className={g.b} href={`/frame?shared=${m.id}`} target="_blank" rel="noopener">
                    {t.preview}
                  </a>
                  <button type="button" className={g.sm} onClick={() => unshare(m.id)} disabled={!!busy}>
                    {t.unshare}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className={g.section} aria-labelledby="h-gallery">
          <h2 id="h-gallery">{t.galleryTitle}</h2>
          <p className={g.hint}>{t.galleryHint}</p>
          {props.gallery.length ? (
            <ul className={s.gallery}>
              {props.gallery.map((d) => (
                <li key={d.id}>
                  <iframe title={d.title} src={`/frame?shared=${d.id}`} sandbox={d.js ? "allow-scripts" : ""} loading="lazy" tabIndex={-1} />
                  <div>
                    <b>{d.title}</b>
                    <small>
                      {t.by(d.author)}
                      {d.js ? ` · ${t.withJs}` : ""}
                    </small>
                  </div>
                  <div className={g.btns}>
                    <button type="button" onClick={() => use(d)} disabled={!!busy || !props.canStore}>
                      {t.useIt}
                    </button>
                    <a className={g.b} href={`/frame?shared=${d.id}`} target="_blank" rel="noopener">
                      {t.preview}
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className={g.hint}>{t.galleryEmpty}</p>
          )}
        </section>

        <section className={g.section} aria-labelledby="h-pick">
          <h2 id="h-pick">{t.step1}</h2>
          <p className={g.hint}>{t.pickHint}</p>
          <div className={g.btns}>
            <button type="button" onClick={() => fileRef.current?.click()} disabled={!!busy || !props.canStore}>
              {t.pick}
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept=".html,.htm,text/html"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) pick(f);
            }}
          />
          {raw && hasScripts && (
            <div className={s.mode}>
              {props.scriptsAllowed ? (
                <label className={s.check}>
                  <input type="checkbox" checked={scripts} disabled={!!busy} onChange={(e) => { setScripts(e.target.checked); check(raw, e.target.checked); }} />
                  <span>
                    <b>{t.keepJs}</b>
                    <small>{t.keepJsHint}</small>
                  </span>
                </label>
              ) : (
                <p className={g.hint}>{t.jsFriends}</p>
              )}
              {scan && (
                <div className={s.scan} data-ok={scan.ok ? "1" : "0"}>
                  <p>
                    <b>{scan.ok ? t.scanOk : t.scanBlocked}</b>
                  </p>
                  {scan.findings.length > 0 && (
                    <ul className={s.list}>
                      {scan.findings.map((f, i) => (
                        <li key={i} data-level={f.level}>
                          {f.level === "block" ? "⛔ " : "⚠️ "}
                          {t.jsCodes[f.code] ?? f.code} <small>({f.where}{f.line ? `, ${t.line} ${f.line}` : ""})</small>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}
          {!props.canStore && <p className={g.warn}>{t.errors.noStore}</p>}
          {busy && <p className={g.hint}>{busy}</p>}
          {msg && <p className={s.msg} role="status">{msg}</p>}
          <p className={s.sec}>{t.security}</p>
        </section>

        {draft !== null && (
          <Work
            key={round}
            lang={lang}
            draft={draft}
            setDraft={setDraft}
            report={report}
            setReport={setReport}
            scripts={scripts}
            frame={props.frame}
            sample={props.sample}
            candidates={props.candidates}
            path={props.path}
            store={props.store}
            owner={props.owner}
            busy={!!busy}
            onSave={save}
          />
        )}
      </main>
    </>
  );
}

function Work(props: {
  lang: Lang;
  draft: string;
  setDraft: (h: string) => void;
  report: Report | null;
  setReport: (r: Report | null) => void;
  scripts: boolean;
  frame: string;
  sample: FillValues;
  candidates: Candidate[];
  path: string;
  store: Store;
  owner: string;
  busy: boolean;
  onSave: (enabled: boolean) => void;
}) {
  const { lang, draft, setDraft, report } = props;
  const t = designText[lang];
  const te = adminText[lang].editor;
  const [guestText, setGuestText] = useState(() => guessGuest(draft));
  const [guestAs, setGuestAs] = useState<PlaceholderKey>("khach");
  const [skip, setSkip] = useState<Set<number>>(new Set()); // occurrences the owner unticked
  const [ticks, setTicks] = useState<Record<string, boolean>>(() => Object.fromEntries(props.candidates.map((c) => [c.key, c.on])));
  const [note, setNote] = useState("");
  const [width, setWidth] = useState<"phone" | "desktop">("phone");
  const [copied, setCopied] = useState("");
  const [uploading, setUploading] = useState("");
  const [shown, setShown] = useState(0); // preview version: bumped once the server has the latest draft
  const [previewErr, setPreviewErr] = useState("");

  // Store the draft (debounced), then reload the preview from /frame?draft=1
  useEffect(() => {
    const id = setTimeout(async () => {
      try {
        const r = await fetch("/admin/api/custom", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op: "draft", html: draft, scripts: props.scripts }) });
        const j = await r.json().catch(() => ({ ok: false }));
        if (!j.ok) throw new Error(j.error || "storeError");
        setPreviewErr("");
        setShown((n) => n + 1);
      } catch (e) {
        setPreviewErr(t.errors[e instanceof Error ? e.message : ""] ?? t.errors.storeError);
      }
    }, 500);
    return () => clearTimeout(id);
  }, [draft, props.scripts, t]);
  const previewSrc = `${props.frame}${props.frame.includes("?") ? "&" : "?"}draft=1&v=${shown}`;

  const found = useMemo(
    () => props.candidates.map((c) => ({ ...c, hits: c.texts.map((x) => [x, countText(draft, x)] as [string, number]).filter(([, n]) => n > 0) })).filter((c) => c.hits.length),
    [draft, props.candidates],
  );
  const spots = useMemo(() => occurrences(draft, guestText), [draft, guestText]);
  const guestHits = spots.length - [...skip].filter((i) => i < spots.length).length;
  useEffect(() => setSkip(new Set()), [guestText]);
  const used = usedPlaceholders(draft);
  const label = (k: string) => PLACEHOLDERS.find((p) => p.key === k)?.[lang] ?? k;

  function applyGuest() {
    const r = replaceSome(draft, guestText, `{{${guestAs}}}`, new Set(spots.map((_, i) => i).filter((i) => !skip.has(i))));
    setSkip(new Set());
    setDraft(r.html);
    setNote(t.applied(r.n));
  }
  function applyFound() {
    const pairs = found.filter((c) => ticks[c.key]).flatMap((c) => c.hits.map(([x]) => [x, `{{${c.key}}}`] as [string, string]));
    const r = replaceText(draft, pairs);
    setDraft(r.html);
    setNote(t.applied(r.n));
  }
  const swap = (src: string, to: string) => setDraft(draft.split(src).join(to).split(src.replace(/&/g, "&amp;")).join(to));
  async function replaceImage(src: string, file: File) {
    setUploading(src);
    try {
      swap(src, await sendPhoto(file, props.store, te, props.owner));
      if (report) props.setReport({ ...report, externalImages: report.externalImages.filter((x) => x !== src) });
    } catch (e) {
      setNote(e instanceof Error ? e.message : te.uploadFail);
    } finally {
      setUploading("");
    }
  }
  async function copy(k: string) {
    try {
      await navigator.clipboard.writeText(`{{${k}}}`);
      setCopied(k);
      setTimeout(() => setCopied(""), 1500);
    } catch {}
  }

  const images = useMemo(() => imagesIn(draft), [draft]);
  const linked = usedPlaceholders(draft).filter((k) => k.startsWith("anh_"));
  const removed = report ? Object.entries(report.removed).filter(([k, n]) => n > 0 && t.removed[k]) : [];

  return (
    <>
      {report && (
        <section className={g.section} aria-labelledby="h-report">
          <h2 id="h-report">{t.report}</h2>
          {removed.length ? (
            <ul className={s.list}>
              {removed.map(([k, n]) => (
                <li key={k}>{t.removed[k](n)}</li>
              ))}
            </ul>
          ) : (
            <p className={g.hint}>{t.clean}</p>
          )}
        </section>
      )}

      <section className={g.section} aria-labelledby="h-photos">
        <h2 id="h-photos">{t.photos}</h2>
        <p className={g.hint}>{t.photosHint}</p>
        {images.length ? (
          <ul className={s.imgs}>
            {images.map((src, i) => {
              const loads = /^data:image\//i.test(src) || BLOB.test(src);
              return (
                <li key={src}>
                  <code title={src.slice(0, 300)}>
                    {loads ? "" : "⚠️ "}
                    {imageLabel(src, i, t)}
                  </code>
                  <select aria-label={t.linkPhoto} value="" onChange={(e) => e.target.value && swap(src, `{{${e.target.value}}}`)}>
                    <option value="">{t.linkPhoto}</option>
                    {PHOTO_FIELDS.map((p) => (
                      <option key={p.key} value={p.key}>
                        {p[lang]}
                      </option>
                    ))}
                  </select>
                  {uploading === src ? <span>{t.uploading}</span> : <FileButton label={t.replace} onFiles={(f) => replaceImage(src, f[0])} />}
                </li>
              );
            })}
          </ul>
        ) : linked.length ? null : (
          <p className={g.hint}>{t.noImages}</p>
        )}
        {linked.length > 0 && <p className={g.hint}>{t.linked}: {linked.map((k) => PHOTO_FIELDS.find((p) => p.key === k)?.[lang]).join(", ")}</p>}
        {report && report.externalImages.some((x) => !/^data:/i.test(x)) && <p className={g.hint}>⚠️ {t.external}</p>}
      </section>

      <section className={g.section} aria-labelledby="h-fields">
        <h2 id="h-fields">{t.step2}</h2>
        <label className={s.field}>
          <span>{t.guestText}</span>
          <input value={guestText} onChange={(e) => setGuestText(e.target.value)} maxLength={80} />
          <small>{guestText.trim() ? (spots.length ? t.found(spots.length) : t.notFound) : t.guestHint}</small>
        </label>
        {spots.length > 1 && (
          <ul className={s.spots}>
            {spots.slice(0, 40).map((o, i) => (
              <li key={i}>
                <label className={s.check}>
                  <input type="checkbox" checked={!skip.has(i)} onChange={(e) => { const n = new Set(skip); if (e.target.checked) n.delete(i); else n.add(i); setSkip(n); }} />
                  <span>…{o.before}<mark>{guestText.trim()}</mark>{o.after}…</span>
                </label>
              </li>
            ))}
          </ul>
        )}
        <div className={s.row}>
          <label className={s.field}>
            <span>{t.guestAs}</span>
            <select value={guestAs} onChange={(e) => setGuestAs(e.target.value as PlaceholderKey)}>
              {PLACEHOLDERS.filter((p) => p.key !== "qr").map((p) => (
                <option key={p.key} value={p.key}>
                  {`{{${p.key}}}`} · {p[lang]}
                </option>
              ))}
            </select>
          </label>
          <button type="button" onClick={applyGuest} disabled={!guestHits}>
            {t.apply}
          </button>
        </div>

        <p className={g.hint}>{found.length ? t.detected : t.nothingDetected}</p>
        {found.length > 0 && (
          <>
            <ul className={s.list}>
              {found.map((c) => (
                <li key={c.key}>
                  <label className={s.check}>
                    <input type="checkbox" checked={!!ticks[c.key]} onChange={(e) => setTicks({ ...ticks, [c.key]: e.target.checked })} />
                    <span>
                      {c.hits.map(([x, n]) => `“${x}” (${t.found(n)})`).join(", ")} → <code>{`{{${c.key}}}`}</code> <small>{label(c.key)}</small>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            <button type="button" onClick={applyFound} disabled={!found.some((c) => ticks[c.key])}>
              {t.apply}
            </button>
          </>
        )}
        {note && <p className={s.msg} role="status">{note}</p>}

        <details className={s.manual}>
          <summary>{t.manual}</summary>
          <ul className={s.chips}>
            {[...PLACEHOLDERS, ...PHOTO_FIELDS].map((p) => (
              <li key={p.key}>
                <button type="button" className={g.sm} onClick={() => copy(p.key)} title={t.copy}>
                  <code>{`{{${p.key}}}`}</code> {copied === p.key ? t.copied : p[lang]}
                </button>
              </li>
            ))}
          </ul>
        </details>
      </section>

      <section className={g.section} aria-labelledby="h-preview">
        <h2 id="h-preview">{t.step3}</h2>
        <p className={g.hint}>
          {t.used}: {used.length ? used.map((k) => `{{${k}}}`).join(" ") : t.noneUsed} · {t.sample}: {props.sample.khach}
        </p>
        <div className={s.seg} role="radiogroup">
          <button type="button" role="radio" aria-checked={width === "phone"} onClick={() => setWidth("phone")}>
            {t.phone}
          </button>
          <button type="button" role="radio" aria-checked={width === "desktop"} onClick={() => setWidth("desktop")}>
            {t.desktop}
          </button>
        </div>
        <div className={s.stage} data-w={width}>
          {shown > 0 ? (
            <iframe key={shown} title={t.step3} src={previewSrc} sandbox={`${props.scripts ? "allow-scripts " : ""}allow-popups allow-popups-to-escape-sandbox`} referrerPolicy="no-referrer" />
          ) : (
            <p className={g.hint}>{t.reading}</p>
          )}
        </div>
        {previewErr && <p className={g.warn}>{previewErr}</p>}
        <div className={g.btns} style={{ marginTop: 14 }}>
          <button type="button" onClick={() => props.onSave(true)} disabled={props.busy}>
            {t.saveOn}
          </button>
          <button type="button" className={g.sm} onClick={() => props.onSave(false)} disabled={props.busy}>
            {t.save}
          </button>
        </div>
      </section>
    </>
  );
}
