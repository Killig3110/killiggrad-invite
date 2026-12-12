"use client";

import { useEffect, useMemo, useState } from "react";
import { PREFIXES, clean, encodeGuest, guestNameEn, parseGuestLine, type Guest } from "@/lib/guest";
import { templateOptions, optionText } from "@/lib/templates-meta";
import { adminText } from "@/lib/admin-dict";
import { common, isLang, type Lang } from "@/lib/i18n";
import s from "./generator.module.css";
import GuestQr from "./GuestQr";

type Saved = Guest & { t: number };
const KEY = "killiggrad.links";

const label = (g: Guest) => [g.prefix, g.name].filter(Boolean).join(" ");
const ROTATE = "__rotate";

function loadHist(): Saved[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    // Also reads old history entries shaped {p, n, t}
    return Array.isArray(v) ? v.map((x) => ({ prefix: x.prefix ?? x.p ?? "", name: x.name ?? x.n ?? "", template: x.template, lang: isLang(x.lang) ? x.lang : undefined, t: x.t ?? 0 })) : [];
  } catch {
    return [];
  }
}

export default function Generator({ shareTemplate, shareTemplateEn, lang }: { shareTemplate: string; shareTemplateEn: string; lang: Lang }) {
  const t = adminText[lang].gen;
  const tplName = (id?: string) => {
    const o = templateOptions.find((x) => x.id === id);
    return o ? optionText(o, lang).label : t.default;
  };
  const [origin, setOrigin] = useState("");
  const [prefix, setPrefix] = useState("");
  const [name, setName] = useState("");
  const [tpl, setTpl] = useState(""); // "" = default template
  const [cardLang, setCardLang] = useState<Lang>("vi");
  const [bulkLang, setBulkLang] = useState<Lang>("vi");
  const [bulkTpl, setBulkTpl] = useState(ROTATE);
  const [bulkText, setBulkText] = useState("");
  const [bulk, setBulk] = useState<Guest[]>([]);
  const [hist, setHist] = useState<Saved[]>([]);
  const [toast, setToast] = useState("");
  const [canShare, setCanShare] = useState(false);
  const [qrFor, setQrFor] = useState<Guest | null>(null);

  useEffect(() => {
    setOrigin(location.origin);
    setHist(loadHist());
    setCanShare(typeof navigator.share === "function");
  }, []);

  useEffect(() => {
    if (!qrFor) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setQrFor(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [qrFor]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 1600);
    return () => clearTimeout(id);
  }, [toast]);

  const linkFor = (g: Guest) => `${origin}/?to=${encodeGuest(g.prefix, g.name, g.template, g.lang)}`;
  // English invites get the English message, which names the guest without the Vietnamese title
  const msgFor = (g: Guest, link = linkFor(g)) => {
    const en = g.lang === "en";
    const who = en ? guestNameEn(g) || label(g) : label(g);
    return (en ? shareTemplateEn : shareTemplate)
      .replaceAll("{guest}", who)
      .replaceAll("{call}", en ? who : g.prefix || g.name)
      .replaceAll("{link}", link);
  };

  const current = useMemo<Guest>(
    () => ({ prefix: clean(prefix), name: clean(name), template: tpl || undefined, lang: cardLang === "vi" ? undefined : cardLang }),
    [prefix, name, tpl, cardLang],
  );
  const hasCurrent = !!current.name;

  function saveHist(next: Saved[]) {
    const trimmed = next.slice(0, 100);
    setHist(trimmed);
    try {
      localStorage.setItem(KEY, JSON.stringify(trimmed));
    } catch {}
  }
  function remember(list: Guest[]) {
    const rest = hist.filter((h) => !list.some((g) => g.prefix === h.prefix && g.name === h.name && g.template === h.template && g.lang === h.lang));
    saveHist([...list.map((g) => ({ ...g, t: Date.now() })).reverse(), ...rest]);
  }

  async function copy(text: string, done = t.copied) {
    try {
      await navigator.clipboard.writeText(text);
      setToast(done);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch {}
      ta.remove();
      setToast(ok ? done : t.copyFailed);
    }
  }

  function makeAll() {
    const list = bulkText
      .split("\n")
      .map(parseGuestLine)
      .filter((g) => g.name)
      .map((g, i) => ({
        ...g,
        template: bulkTpl === ROTATE ? templateOptions[i % templateOptions.length].id : bulkTpl || undefined,
        lang: bulkLang === "vi" ? undefined : bulkLang,
      }));
    setBulk(list);
    if (list.length) remember(list);
    setToast(list.length ? t.made(list.length) : t.noNames);
  }

  const rows = (list: Guest[], onDelete?: (i: number) => void) => (
    <table className={s.table}>
      <tbody>
        {list.map((g, i) => (
          <tr key={`${label(g)}-${i}`}>
            <td className={s.n}>
              {label(g)}
              <small className={s.tpl}>
                {tplName(g.template)}
                {g.lang === "en" ? " · EN" : ""}
              </small>
            </td>
            <td className={s.l}>{linkFor(g)}</td>
            <td className={s.a}>
              <button className={s.sm} type="button" onClick={() => copy(msgFor(g), t.copiedWithMsg)}>
                {t.copy}
              </button>
              <button className={s.sm} type="button" onClick={() => setQrFor(g)} aria-label={t.qrOf(label(g))}>
                QR
              </button>
              {onDelete && (
                <button className={s.sm} type="button" onClick={() => onDelete(i)} aria-label={t.delOf(label(g))}>
                  {t.del}
                </button>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <>
      <header className={s.header}>
        <div>
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
        </div>
      </header>

      <main className={s.main}>
        <section className={s.section} aria-labelledby="h-one">
          <h2 id="h-one">{t.one}</h2>
          <p className={s.hint}>{t.oneHint}</p>
          <form className={s.row} autoComplete="off" onSubmit={(e) => e.preventDefault()}>
            <label>
              {t.prefix}
              <input list="prefixes" placeholder="anh" value={prefix} onChange={(e) => setPrefix(e.target.value)} />
            </label>
            <label>
              {t.name}
              <input placeholder="Tuấn" maxLength={60} autoFocus value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label>
              {t.template}
              <select value={tpl} onChange={(e) => setTpl(e.target.value)}>
                <option value="">{t.default}</option>
                {templateOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {optionText(o, lang).label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t.lang}
              <LangSelect value={cardLang} onChange={setCardLang} />
            </label>
            <p className={`${s.hint} ${s.full}`}>{t.langNote}</p>
          </form>
          <datalist id="prefixes">
            {PREFIXES.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
          {hasCurrent && (
            <div className={s.out}>
              <div className={s.linkbox}>{linkFor(current)}</div>
              <div className={s.msgbox}>{msgFor(current)}</div>
              <div className={s.btns}>
                <button className={s.go} type="button" onClick={() => { copy(linkFor(current), t.copiedLink); remember([current]); }}>
                  {t.copyLink}
                </button>
                <button type="button" onClick={() => { copy(msgFor(current), t.copiedWithMsg); remember([current]); }}>
                  {t.copyWithMsg}
                </button>
                {canShare && (
                  <button
                    type="button"
                    onClick={async () => {
                      remember([current]);
                      try {
                        await navigator.share({ title: adminText[current.lang ?? "vi"].gen.shareTitle, text: msgFor(current, "").trim(), url: linkFor(current) });
                      } catch {}
                    }}
                  >
                    {t.share}
                  </button>
                )}
                <a className={s.b} href={linkFor(current)} target="_blank" rel="noopener noreferrer" onClick={() => remember([current])}>
                  {t.preview}
                </a>
              </div>
              <GuestQr link={linkFor(current)} label={label(current)} lang={lang} cardLang={current.lang ?? "vi"} />
            </div>
          )}
        </section>

        <section className={s.section} aria-labelledby="h-many">
          <h2 id="h-many">{t.many}</h2>
          <p className={s.hint}>{t.manyHint}</p>
          <label className={s.inline}>
            {t.template}
            <select value={bulkTpl} onChange={(e) => setBulkTpl(e.target.value)}>
              <option value={ROTATE}>{t.rotate}</option>
              <option value="">{t.default}</option>
              {templateOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  {optionText(o, lang).label}
                </option>
              ))}
            </select>
          </label>
          <label className={s.inline}>
            {t.lang}
            <LangSelect value={bulkLang} onChange={setBulkLang} />
          </label>
          <textarea placeholder={"anh Tuấn\nchị Lan\nMinh Thư"} value={bulkText} onChange={(e) => setBulkText(e.target.value)} />
          <div className={s.btns} style={{ marginTop: 10 }}>
            <button className={s.go} type="button" onClick={makeAll}>
              {t.makeAll}
            </button>
            {bulk.length > 0 && (
              <button type="button" onClick={() => copy(bulk.map((g) => `${label(g)}: ${linkFor(g)}`).join("\n"), t.copiedAll(bulk.length))}>
                {t.copyAll}
              </button>
            )}
          </div>
          {bulk.length > 0 && rows(bulk)}
        </section>

        <section className={s.section} aria-labelledby="h-hist">
          <h2 id="h-hist">{t.recent}</h2>
          <p className={s.hint}>{t.recentHint}</p>
          {hist.length === 0 ? (
            <p className={s.empty}>{t.empty}</p>
          ) : (
            <>
              {rows(hist, (i) => saveHist(hist.filter((_, j) => j !== i)))}
              <div className={s.btns} style={{ marginTop: 10 }}>
                <button type="button" className={s.sm} onClick={() => saveHist([])}>
                  {t.clear}
                </button>
              </div>
            </>
          )}
        </section>
      </main>
      {qrFor && (
        <>
          <div className={s.qrscrim} onClick={() => setQrFor(null)} />
          <div className={s.qrdlg} role="dialog" aria-modal="true" aria-labelledby="qr-h">
            <h2 id="qr-h">{t.qrOf(label(qrFor))}</h2>
            <GuestQr link={linkFor(qrFor)} label={label(qrFor)} size={220} lang={lang} cardLang={qrFor.lang ?? "vi"} />
            <button type="button" onClick={() => setQrFor(null)}>
              {t.close}
            </button>
          </div>
        </>
      )}
      <div className={`${s.toast} ${toast ? s.on : ""}`} role="status" aria-live="polite">
        {toast}
      </div>
    </>
  );
}

/** Language of a guest's invite: Vietnamese or English, each named in its own language */
function LangSelect({ value, onChange }: { value: Lang; onChange: (l: Lang) => void }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value === "en" ? "en" : "vi")}>
      <option value="vi">{common.vi.langName}</option>
      <option value="en">{common.en.langName}</option>
    </select>
  );
}
