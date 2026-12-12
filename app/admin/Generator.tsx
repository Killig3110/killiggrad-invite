"use client";

import { useEffect, useMemo, useState } from "react";
import { PREFIXES, clean, encodeGuest, parseGuestLine, type Guest } from "@/lib/guest";
import { templateOptions } from "@/lib/templates-meta";
import s from "./generator.module.css";
import GuestQr from "./GuestQr";


type Saved = Guest & { t: number };
const KEY = "killiggrad.links";

const label = (g: Guest) => [g.prefix, g.name].filter(Boolean).join(" ");
const tplName = (id?: string) => templateOptions.find((t) => t.id === id)?.label ?? "Mặc định";
const ROTATE = "__xoay";

function loadHist(): Saved[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    // Also reads old history entries shaped {p, n, t}
    return Array.isArray(v) ? v.map((x) => ({ prefix: x.prefix ?? x.p ?? "", name: x.name ?? x.n ?? "", template: x.template, t: x.t ?? 0 })) : [];
  } catch {
    return [];
  }
}

export default function Generator({ shareTemplate }: { shareTemplate: string }) {
  const [origin, setOrigin] = useState("");
  const [prefix, setPrefix] = useState("");
  const [name, setName] = useState("");
  const [tpl, setTpl] = useState(""); // "" = default template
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

  const linkFor = (g: Guest) => `${origin}/?to=${encodeGuest(g.prefix, g.name, g.template)}`;
  const msgFor = (g: Guest, link = linkFor(g)) =>
    shareTemplate.replaceAll("{guest}", label(g)).replaceAll("{call}", g.prefix || g.name).replaceAll("{link}", link);

  const current = useMemo<Guest>(() => ({ prefix: clean(prefix), name: clean(name), template: tpl || undefined }), [prefix, name, tpl]);
  const hasCurrent = !!current.name;

  function saveHist(next: Saved[]) {
    const trimmed = next.slice(0, 100);
    setHist(trimmed);
    try {
      localStorage.setItem(KEY, JSON.stringify(trimmed));
    } catch {}
  }
  function remember(list: Guest[]) {
    const rest = hist.filter((h) => !list.some((g) => g.prefix === h.prefix && g.name === h.name && g.template === h.template));
    saveHist([...list.map((g) => ({ ...g, t: Date.now() })).reverse(), ...rest]);
  }

  async function copy(text: string, done = "Đã sao chép") {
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
      setToast(ok ? done : "Không sao chép được, hãy bôi đen và copy tay");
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
      }));
    setBulk(list);
    if (list.length) remember(list);
    setToast(list.length ? `Đã tạo ${list.length} link` : "Chưa có tên nào");
  }

  const rows = (list: Guest[], onDelete?: (i: number) => void) => (
    <table className={s.table}>
      <tbody>
        {list.map((g, i) => (
          <tr key={`${label(g)}-${i}`}>
            <td className={s.n}>
              {label(g)}
              <small className={s.tpl}>{tplName(g.template)}</small>
            </td>
            <td className={s.l}>{linkFor(g)}</td>
            <td className={s.a}>
              <button className={s.sm} type="button" onClick={() => copy(msgFor(g), "Đã sao chép kèm lời nhắn")}>
                Sao chép
              </button>
              <button className={s.sm} type="button" onClick={() => setQrFor(g)} aria-label={`Mã QR của ${label(g)}`}>
                QR
              </button>
              {onDelete && (
                <button className={s.sm} type="button" onClick={() => onDelete(i)} aria-label={`Xoá ${label(g)}`}>
                  Xoá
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
          <h1>Tạo link thiệp mời</h1>
          <p>Gõ tên người nhận, gửi link cho họ. Khi mở link, thiệp sẽ gọi đúng tên của họ.</p>
        </div>
      </header>

      <main className={s.main}>
        <section className={s.section} aria-labelledby="h-one">
          <h2 id="h-one">Một người</h2>
          <p className={s.hint}>Danh xưng không bắt buộc: bạn, anh, chị, em, cô, chú, thầy...</p>
          <form className={s.row} autoComplete="off" onSubmit={(e) => e.preventDefault()}>
            <label>
              Danh xưng
              <input list="prefixes" placeholder="anh" value={prefix} onChange={(e) => setPrefix(e.target.value)} />
            </label>
            <label>
              Tên người nhận
              <input placeholder="Tuấn" maxLength={60} autoFocus value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className={s.full}>
              Mẫu thiệp
              <select value={tpl} onChange={(e) => setTpl(e.target.value)}>
                <option value="">Mặc định</option>
                {templateOptions.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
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
                <button className={s.go} type="button" onClick={() => { copy(linkFor(current), "Đã sao chép link"); remember([current]); }}>
                  Sao chép link
                </button>
                <button type="button" onClick={() => { copy(msgFor(current), "Đã sao chép kèm lời nhắn"); remember([current]); }}>
                  Sao chép kèm lời nhắn
                </button>
                {canShare && (
                  <button
                    type="button"
                    onClick={async () => {
                      remember([current]);
                      try {
                        await navigator.share({ title: "Thiệp mời tốt nghiệp", text: msgFor(current, "").trim(), url: linkFor(current) });
                      } catch {}
                    }}
                  >
                    Chia sẻ…
                  </button>
                )}
                <a className={s.b} href={linkFor(current)} target="_blank" rel="noopener noreferrer" onClick={() => remember([current])}>
                  Xem thử
                </a>
              </div>
              <GuestQr link={linkFor(current)} label={label(current)} />
            </div>
          )}
        </section>

        <section className={s.section} aria-labelledby="h-many">
          <h2 id="h-many">Nhiều người một lúc</h2>
          <p className={s.hint}>Mỗi dòng một người, ví dụ "anh Tuấn", "chị Lan", "Minh Thư". Danh xưng ở đầu dòng sẽ được tách tự động.</p>
          <label className={s.inline}>
            Mẫu thiệp
            <select value={bulkTpl} onChange={(e) => setBulkTpl(e.target.value)}>
              <option value={ROTATE}>Xoay vòng các mẫu</option>
              <option value="">Mặc định</option>
              {templateOptions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <textarea placeholder={"anh Tuấn\nchị Lan\nMinh Thư"} value={bulkText} onChange={(e) => setBulkText(e.target.value)} />
          <div className={s.btns} style={{ marginTop: 10 }}>
            <button className={s.go} type="button" onClick={makeAll}>
              Tạo tất cả
            </button>
            {bulk.length > 0 && (
              <button type="button" onClick={() => copy(bulk.map((g) => `${label(g)}: ${linkFor(g)}`).join("\n"), `Đã sao chép ${bulk.length} link`)}>
                Sao chép tất cả
              </button>
            )}
          </div>
          {bulk.length > 0 && rows(bulk)}
        </section>

        <section className={s.section} aria-labelledby="h-hist">
          <h2 id="h-hist">Đã tạo gần đây</h2>
          <p className={s.hint}>Chỉ lưu trên trình duyệt này.</p>
          {hist.length === 0 ? (
            <p className={s.empty}>Chưa có link nào.</p>
          ) : (
            <>
              {rows(hist, (i) => saveHist(hist.filter((_, j) => j !== i)))}
              <div className={s.btns} style={{ marginTop: 10 }}>
                <button type="button" className={s.sm} onClick={() => saveHist([])}>
                  Xoá lịch sử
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
            <h2 id="qr-h">Mã QR của {label(qrFor)}</h2>
            <GuestQr link={linkFor(qrFor)} label={label(qrFor)} size={220} />
            <button type="button" onClick={() => setQrFor(null)}>
              Đóng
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
