"use client";

/* Mã QR cho link của một khách: xem ngay trên trang và tải về ảnh PNG để in lên thiệp giấy.
   Ảnh tải về có mã QR lớn, tên khách và dòng "Quét mã để mở thiệp". Tạo hoàn toàn trên trình duyệt. */
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import s from "./generator.module.css";

const QR_OPTS = { errorCorrectionLevel: "M" as const, color: { dark: "#000000", light: "#ffffff" } };

/** "chị Ngọc Ánh" -> "chi-ngoc-anh" để đặt tên file */
export function slug(text: string) {
  return (
    text
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "khach"
  );
}

/** Ảnh PNG để in: 1080 x 1290, nền trắng */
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

  // Dùng font Inter của trang admin (có đủ dấu tiếng Việt)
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
