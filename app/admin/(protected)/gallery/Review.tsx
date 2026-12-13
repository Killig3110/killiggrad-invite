"use client";

/* Review queue for shared templates: preview each copy (with or without its JavaScript), see the JS scan, then
   approve without JS, approve with JS (only when the scan passes), reject, or remove. */
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Lang } from "@/lib/i18n";
import { designText } from "../design/text";
import g from "../../generator.module.css";
import s from "../design/design.module.css";

type Finding = { level: "block" | "warn"; code: string; where: string; line?: number };
export type ReviewItem = {
  id: string;
  owner: string;
  author: string;
  title: string;
  status: "pending" | "approved" | "rejected";
  scripts: boolean;
  jsApproved: boolean;
  created: string;
  scan: { ok: boolean; findings: Finding[] } | null;
};

const TEXT = {
  vi: {
    title: "Duyệt mẫu chung",
    intro: "Mẫu thiệp HTML các tài khoản gửi vào kho Mẫu cộng đồng. Bản sao đã tự bỏ thông tin cá nhân; xem lại trước khi duyệt (tên riêng còn sót trong ảnh hoặc trong code thì từ chối). Chỉ duyệt cả JS khi bạn đã thử và tin đoạn code đó.",
    pending: "Chờ duyệt",
    approved: "Đang hiện trong kho",
    rejected: "Đã từ chối",
    none: "Không có mẫu nào.",
    from: (a: string, o: string) => `của ${a} (${o})`,
    approve: "Duyệt (không JS)",
    approveJs: "Duyệt cả JS",
    reject: "Từ chối",
    remove: "Xoá",
    removeAsk: "Xoá hẳn mẫu này khỏi kho?",
    tryJs: "Thử có JS",
    noJs: "Xem không JS",
    hasJs: "Có JavaScript",
    jsOn: "JS đã duyệt",
    jsBlocked: "Quét JS không qua, chỉ duyệt được bản không JS",
    failed: "Không thực hiện được, thử lại sau.",
  },
  en: {
    title: "Review shared templates",
    intro: "HTML templates accounts sent to the Community gallery. The copies already drop personal info; check them before approving (reject if a name is left in a picture or in code). Only approve JS once you tried it and trust that code.",
    pending: "Waiting",
    approved: "Listed",
    rejected: "Rejected",
    none: "No templates.",
    from: (a: string, o: string) => `by ${a} (${o})`,
    approve: "Approve (no JS)",
    approveJs: "Approve with JS",
    reject: "Reject",
    remove: "Delete",
    removeAsk: "Delete this template from the gallery for good?",
    tryJs: "Try with JS",
    noJs: "View without JS",
    hasJs: "Has JavaScript",
    jsOn: "JS approved",
    jsBlocked: "JS scan failed: only the script-free version can be approved",
    failed: "That didn't work, try again later.",
  },
};

export default function Review({ lang, items }: { lang: Lang; items: ReviewItem[] }) {
  const t = TEXT[lang];
  const dt = designText[lang];
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [js, setJs] = useState<Record<string, boolean>>({});

  async function act(body: object, ask?: string) {
    if (ask && !confirm(ask)) return;
    setBusy(true);
    setMsg("");
    try {
      const r = await fetch("/admin/api/custom", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({ ok: false }));
      if (!j.ok) throw new Error();
      router.refresh();
    } catch {
      setMsg(t.failed);
    } finally {
      setBusy(false);
    }
  }

  const groups: ReviewItem["status"][] = ["pending", "approved", "rejected"];
  return (
    <>
      <header className={g.header}>
        <div>
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
        </div>
      </header>
      <main className={g.main}>
        {msg && <p className={g.warn}>{msg}</p>}
        {groups.map((st) => {
          const list = items.filter((i) => i.status === st);
          if (st !== "pending" && !list.length) return null;
          return (
            <section key={st} className={g.section}>
              <h2>
                {t[st]} ({list.length})
              </h2>
              {list.length ? (
                <ul className={s.gallery}>
                  {list.map((d) => {
                    const withJs = !!js[d.id] && d.scripts;
                    return (
                      <li key={d.id}>
                        <iframe
                          key={withJs ? "js" : "no"}
                          title={d.title}
                          src={`/frame?shared=${d.id}${withJs ? "&js=1" : ""}`}
                          sandbox={withJs || d.jsApproved ? "allow-scripts" : ""}
                          style={{ pointerEvents: "auto", height: 420 }}
                        />
                        <div>
                          <b>{d.title}</b>
                          <small>{t.from(d.author, d.owner)}</small>
                          {d.scripts && (
                            <small>
                              {t.hasJs}
                              {d.jsApproved ? ` · ${t.jsOn}` : ""}
                              {d.scan && !d.scan.ok ? ` · ⛔ ${t.jsBlocked}` : ""}
                            </small>
                          )}
                          {d.scan && d.scan.findings.length > 0 && (
                            <ul className={s.list}>
                              {d.scan.findings.map((f, i) => (
                                <li key={i}>
                                  {f.level === "block" ? "⛔ " : "⚠️ "}
                                  {dt.jsCodes[f.code] ?? f.code} <small>({f.where}{f.line ? `, ${dt.line} ${f.line}` : ""})</small>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                        <div className={g.btns}>
                          {d.scripts && (
                            <button type="button" className={g.sm} onClick={() => setJs({ ...js, [d.id]: !withJs })}>
                              {withJs ? t.noJs : t.tryJs}
                            </button>
                          )}
                          {(st !== "approved" || d.jsApproved) && (
                            <button type="button" onClick={() => act({ op: "review", id: d.id, status: "approved", js: false })} disabled={busy}>
                              {t.approve}
                            </button>
                          )}
                          {d.scripts && !d.jsApproved && d.scan?.ok && (
                            <button type="button" onClick={() => act({ op: "review", id: d.id, status: "approved", js: true })} disabled={busy}>
                              {t.approveJs}
                            </button>
                          )}
                          {st !== "rejected" && (
                            <button type="button" className={g.sm} onClick={() => act({ op: "review", id: d.id, status: "rejected", js: false })} disabled={busy}>
                              {t.reject}
                            </button>
                          )}
                          <button type="button" className={g.sm} onClick={() => act({ op: "unshare", id: d.id }, t.removeAsk)} disabled={busy}>
                            {t.remove}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className={g.hint}>{t.none}</p>
              )}
            </section>
          );
        })}
      </main>
    </>
  );
}
