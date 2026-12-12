"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { PREFIXES, clean, guestNameEn, parseGuestLine, type Guest } from "@/lib/guest";
import { templateOptions, optionText } from "@/lib/templates-meta";
import { adminText } from "@/lib/admin-dict";
import { common, isLang, type Lang } from "@/lib/i18n";
import { createGuests, loadGuests, removeGuest, type GuestError, type GuestLink } from "./guest-actions";
import s from "./generator.module.css";
import GuestQr from "./GuestQr";

/* Old history (from before signed links) lives in localStorage. Only read to offer remaking signed links. */
type OldSaved = Guest & { t: number };
const KEY = "killiggrad.links";

const label = (g: { prefix: string; name: string }) => [g.prefix, g.name].filter(Boolean).join(" ");
const ROTATE = "__rotate";

function loadOld(): OldSaved[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    // Also reads old history entries shaped {p, n, t}
    return Array.isArray(v) ? v.map((x) => ({ prefix: x.prefix ?? x.p ?? "", name: x.name ?? x.n ?? "", template: x.template, lang: isLang(x.lang) ? x.lang : undefined, t: x.t ?? 0 })) : [];
  } catch {
    return [];
  }
}

type Props = { shareTemplate: string; shareTemplateEn: string; lang: Lang; problems: GuestError[] };

/** A stored guest as the Guest shape used by the rest of the page */
const asGuest = (g: GuestLink): Guest => ({ prefix: g.prefix, name: g.name, template: g.template || undefined, lang: isLang(g.lang) && g.lang !== "vi" ? g.lang : undefined });

export default function Generator({ shareTemplate, shareTemplateEn, lang, problems }: Props) {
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
  const [made, setMade] = useState<GuestLink | null>(null); // link just made in the one-guest form
  const [bulk, setBulk] = useState<GuestLink[]>([]);
  const [list, setList] = useState<GuestLink[] | null>(null); // guest list from the server
  const [old, setOld] = useState<OldSaved[]>([]);
  const [error, setError] = useState<GuestError | null>(null);
  const [toast, setToast] = useState("");
  const [canShare, setCanShare] = useState(false);
  const [qrFor, setQrFor] = useState<GuestLink | null>(null);
  const [busy, startBusy] = useTransition();

  useEffect(() => {
    setOrigin(location.origin);
    setOld(loadOld());
    setCanShare(typeof navigator.share === "function");
    loadGuests().then((r) => {
      if (r.ok) setList(r.guests);
      else {
        setList([]);
        setError(r.error);
      }
    });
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

  const linkFor = (g: GuestLink) => `${origin}/?to=${g.token}`;
  // English invites get the English message, which names the guest without the Vietnamese title
  const msgFor = (link: GuestLink, url = linkFor(link)) => {
    const g = asGuest(link);
    const en = g.lang === "en";
    const who = en ? guestNameEn(g) || label(g) : label(g);
    return (en ? shareTemplateEn : shareTemplate)
      .replaceAll("{guest}", who)
      .replaceAll("{call}", en ? who : g.prefix || g.name)
      .replaceAll("{link}", url);
  };

  const current = useMemo<Guest>(
    () => ({ prefix: clean(prefix), name: clean(name), template: tpl || undefined, lang: cardLang === "vi" ? undefined : cardLang }),
    [prefix, name, tpl, cardLang],
  );
  const hasCurrent = !!current.name;
  // Editing the form after making a link hides that link until the button is pressed again
  const madeMatches =
    !!made && (() => {
      const m = asGuest(made);
      return m.prefix === current.prefix && m.name === current.name && m.template === current.template && m.lang === current.lang;
    })();

  /** Store guests on the server and get signed links back */
  function create(items: Guest[], done: (made: GuestLink[]) => void) {
    setError(null);
    startBusy(async () => {
      const r = await createGuests(items);
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setList((l) => [...r.guests.slice().reverse(), ...(l ?? [])]);
      done(r.guests);
    });
  }

  function makeOne() {
    if (!hasCurrent) return;
    create([current], ([g]) => {
      setMade(g ?? null);
      setToast(t.madeOne);
    });
  }

  function remakeOld() {
    const items = old.map(({ prefix: p, name: n, template: tp, lang: l }) => ({ prefix: p, name: n, template: tp, lang: l }));
    create(items, (gs) => {
      setToast(t.remade(gs.length));
      setOld([]);
      try {
        localStorage.removeItem(KEY);
      } catch {}
    });
  }

  function drop(g: GuestLink) {
    if (!confirm(t.delConfirm(label(g)))) return;
    startBusy(async () => {
      const r = await removeGuest(g.id);
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setList((l) => (l ?? []).filter((x) => x.id !== g.id));
      setBulk((b) => b.filter((x) => x.id !== g.id));
      if (made?.id === g.id) setMade(null);
    });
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
    const items = bulkText
      .split("\n")
      .map(parseGuestLine)
      .filter((g) => g.name)
      .slice(0, 200)
      .map((g, i) => ({
        ...g,
        template: bulkTpl === ROTATE ? templateOptions[i % templateOptions.length].id : bulkTpl || undefined,
        lang: bulkLang === "vi" ? undefined : bulkLang,
      }));
    if (!items.length) {
      setToast(t.noNames);
      return;
    }
    create(items, (gs) => {
      setBulk(gs);
      setBulkText("");
      setToast(t.made(gs.length));
    });
  }

  const rows = (items: GuestLink[], withDelete = false) => (
    <table className={s.table}>
      <tbody>
        {items.map((g) => (
          <tr key={g.id}>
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
              {withDelete && (
                <button className={s.sm} type="button" disabled={busy} onClick={() => drop(g)} aria-label={t.delOf(label(g))}>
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
        {(problems.length > 0 || error) && (
          <div className={s.warn} role="alert">
            {[...new Set([...problems, ...(error ? [error] : [])])].map((code) => (
              <p key={code}>{t.errors[code]}</p>
            ))}
          </div>
        )}
        <section className={s.section} aria-labelledby="h-one">
          <h2 id="h-one">{t.one}</h2>
          <p className={s.hint}>{t.oneHint}</p>
          <form
            className={s.row}
            autoComplete="off"
            onSubmit={(e) => {
              e.preventDefault();
              makeOne();
            }}
          >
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
            <div className={`${s.btns} ${s.full}`}>
              <button className={s.go} type="submit" disabled={!hasCurrent || busy || madeMatches}>
                {busy ? t.making : madeMatches ? t.madeOne : t.make}
              </button>
            </div>
          </form>
          <datalist id="prefixes">
            {PREFIXES.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
          {made && madeMatches && (
            <div className={s.out}>
              <div className={s.linkbox}>{linkFor(made)}</div>
              <div className={s.msgbox}>{msgFor(made)}</div>
              <div className={s.btns}>
                <button className={s.go} type="button" onClick={() => copy(linkFor(made), t.copiedLink)}>
                  {t.copyLink}
                </button>
                <button type="button" onClick={() => copy(msgFor(made), t.copiedWithMsg)}>
                  {t.copyWithMsg}
                </button>
                {canShare && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.share({ title: adminText[asGuest(made).lang ?? "vi"].gen.shareTitle, text: msgFor(made, "").trim(), url: linkFor(made) });
                      } catch {}
                    }}
                  >
                    {t.share}
                  </button>
                )}
                <a className={s.b} href={linkFor(made)} target="_blank" rel="noopener noreferrer">
                  {t.preview}
                </a>
              </div>
              <GuestQr link={linkFor(made)} label={label(made)} lang={lang} cardLang={asGuest(made).lang ?? "vi"} />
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
            <button className={s.go} type="button" onClick={makeAll} disabled={busy}>
              {busy ? t.making : t.makeAll}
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
          {old.length > 0 && (
            <div className={s.old}>
              <p>{t.oldNote(old.length)}</p>
              <button type="button" className={s.sm} disabled={busy} onClick={remakeOld}>
                {t.remakeOld(old.length)}
              </button>
            </div>
          )}
          {list === null ? <p className={s.empty}>{t.loading}</p> : list.length === 0 ? <p className={s.empty}>{t.empty}</p> : rows(list, true)}
        </section>
      </main>
      {qrFor && (
        <>
          <div className={s.qrscrim} onClick={() => setQrFor(null)} />
          <div className={s.qrdlg} role="dialog" aria-modal="true" aria-labelledby="qr-h">
            <h2 id="qr-h">{t.qrOf(label(qrFor))}</h2>
            <GuestQr link={linkFor(qrFor)} label={label(qrFor)} size={220} lang={lang} cardLang={asGuest(qrFor).lang ?? "vi"} />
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
