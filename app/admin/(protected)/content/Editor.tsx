"use client";

import { useEffect, useRef, useState } from "react";
import { upload } from "@vercel/blob/client";
import type { Invite } from "@/lib/invite";
import { templateOptions } from "@/lib/templates-meta";
import { save } from "../../actions";
import g from "../../generator.module.css";
import s from "./editor.module.css";

type Shot = Invite["photos"]["gallery"][number];
type Store = "blob" | "local" | "none";

/* ---------- Photo upload: shrink to at most 2000px (which also strips EXIF/GPS data), then upload ---------- */
async function shrink(file: File): Promise<Blob> {
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(`Không đọc được "${file.name}". Ảnh HEIC của iPhone thì đổi sang JPG trước nhé.`);
  }
  const k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return new Promise((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error("Không nén được ảnh"))), "image/jpeg", 0.85));
}

async function sendPhoto(file: File, store: Store): Promise<string> {
  const blob = await shrink(file);
  const base = file.name.replace(/\.[^.]+$/, "").normalize("NFD").replace(/[^\w-]+/g, "-").slice(0, 40) || "anh";
  if (store === "blob") {
    const r = await upload(`photos/${base}.jpg`, blob, { access: "public", handleUploadUrl: "/admin/api/upload", contentType: "image/jpeg" });
    return r.url;
  }
  const fd = new FormData();
  fd.append("file", new File([blob], `${base}.jpg`, { type: "image/jpeg" }));
  const res = await fetch("/admin/api/upload", { method: "POST", body: fd });
  const j = await res.json();
  if (!res.ok) throw new Error(j.error || "Tải ảnh lỗi");
  return j.url;
}

/* ---------- Inputs ---------- */
function Field({ label, hint, wide, children }: { label: string; hint?: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <label className={wide ? s.wide : undefined}>
      {label}
      {children}
      {hint && <span className={s.fhint}>{hint}</span>}
    </label>
  );
}

export default function Editor({ initial, store }: { initial: Invite; store: Store }) {
  const [d, setD] = useState<Invite>(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [status, setStatus] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const dirty = JSON.stringify(d) !== saved;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Short nested update: set("graduate", "name", v)
  const setG = (k: keyof Invite["graduate"], v: string) => setD((x) => ({ ...x, graduate: { ...x.graduate, [k]: v } }));
  const setE = (k: keyof Invite["event"], v: string | number) => setD((x) => ({ ...x, event: { ...x.event, [k]: v } }));
  const setTop = (k: "message" | "letter" | "contactUrl" | "contactLabel" | "fallbackGuest" | "shareTemplate" | "template", v: string) =>
    setD((x) => ({ ...x, [k]: v }));
  const setPhotos = (p: Partial<Invite["photos"]>) => setD((x) => ({ ...x, photos: { ...x.photos, ...p } }));
  const setShot = (i: number, p: Partial<Shot>) => setPhotos({ gallery: d.photos.gallery.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  const move = (i: number, by: number) => {
    const a = [...d.photos.gallery];
    const j = i + by;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]];
    setPhotos({ gallery: a });
  };

  const date = d.event.start.slice(0, 10);
  const time = d.event.start.slice(11, 16);
  const setStart = (nd: string, nt: string) => setE("start", `${nd}T${nt}:00+07:00`);

  async function withUpload(files: File[], done: (urls: string[]) => void) {
    if (store === "none") return setStatus({ kind: "err", text: "Chưa kết nối Vercel Blob nên chưa tải ảnh được." });
    setUploading((n) => n + files.length);
    setStatus(null);
    const urls: string[] = [];
    for (const f of files) {
      try {
        urls.push(await sendPhoto(f, store));
      } catch (e) {
        setStatus({ kind: "err", text: e instanceof Error ? e.message : "Tải ảnh lỗi" });
      }
      setUploading((n) => n - 1);
    }
    if (urls.length) done(urls);
  }

  async function onSave() {
    setBusy(true);
    setStatus(null);
    const r = await save(d);
    setBusy(false);
    if (r.ok) {
      setD(r.invite);
      setSaved(JSON.stringify(r.invite));
      setStatus({ kind: "ok", text: "Đã lưu. Mở thiệp để xem nhé." });
    } else setStatus({ kind: "err", text: r.error });
  }

  return (
    <>
      <header className={g.header}>
        <div>
          <h1>Thông tin thiệp</h1>
          <p>Sửa ở đây rồi bấm Lưu, mọi mẫu thiệp và link đã gửi đều cập nhật theo.</p>
        </div>
      </header>

      <main className={`${g.main} ${s.main}`}>
        {store !== "blob" && (
          <section className={`${g.section} ${s.notice}`}>
            {store === "local" ? (
              <p>Đang chạy trên máy: thông tin lưu vào file .data/invite.json, ảnh vào public/uploads/.</p>
            ) : (
              <>
                <h2>Cần bật kho lưu trữ (một lần)</h2>
                <ol>
                  <li>Vào Vercel, mở project, chọn tab Storage.</li>
                  <li>Create Database, chọn Blob, để Public, bấm Create rồi Connect vào project này.</li>
                  <li>Vào Deployments, bấm Redeploy bản mới nhất.</li>
                </ol>
                <p>Trong lúc chưa bật, thiệp vẫn chạy với nội dung trong code.</p>
              </>
            )}
          </section>
        )}

        <section className={g.section} aria-labelledby="h-tpl">
          <h2 id="h-tpl">Mẫu mặc định</h2>
          <p className={g.hint}>Dùng khi link không gắn mẫu riêng. Khách vẫn bấm "Đổi mẫu" được.</p>
          <div className={s.tpls} role="radiogroup" aria-labelledby="h-tpl">
            {templateOptions.map((t) => (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={d.template === t.id}
                className={s.tpl}
                onClick={() => setTop("template", t.id)}
              >
                <span className={s.sw} style={{ background: t.swatch }} aria-hidden />
                <b>{t.label}</b>
                <small>{t.desc}</small>
              </button>
            ))}
          </div>
        </section>

        <section className={g.section} aria-labelledby="h-me">
          <h2 id="h-me">Người tốt nghiệp</h2>
          <div className={s.grid}>
            <Field label="Họ tên đầy đủ" wide>
              <input value={d.graduate.name} onChange={(e) => setG("name", e.target.value)} maxLength={80} />
            </Field>
            <Field label="Tên gọi thân mật" hint="Dùng để ký tên và trong lời mời">
              <input value={d.graduate.shortName} onChange={(e) => setG("shortName", e.target.value)} maxLength={40} />
            </Field>
            <Field label="Xưng là" hint="mình, tui, tớ, em...">
              <input value={d.graduate.selfPronoun} onChange={(e) => setG("selfPronoun", e.target.value)} maxLength={20} />
            </Field>
            <Field label="Bằng / ngành" wide>
              <input value={d.graduate.degree} onChange={(e) => setG("degree", e.target.value)} maxLength={120} />
            </Field>
            <Field label="Trường" wide>
              <input value={d.graduate.school} onChange={(e) => setG("school", e.target.value)} maxLength={160} />
            </Field>
            <Field label="Khoá (Class of)">
              <input value={d.graduate.classOf} onChange={(e) => setG("classOf", e.target.value)} maxLength={10} inputMode="numeric" />
            </Field>
          </div>
        </section>

        <section className={g.section} aria-labelledby="h-ev">
          <h2 id="h-ev">Ngày giờ và địa điểm</h2>
          <div className={s.grid}>
            <Field label="Ngày lễ">
              <input type="date" value={date} onChange={(e) => e.target.value && setStart(e.target.value, time)} />
            </Field>
            <Field label="Giờ bắt đầu" hint="Giờ Việt Nam">
              <input type="time" value={time} onChange={(e) => e.target.value && setStart(date, e.target.value)} />
            </Field>
            <Field label="Kéo dài (phút)" hint="Để thêm vào lịch của khách">
              <input
                type="number"
                min={15}
                max={720}
                step={15}
                value={d.event.durationMinutes}
                onChange={(e) => setE("durationMinutes", Number(e.target.value))}
              />
            </Field>
            <Field label="Thành phố" hint="In trên dấu bưu điện">
              <input value={d.event.city} onChange={(e) => setE("city", e.target.value)} maxLength={30} />
            </Field>
            <Field label="Hội trường" wide>
              <input value={d.event.venue} onChange={(e) => setE("venue", e.target.value)} maxLength={160} />
            </Field>
            <Field label="Địa chỉ" wide>
              <input value={d.event.address} onChange={(e) => setE("address", e.target.value)} maxLength={200} />
            </Field>
            <Field label="Link Google Maps" hint="Để trống thì nút Chỉ đường tự tìm theo địa chỉ" wide>
              <input type="url" value={d.event.mapUrl} onChange={(e) => setE("mapUrl", e.target.value)} placeholder="https://maps.app.goo.gl/..." />
            </Field>
          </div>
        </section>

        <section className={g.section} aria-labelledby="h-msg">
          <h2 id="h-msg">Lời mời và lá thư</h2>
          <p className={g.hint}>
            Gõ <code>{"{guest}"}</code> ở chỗ muốn gọi khách, ví dụ &quot;nếu có {"{guest}"} ở đó&quot; thành &quot;nếu có anh ở đó&quot;.
          </p>
          <div className={s.grid}>
            <Field label="Lời mời ngắn (dưới tên khách)" wide>
              <textarea value={d.message} onChange={(e) => setTop("message", e.target.value)} maxLength={600} rows={3} />
            </Field>
            <Field label="Lá thư cuối thiệp" wide>
              <textarea value={d.letter} onChange={(e) => setTop("letter", e.target.value)} maxLength={1500} rows={6} />
            </Field>
          </div>
        </section>

        <section className={g.section} aria-labelledby="h-ph">
          <h2 id="h-ph">Ảnh</h2>
          <p className={g.hint}>Ảnh được thu nhỏ và xoá thông tin vị trí trước khi tải lên.</p>
          <div className={s.slots}>
            <PhotoSlot
              title="Ảnh chính"
              hint="Bấm vào ảnh để chọn phần giữ lại khi cắt khung"
              src={d.photos.portrait.src}
              position={d.photos.portrait.position}
              onPosition={(position) => setPhotos({ portrait: { ...d.photos.portrait, position } })}
              onFile={(f) => withUpload([f], ([src]) => setPhotos({ portrait: { ...d.photos.portrait, src, position: "50% 40%" } }))}
            />
            <PhotoSlot
              title="Ảnh trên con tem"
              hint="Phong bì mẫu Cuộn phim"
              src={d.photos.stamp}
              onFile={(f) => withUpload([f], ([src]) => setPhotos({ stamp: src }))}
            />
          </div>

          <h3 className={s.h3}>Album ({d.photos.gallery.length})</h3>
          <p className={g.hint}>Thứ tự ở đây là thứ tự trên dải phim. Mẫu Cuộn phim lấy 5 ảnh đầu cho bảng polaroid, ảnh 6 đến 9 trang trí hai bên trên máy tính.</p>
          <ol className={s.gallery}>
            {d.photos.gallery.map((p, i) => (
              <li key={p.src + i} className={s.shot}>
                <div className={s.thumb}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.src} alt="" style={{ objectPosition: p.position }} />
                  <span className={s.num}>{i + 1}</span>
                </div>
                <input aria-label={`Chú thích ảnh ${i + 1}`} value={p.caption} placeholder="Chú thích" maxLength={60} onChange={(e) => setShot(i, { caption: e.target.value })} />
                <div className={s.tools}>
                  <label className={s.check}>
                    <input type="checkbox" checked={!!p.wide} onChange={(e) => setShot(i, { wide: e.target.checked })} />
                    Ảnh ngang
                  </label>
                  <span>
                    <button type="button" aria-label={`Đưa ảnh ${i + 1} lên trước`} onClick={() => move(i, -1)} disabled={i === 0}>
                      ←
                    </button>
                    <button type="button" aria-label={`Đưa ảnh ${i + 1} ra sau`} onClick={() => move(i, 1)} disabled={i === d.photos.gallery.length - 1}>
                      →
                    </button>
                    <button type="button" aria-label={`Xoá ảnh ${i + 1}`} onClick={() => setPhotos({ gallery: d.photos.gallery.filter((_, j) => j !== i) })}>
                      ✕
                    </button>
                  </span>
                </div>
              </li>
            ))}
            {d.photos.gallery.length < 16 && (
              <li className={s.add}>
                <FileButton multiple label="+ Thêm ảnh" onFiles={(fs) => withUpload(fs.slice(0, 16 - d.photos.gallery.length), (urls) => setPhotos({ gallery: [...d.photos.gallery, ...urls.map((src) => ({ src, caption: "" }))] }))} />
              </li>
            )}
          </ol>
        </section>

        <section className={g.section} aria-labelledby="h-more">
          <h2 id="h-more">Khác</h2>
          <div className={s.grid}>
            <Field label="Link nút liên hệ" hint="Zalo (https://zalo.me/09...) hoặc Messenger. Để trống thì ẩn nút." wide>
              <input type="url" value={d.contactUrl} onChange={(e) => setTop("contactUrl", e.target.value)} placeholder="https://zalo.me/..." />
            </Field>
            <Field label="Chữ trên nút liên hệ">
              <input value={d.contactLabel} onChange={(e) => setTop("contactLabel", e.target.value)} maxLength={40} />
            </Field>
            <Field label="Gọi khách là" hint="Khi link không có tên">
              <input value={d.fallbackGuest} onChange={(e) => setTop("fallbackGuest", e.target.value)} maxLength={20} />
            </Field>
            <Field label="Tin nhắn gửi kèm link" hint="{guest} = danh xưng + tên, {call} = danh xưng, {link} = đường link" wide>
              <textarea value={d.shareTemplate} onChange={(e) => setTop("shareTemplate", e.target.value)} maxLength={500} rows={3} />
            </Field>
          </div>
        </section>
      </main>

      <div className={s.bar}>
        <div>
          <span role="status" aria-live="polite" className={status?.kind === "err" ? s.err : undefined}>
            {uploading ? `Đang tải ${uploading} ảnh...` : status ? status.text : dirty ? "Có thay đổi chưa lưu" : "Không có thay đổi"}
          </span>
          <button type="button" className={g.go} onClick={onSave} disabled={busy || !!uploading || !dirty || store === "none"}>
            {busy ? "Đang lưu..." : "Lưu thay đổi"}
          </button>
        </div>
      </div>
    </>
  );
}

function FileButton({ label, multiple, onFiles }: { label: string; multiple?: boolean; onFiles: (f: File[]) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" onClick={() => ref.current?.click()}>
        {label}
      </button>
      <input
        ref={ref}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={multiple}
        hidden
        onChange={(e) => {
          const fs = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (fs.length) onFiles(fs);
        }}
      />
    </>
  );
}

function PhotoSlot(props: { title: string; hint: string; src: string; position?: string; onPosition?: (p: string) => void; onFile: (f: File) => void }) {
  const { title, hint, src, position, onPosition, onFile } = props;
  const pick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onPosition) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - r.left) / r.width) * 100);
    const y = Math.round(((e.clientY - r.top) / r.height) * 100);
    onPosition(`${x}% ${y}%`);
  };
  const [px, py] = (position ?? "50% 50%").split(" ");
  return (
    <div className={s.slot}>
      <b>{title}</b>
      <div className={s.full} onClick={pick} style={{ cursor: onPosition ? "crosshair" : undefined }}>
        {/* Full photo; the red dot is the focal point kept when cropping */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src ? <img src={src} alt="" /> : <span className={s.blank}>Chưa có ảnh</span>}
        {src && onPosition && <span className={s.dot} style={{ left: px, top: py }} aria-hidden />}
      </div>
      {src && onPosition && (
        <div className={s.crop} aria-label="Xem trước khung cắt">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" style={{ objectPosition: position }} />
        </div>
      )}
      <span className={s.fhint}>{hint}</span>
      <FileButton label={src ? "Đổi ảnh" : "Chọn ảnh"} onFiles={([f]) => onFile(f)} />
    </div>
  );
}
