"use client";

/* Dialogs of the Send invites page: export one guest's card and QR code (and give them a new link),
   or export many guests at once. Images are made in the browser (./export.ts). */
import { useEffect, useState } from "react";
import { adminText } from "@/lib/admin-dict";
import type { Lang } from "@/lib/i18n";
import type { GuestLink } from "./guest-actions";
import { cardImage, download, encode, fullCard, qrCard, slug, toPdf, toZip, type Format, type Item, type Kind, type QrText } from "./export";
import s from "./generator.module.css";

export type Exp = {
  lang: Lang; // admin language
  host: string; // the sender, shown on QR cards
  label: (g: GuestLink) => string; // "anh Tuấn"
  who: (g: GuestLink) => string; // name as written on the guest's card (English cards drop the Vietnamese title)
  cardLang: (g: GuestLink) => Lang;
  link: (g: GuestLink) => string;
  og: (g: GuestLink, scale: number) => string;
  story: (g: GuestLink) => string; // 9:16 invitation image with a QR code (/og/story)
};

const qrText = (e: Exp, g: GuestLink): QrText => {
  const en = e.cardLang(g) === "en";
  return { to: e.who(g), from: e.host, toLabel: en ? "To" : "Thân gửi", fromLabel: en ? "From" : "Từ", scan: adminText[e.cardLang(g)].qr.scan };
};

const PREFIX: Record<Kind, string> = { story: "thiep-9x16", qr: "qr", card: "anh-xem-truoc", full: "thiep" };

/** Images for some guests, in order; PDF pages are JPEG to keep the file small */
async function makeItems(e: Exp, guests: GuestLink[], kinds: Kind[], format: Format, progress: (i: number, n: number) => void) {
  const items: Item[] = [];
  const n = guests.length * kinds.length;
  let i = 0;
  for (const g of guests) {
    for (const k of kinds) {
      progress(++i, n);
      const src =
        k === "qr" ? await qrCard(e.link(g), qrText(e, g)) : k === "full" ? await fullCard(e.link(g)) : await cardImage(k === "story" ? e.story(g) : e.og(g, 2));
      const { blob, w, h } = await encode(src, format === "pdf" ? "pdf-page" : format);
      items.push({ name: `${PREFIX[k]}-${slug(e.label(g))}.${format === "png" ? "png" : "jpg"}`, blob, w, h });
    }
  }
  return items;
}

async function save(items: Item[], format: Format, base: string) {
  if (format === "pdf") return download(await toPdf(items), `${base}.pdf`);
  if (items.length === 1) return download(items[0].blob, items[0].name);
  download(await toZip(items), `${base}.zip`);
}

function Formats({ onPick, busy }: { onPick: (f: Format) => void; busy: boolean }) {
  return (
    <span className={s.fmts}>
      {(["png", "jpg", "pdf"] as const).map((f) => (
        <button key={f} type="button" className={s.sm} disabled={busy} onClick={() => onPick(f)}>
          {f.toUpperCase()}
        </button>
      ))}
    </span>
  );
}

function useEsc(onClose: () => void) {
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => ev.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
}

export function GuestExport({ e, g, onClose, onRevoke, revoking }: { e: Exp; g: GuestLink; onClose: () => void; onRevoke: () => void; revoking: boolean }) {
  const t = adminText[e.lang].gen;
  const [qrSrc, setQrSrc] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  useEsc(onClose);

  useEffect(() => {
    let live = true;
    qrCard(e.link(g), qrText(e, g))
      .then((c) => live && setQrSrc(c.toDataURL("image/png")))
      .catch(() => live && setQrSrc(""));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.token]);

  async function go(kind: Kind, format: Format) {
    setBusy(true);
    setNote("");
    try {
      const items = await makeItems(e, [g], [kind], format, (i, n) => setNote(t.expMaking(i, n)));
      await save(items, format, `${PREFIX[kind]}-${slug(e.label(g))}`);
      setNote("");
    } catch (err) {
      console.error(err);
      setNote(t.expFail);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className={s.qrscrim} onClick={onClose} />
      <div className={`${s.qrdlg} ${s.expdlg}`} role="dialog" aria-modal="true" aria-labelledby="exp-h">
        <h2 id="exp-h">{t.expTitle(e.label(g))}</h2>
        <section className={`${s.expbox} ${s.expstory}`}>
          <div className={s.expstoryimg}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={e.story(g)} alt="" width={1080} height={1920} />
          </div>
          <div>
            <h3>{t.expStory}</h3>
            <p>{t.expStoryHint}</p>
            <Formats busy={busy} onPick={(f) => go("story", f)} />
          </div>
        </section>
        <section className={s.expbox}>
          <h3>{t.expFull}</h3>
          <p>{t.expFullHint}</p>
          <Formats busy={busy} onPick={(f) => go("full", f)} />
        </section>
        <div className={s.expgrid}>
          <section className={s.expbox}>
            <h3>{t.expQr}</h3>
            <div className={s.expimg}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {qrSrc && <img src={qrSrc} alt={adminText[e.lang].qr.alt(e.label(g))} width={1200} height={1500} />}
            </div>
            <p>{t.expQrHint}</p>
            <Formats busy={busy} onPick={(f) => go("qr", f)} />
          </section>
          <section className={s.expbox}>
            <h3>{t.expCard}</h3>
            <div className={s.expimg}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={e.og(g, 1)} alt="" width={1200} height={630} />
            </div>
            <p>{t.expCardHint}</p>
            <Formats busy={busy} onPick={(f) => go("card", f)} />
          </section>
        </div>
        <p className={s.expnote} role="status" aria-live="polite">
          {note}
        </p>
        <div className={s.exprevoke}>
          <p>{t.revokeHint}</p>
          <button type="button" className={s.sm} disabled={revoking || busy} onClick={onRevoke}>
            {t.revoke}
          </button>
        </div>
        <button type="button" onClick={onClose}>
          {t.close}
        </button>
      </div>
    </>
  );
}

export function BulkExport({ e, guests, onClose }: { e: Exp; guests: GuestLink[]; onClose: () => void }) {
  const t = adminText[e.lang].gen;
  const [what, setWhat] = useState<"story" | "full" | "card" | "qr" | "both">("story");
  const [format, setFormat] = useState<Format>("jpg");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  useEsc(() => !busy && onClose());

  async function go() {
    setBusy(true);
    try {
      const kinds: Kind[] = what === "both" ? ["full", "qr"] : [what];
      const items = await makeItems(e, guests, kinds, format, (i, n) => setNote(t.expMaking(i, n)));
      await save(items, format, `killiggrad-${what === "both" ? "thiep-qr" : PREFIX[what]}-${guests.length}`);
      setNote(t.expDone(format === "pdf" ? 1 : items.length));
    } catch (err) {
      console.error(err);
      setNote(t.expFail);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className={s.qrscrim} onClick={() => !busy && onClose()} />
      <div className={s.qrdlg} role="dialog" aria-modal="true" aria-labelledby="bulk-h">
        <h2 id="bulk-h">{t.bulkTitle(guests.length)}</h2>
        <fieldset className={s.expset} disabled={busy}>
          <legend>{t.bulkWhat}</legend>
          {(
            [
              ["story", t.bulkStory],
              ["full", t.bulkFull],
              ["qr", t.bulkQr],
              ["both", t.bulkBoth],
              ["card", t.bulkCard],
            ] as const
          ).map(([v, text]) => (
            <label key={v}>
              <input type="radio" name="bulk-what" checked={what === v} onChange={() => setWhat(v)} /> {text}
            </label>
          ))}
        </fieldset>
        <fieldset className={s.expset} disabled={busy}>
          <legend>{t.bulkFormat}</legend>
          {(["pdf", "png", "jpg"] as const).map((f) => (
            <label key={f}>
              <input type="radio" name="bulk-fmt" checked={format === f} onChange={() => setFormat(f)} /> {f.toUpperCase()}
            </label>
          ))}
        </fieldset>
        <p className={s.hint}>{t.bulkPdfNote}</p>
        <p className={s.expnote} role="status" aria-live="polite">
          {note}
        </p>
        <button type="button" className={s.go} disabled={busy || !guests.length} onClick={go}>
          {busy ? note || t.making : t.bulkGo}
        </button>
        <button type="button" disabled={busy} onClick={onClose}>
          {t.close}
        </button>
      </div>
    </>
  );
}
