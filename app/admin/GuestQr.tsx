"use client";

/* QR code for one guest's link: shown on the page and downloadable as a PNG to print on a paper card.
   The download has a large QR code, the guest's name and a "scan to open" line. Generated entirely in the browser. */
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import s from "./generator.module.css";
import { adminText } from "@/lib/admin-dict";
import type { Lang } from "@/lib/i18n";

const QR_OPTS = { errorCorrectionLevel: "M" as const, color: { dark: "#000000", light: "#ffffff" } };

/** "chị Ngọc Ánh" -> "chi-ngoc-anh" for the file name */
export function slug(text: string) {
  return (
    text
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "guest"
  );
}

/** Printable PNG: 1080 x 1290, white background */
async function printable(link: string, label: string, scanText: string) {
  const W = 1080;
  const PAD = 60;
  const QR = W - PAD * 2;
  const qr = document.createElement("canvas");
  await QRCode.toCanvas(qr, link, { ...QR_OPTS, width: QR, margin: 2 });

  const c = document.createElement("canvas");
  c.width = W;
  c.height = PAD + QR + 210;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(qr, PAD, PAD, QR, QR);

  // Uses the admin page's Inter font (full Vietnamese diacritics)
  await document.fonts?.ready;
  const root = document.querySelector<HTMLElement>("[data-admin-root]") ?? document.body;
  const fam = `${getComputedStyle(root).getPropertyValue("--font-sans").trim() || "system-ui"}, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#1a1512";
  let size = 68;
  do {
    ctx.font = `600 ${size}px ${fam}`;
    size -= 2;
  } while (ctx.measureText(label).width > QR && size > 28);
  ctx.fillText(label, W / 2, PAD + QR + 90);
  ctx.fillStyle = "#6b5b4d";
  ctx.font = `400 36px ${fam}`;
  ctx.fillText(scanText, W / 2, PAD + QR + 150);

  return new Promise<Blob>((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error("toBlob"))), "image/png"));
}

export async function downloadQr(link: string, label: string, scanText: string) {
  const blob = await printable(link, label, scanText);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `qr-${slug(label)}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** lang = language of the admin page; cardLang = language of the guest's invite, used on the printed image */
export default function GuestQr({ link, label, size = 168, lang, cardLang }: { link: string; label: string; size?: number; lang: Lang; cardLang: Lang }) {
  const t = adminText[lang].qr;
  const [src, setSrc] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    QRCode.toDataURL(link, { ...QR_OPTS, width: size * 2, margin: 1 })
      .then((url) => live && setSrc(url))
      .catch(() => live && setSrc(""));
    return () => {
      live = false;
    };
  }, [link, size]);

  return (
    <div className={s.qr}>
      <div className={s.qrimg} style={{ width: size, height: size }}>
        {src && <img src={src} width={size} height={size} alt={t.alt(label)} />}
      </div>
      <div className={s.qrside}>
        <p>{t.note(label)}</p>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await downloadQr(link, label, adminText[cardLang].qr.scan);
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? t.making : t.download}
        </button>
      </div>
    </div>
  );
}
