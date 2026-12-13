"use client";

/* Users page: add a friend (username, display name, password or a generated one), then copy their login details.
   Each row: open their invite, reset the password, lock or unlock, delete with all their data. */
import { useEffect, useState, useTransition } from "react";
import { adminText } from "@/lib/admin-dict";
import { locale, type Lang } from "@/lib/i18n";
import { cleanUsername, invitePath, USERNAME_MAX, USERNAME_MIN } from "@/lib/owner";
import type { AccountInfo } from "@/lib/accounts";
import type { AccountRequest } from "@/lib/account-requests";
import { addUser, updateRequest, removeUser, resetUserPassword, restoreUser, setUserJs, setUserLocked, signOutDevice, signOutOtherMain, type UserError } from "../../user-actions";
import g from "../../generator.module.css";
import s from "./users.module.css";
import { linkOrigin } from "@/lib/link-origin";

type Shown = { username: string; password: string; fresh: boolean };

export default function Users({
  lang,
  initial,
  failed,
  purged = 0,
  mainSessions = null,
  jsAllowed = [],
  requests = [],
}: {
  lang: Lang;
  initial: AccountInfo[] | null;
  failed: boolean;
  purged?: number;
  mainSessions?: number | null;
  jsAllowed?: string[];
  requests?: AccountRequest[] | null;
}) {
  const [mainCount, setMainCount] = useState(mainSessions);
  const [jsOn, setJsOn] = useState(() => new Set(jsAllowed));
  const t = adminText[lang].users;
  const [list, setList] = useState<AccountInfo[]>(initial ?? []);
  const [username, setUsername] = useState("");
  const [display, setDisplay] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [shown, setShown] = useState<Shown | null>(null);
  const [reqs, setReqs] = useState<AccountRequest[]>(requests ?? []);
  /** The request the add form was filled from */
  const [fromReq, setFromReq] = useState<AccountRequest | null>(null);
  const [sentTo, setSentTo] = useState<AccountRequest | null>(null);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");
  const [busy, start] = useTransition();
  const fmt = new Intl.DateTimeFormat(locale(lang), { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });

  useEffect(() => setOrigin(linkOrigin()), []);

  const errorText = (e: UserError) => (e === "failed" ? t.failed : t.errors[e]);

  if (!initial) {
    return (
      <Frame t={t}>
        <section className={`${g.section} ${g.warn}`}>
          <p>{failed ? t.failed : t.noStore}</p>
        </section>
      </Frame>
    );
  }

  function add(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    start(async () => {
      const r = await addUser(username, display, password, fromReq?.id);
      if (!r.ok) return setError(errorText(r.error));
      if (r.account) setList((l) => [...l, r.account!]);
      if (fromReq) setReqs((l) => l.map((x) => (x.id === fromReq.id ? { ...x, status: "done" } : x)));
      setSentTo(fromReq);
      setFromReq(null);
      setShown({ username: r.account!.username, password: r.password ?? "", fresh: true });
      setCopied(false);
      setUsername("");
      setDisplay("");
      setPassword("");
    });
  }

  /** Fill the add form from a request and scroll to it */
  function make(r: AccountRequest) {
    setFromReq(r);
    setUsername(r.username || toUsername(r.name));
    setDisplay(r.name);
    setPassword("");
    setError("");
    setShown(null);
    document.getElementById("h-add")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function reqAction(r: AccountRequest, action: "done" | "dismissed" | "new" | "delete") {
    if (action === "delete" && !confirm(t.reqDeleteConfirm(r.name))) return;
    setError("");
    start(async () => {
      const res = await updateRequest(r.id, action);
      if (!res.ok) return setError(errorText(res.error));
      setReqs((l) => (action === "delete" ? l.filter((x) => x.id !== r.id) : l.map((x) => (x.id === r.id ? { ...x, status: action } : x))));
      if (fromReq?.id === r.id) setFromReq(null);
    });
  }

  function reset(a: AccountInfo) {
    if (!confirm(t.resetConfirm(a.username))) return;
    setError("");
    start(async () => {
      const r = await resetUserPassword(a.username);
      if (!r.ok) return setError(errorText(r.error));
      setShown({ username: a.username, password: r.password ?? "", fresh: false });
      setSentTo(null);
      setCopied(false);
    });
  }

  function lock(a: AccountInfo) {
    setError("");
    start(async () => {
      const r = await setUserLocked(a.username, !a.disabled);
      if (!r.ok) return setError(errorText(r.error));
      setList((l) => l.map((x) => (x.username === a.username ? { ...x, disabled: !a.disabled } : x)));
    });
  }

  function js(a: AccountInfo) {
    const on = !jsOn.has(a.username);
    if (on && !confirm(t.jsConfirm(a.username))) return;
    setError("");
    start(async () => {
      const r = await setUserJs(a.username, on);
      if (!r.ok) return setError(errorText(r.error));
      setJsOn((cur) => {
        const n = new Set(cur);
        if (on) n.add(a.username);
        else n.delete(a.username);
        return n;
      });
    });
  }

  function drop(a: AccountInfo) {
    if (!confirm(t.delConfirm(a.username))) return;
    setError("");
    start(async () => {
      const r = await removeUser(a.username);
      if (!r.ok) return setError(errorText(r.error));
      setList((l) => l.map((x) => (x.username === a.username ? { ...x, delete_at: r.deleteAt ?? null } : x)));
      if (shown?.username === a.username) setShown(null);
    });
  }

  function restore(a: AccountInfo) {
    setError("");
    start(async () => {
      const r = await restoreUser(a.username);
      if (!r.ok) return setError(errorText(r.error));
      setList((l) => l.map((x) => (x.username === a.username ? { ...x, delete_at: null } : x)));
    });
  }

  function kickOthers() {
    if (!confirm(t.othersConfirm)) return;
    setError("");
    start(async () => {
      const r = await signOutOtherMain();
      if (!r.ok) return setError(errorText(r.error));
      setMainCount(1);
    });
  }

  function kick(a: AccountInfo, kind: "phone" | "computer") {
    if (!confirm(t.signOutConfirm(a.username, t[kind]))) return;
    setError("");
    start(async () => {
      const r = await signOutDevice(a.username, kind);
      if (!r.ok) return setError(errorText(r.error));
      setList((l) => l.map((x) => (x.username === a.username ? { ...x, devices: { ...x.devices, [kind]: undefined } } : x)));
    });
  }
  const when = new Intl.DateTimeFormat(locale(lang), { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

  /** Time left before a scheduled delete, e.g. "2 ngày 5 giờ" */
  const leftUntil = (at: string) => {
    const ms = Math.max(0, new Date(at).getTime() - Date.now());
    return t.left(Math.floor(ms / 86400000), Math.floor((ms % 86400000) / 3600000));
  };

  const openReqs = reqs.filter((r) => r.status === "new");
  const handled = reqs.filter((r) => r.status !== "new");
  const reqRow = (r: AccountRequest) => (
    <li key={r.id} className={s.item}>
      <div>
        <b>
          {r.name}
          {r.status !== "new" && <span className={s.tagSoft}>{r.status === "done" ? t.reqDone : t.reqDismissed}</span>}
        </b>
        <small className={s.contact}>{r.contact}</small>
        <small>
          {[r.username && `${t.reqWant} ${r.username}`, r.school, r.ceremony, when.format(new Date(r.created_at))].filter(Boolean).join(" · ")}
        </small>
        {r.note && <p className={s.note}>{r.note}</p>}
      </div>
      <div className={g.btns}>
        {r.status === "new" ? (
          <>
            <button type="button" className={`${g.sm} ${g.go}`} onClick={() => make(r)} disabled={busy}>
              {t.reqMake}
            </button>
            <button type="button" className={g.sm} onClick={() => reqAction(r, "dismissed")} disabled={busy}>
              {t.reqDismiss}
            </button>
          </>
        ) : (
          <button type="button" className={g.sm} onClick={() => reqAction(r, "new")} disabled={busy}>
            {t.reqReopen}
          </button>
        )}
        <button type="button" className={g.sm} onClick={() => reqAction(r, "delete")} disabled={busy}>
          {t.reqDelete}
        </button>
      </div>
    </li>
  );

  const info = shown ? t.infoText(`${origin}/admin/login`, shown.username, shown.password, origin + invitePath(shown.username)) : "";
  async function copyInfo() {
    try {
      await navigator.clipboard.writeText(info);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Frame t={t}>
      {purged > 0 && (
        <section className={`${g.section} ${g.warn}`} role="status">
          <p>{t.purged(purged)}</p>
        </section>
      )}
      <section className={g.section} aria-labelledby="h-req" id="requests">
        <h2 id="h-req">
          {t.reqTitle}
          {openReqs.length > 0 && <span className={s.count}>{openReqs.length}</span>}
        </h2>
        <p className={g.hint}>{requests === null ? t.reqSetup : t.reqIntro}</p>
        {openReqs.length > 0 ? (
          <ul className={s.list}>{openReqs.map((r) => reqRow(r))}</ul>
        ) : (
          requests !== null && <p className={g.hint}>{t.reqNone}</p>
        )}
        {handled.length > 0 && (
          <details className={s.handled}>
            <summary>{t.reqHandled(handled.length)}</summary>
            <ul className={s.list}>{handled.map((r) => reqRow(r))}</ul>
          </details>
        )}
      </section>

      <section className={g.section} aria-labelledby="h-add">
        <h2 id="h-add">{t.addTitle}</h2>
        {fromReq && (
          <p className={s.filled} role="status">
            {t.reqFilled(fromReq.name)}
          </p>
        )}
        <form onSubmit={add} className={s.form}>
          <label>
            {t.username}
            <input
              value={username}
              onChange={(e) => setUsername(cleanUsername(e.target.value))}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              required
              minLength={USERNAME_MIN}
              maxLength={USERNAME_MAX}
              placeholder="vd: minh-anh"
            />
            <small className={s.small}>{t.usernameHint(USERNAME_MIN, USERNAME_MAX)}</small>
          </label>
          <label>
            {t.displayName}
            <input value={display} onChange={(e) => setDisplay(e.target.value)} maxLength={60} autoComplete="off" />
          </label>
          <label>
            {t.password}
            <input value={password} onChange={(e) => setPassword(e.target.value)} type="text" autoComplete="new-password" maxLength={200} spellCheck={false} />
            <small className={s.small}>{t.passwordHint(8)}</small>
          </label>
          <div>
            <button className={g.go} disabled={busy || !username}>
              {t.add}
            </button>
          </div>
        </form>
        {error && (
          <p role="alert" className={s.error}>
            {error}
          </p>
        )}
        {shown && (
          <div className={s.created} role="status">
            <p>{shown.fresh ? t.created : t.newPassword}</p>
            {shown.fresh && sentTo && <p className={s.sendTo}>{t.reqSendTo(sentTo.name, sentTo.contact)}</p>}
            <pre className={g.linkbox}>{info}</pre>
            <div className={g.btns}>
              <button type="button" onClick={copyInfo}>
                {copied ? t.copied : t.copyInfo}
              </button>
            </div>
          </div>
        )}
      </section>

      <section className={g.section} aria-labelledby="h-list">
        <h2 id="h-list">{t.listTitle}</h2>
        <ul className={s.list}>
          <li className={s.item}>
            <div>
              <b>{t.main}</b>
              <small>{t.mainNote}</small>
              {mainCount !== null && <small>{t.mainLogins(mainCount)}</small>}
            </div>
            <div className={g.btns}>
              {mainCount !== null && mainCount > 1 && (
                <button type="button" className={g.sm} onClick={kickOthers} disabled={busy}>
                  {t.others}
                </button>
              )}
              <a className={g.b} href="/" target="_blank" rel="noopener">
                {t.openInvite}
              </a>
            </div>
          </li>
          {list.map((a) => (
            <li key={a.username} className={s.item}>
              <div>
                <b>
                  {a.display_name || a.username} {a.disabled && !a.delete_at && <span className={s.tag}>{t.locked}</span>}
                  {a.delete_at && <span className={s.tag}>{t.deleting(leftUntil(a.delete_at))}</span>}
                </b>
                <small>
                  {a.username} · {invitePath(a.username)} · {t.since(fmt.format(new Date(a.created_at)))}
                </small>
                {a.devices && !a.delete_at && (
                  <span className={s.devices}>
                    {(["phone", "computer"] as const).map((k) => {
                      const d = a.devices?.[k];
                      return (
                        <span key={k} className={s.device}>
                          <b>{t[k]}:</b> {d ? t.signedIn(describeUa(d.ua), when.format(new Date(d.at))) : t.noDevice}
                          {d && (
                            <button type="button" className={g.sm} onClick={() => kick(a, k)} disabled={busy}>
                              {t.signOut}
                            </button>
                          )}
                        </span>
                      );
                    })}
                  </span>
                )}
              </div>
              <div className={g.btns}>
                <a className={g.b} href={invitePath(a.username)} target="_blank" rel="noopener">
                  {t.openInvite}
                </a>
                {a.delete_at ? (
                  <button type="button" className={`${g.sm} ${g.go}`} onClick={() => restore(a)} disabled={busy}>
                    {t.restore}
                  </button>
                ) : (
                  <>
                    <button type="button" className={g.sm} onClick={() => reset(a)} disabled={busy}>
                      {t.reset}
                    </button>
                    <button type="button" className={g.sm} onClick={() => js(a)} disabled={busy} aria-pressed={jsOn.has(a.username)} title={t.jsHint}>
                      {jsOn.has(a.username) ? t.jsOff : t.jsOn}
                    </button>
                    <button type="button" className={g.sm} onClick={() => lock(a)} disabled={busy} aria-pressed={a.disabled}>
                      {a.disabled ? t.unlock : t.lock}
                    </button>
                    <button type="button" className={g.sm} onClick={() => drop(a)} disabled={busy}>
                      {t.del}
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
        {!list.length && <p className={g.hint}>{t.none}</p>}
        <p className={g.hint}>{t.lockNote}</p>
        <p className={g.hint}>{t.deviceNote}</p>
        <p className={g.hint}>{t.jsNote}</p>
      </section>
    </Frame>
  );
}

/** A username suggestion from a name: "Nguyễn Minh Anh" -> "minh-anh" (the last two words, no accents) */
function toUsername(name: string) {
  const words = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  return cleanUsername(words.slice(-2).join("-"));
}

/** "iPhone · Safari", "Windows · Chrome": enough to tell devices apart */
function describeUa(ua: string) {
  const os = /iPad/.test(ua) ? "iPad" : /iPhone/.test(ua) ? "iPhone" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS X|Macintosh/.test(ua) ? "Mac" : /CrOS/.test(ua) ? "ChromeOS" : /Linux/.test(ua) ? "Linux" : "";
  const br = /Zalo/i.test(ua) ? "Zalo" : /FBAN|FBAV|FB_IAB/.test(ua) ? "Facebook" : /Edg\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera" : /CocCoc|coc_coc/i.test(ua) ? "Cốc Cốc" : /SamsungBrowser/.test(ua) ? "Samsung" : /Firefox|FxiOS/.test(ua) ? "Firefox" : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "";
  return [os, br].filter(Boolean).join(" · ") || "?";
}

function Frame({ t, children }: { t: (typeof adminText)["vi"]["users"]; children: React.ReactNode }) {
  return (
    <>
      <header className={g.header}>
        <div>
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
        </div>
      </header>
      <main className={g.main}>{children}</main>
    </>
  );
}
