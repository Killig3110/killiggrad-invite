"use client";

/* QR code for one guest's link: shown on the page and downloadable as a PNG to print on a paper card.
   The download has a large QR code, the guest's name and a "scan to open" line. Generated entirely in the browser. */
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import s from "./generator.module.css";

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
async function printable(link: string, label: string) {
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
  ctx.fillText("Quét mã để mở thiệp", W / 2, PAD + QR + 150);

  return new Promise<Blob>((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error("toBlob"))), "image/png"));
}

export async function downloadQr(link: string, label: string) {
  const blob = await printable(link, label);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `qr-${slug(label)}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export default function GuestQr({ link, label, size = 168 }: { link: string; label: string; size?: number }) {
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
        {src && <img src={src} width={size} height={size} alt={`Mã QR mở thiệp của ${label}`} />}
      </div>
      <div className={s.qrside}>
        <p>Quét mã này bằng camera điện thoại là mở đúng thiệp của {label}. Tải về để in lên thiệp giấy.</p>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await downloadQr(link, label);
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Đang tạo ảnh…" : "Tải mã QR"}
        </button>
      </div>
    </div>
  );
}
