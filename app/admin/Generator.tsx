"use client";

/* "Send invites" page: make a signed link per guest, copy the message with the link, and keep track of who has been sent theirs.
   Layout follows the link generator mockup (ux/link-generator): tabs on the left, a live preview of the envelope and the chat
   message on the right (below on phones, with a fixed action bar). */
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  PREFIXES,
  clean,
  guestNameEn,
  parseGuestLine,
  type Guest,
} from "@/lib/guest";
import {
  templateOptions,
  optionText,
  normalizeTemplateId,
} from "@/lib/templates-meta";
import { adminText } from "@/lib/admin-dict";
import { common, isLang, type Lang } from "@/lib/i18n";
import {
  changeGuestTemplate,
  changeGuestTemplates,
  createGuests,
  createOpenLink,
  removeGuests,
  loadGuests,
  markGuestsSent,
  reissueGuest,
  removeGuest,
  type GuestError,
  type GuestLink,
} from "./guest-actions";
import s from "./generator.module.css";
import { BulkExport, GuestExport, story, type Exp } from "./ExportDialogs";
import { encode, slug } from "./export";
import { useThemePreview } from "./useThemePreview";
import IntroPreview from "./IntroPreview";
import { linkOrigin } from "@/lib/link-origin";

/* Old history (from before signed links) lives in localStorage. Only read to offer remaking signed links. */
type OldSaved = Guest & { t: number };
const KEY = "killiggrad.links";
/* Ids of guests marked as sent, kept in this browser: only until the account stores them (guests.sent_at), then
   carried over to the account once and cleared */
const SENT_KEY = "killiggrad.sent";

const label = (g: { prefix: string; name: string }) =>
  [g.prefix, g.name].filter(Boolean).join(" ");
const ROTATE = "__rotate";
const CHIPS = [
  "bạn",
  "anh",
  "chị",
  "em",
  "thầy",
  "cô",
  "chú",
  "bác",
  "cả nhà",
  "",
];
const GROUPS = ["cả nhà", "gia đình"];
const POLITE = [
  "thầy",
  "cô",
  "chú",
  "bác",
  "ông",
  "bà",
  "dì",
  "cậu",
  "mợ",
  "gia đình",
];
type Tab = "one" | "many" | "list" | "open";
type Filter = "all" | "todo" | "sent";

function loadOld(): OldSaved[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    // Also reads old history entries shaped {p, n, t}
    return Array.isArray(v)
      ? v.map((x) => ({
          prefix: x.prefix ?? x.p ?? "",
          name: x.name ?? x.n ?? "",
          template: x.template,
          lang: isLang(x.lang) ? x.lang : undefined,
          t: x.t ?? 0,
        }))
      : [];
  } catch {
    return [];
  }
}
function forgetLocalSent() {
  try {
    localStorage.removeItem(SENT_KEY);
  } catch {}
}
function loadSent(): Set<string> {
  try {
    const v = JSON.parse(localStorage.getItem(SENT_KEY) || "[]");
    return new Set(
      Array.isArray(v) ? v.filter((x) => typeof x === "string") : [],
    );
  } catch {
    return new Set();
  }
}

type Props = {
  /** Address of the invite: "/" for the main admin, "/<username>" for a friend */
  path: string;
  shareTemplate: string;
  shareTemplateEn: string;
  lang: Lang;
  problems: GuestError[];
  monogram: string;
  /** Styles the invite has every photo and text for; only these can be given to guests */
  ready: string[];
  /** The invite has an English version: offer English links */
  english: boolean;
  /** The graduate's short name: the sender on printed QR cards */
  host: string;
  /** The invite's own template (set on the invite info page): what "Default" means */
  defaultTemplate?: string;
  /** The owner's own HTML design is on: guests see it, so the 9:16 export uses it */
  ownDesign?: boolean;
  /** Date line for the 9:16 export of the own design, per language */
  when?: { vi: string; en: string };
};

/** A stored guest as the Guest shape used by the rest of the page */
const asGuest = (g: GuestLink): Guest => ({
  prefix: g.prefix,
  name: g.name,
  template: g.template || undefined,
  lang: isLang(g.lang) && g.lang !== "vi" ? g.lang : undefined,
});
const sameGuest = (a: Guest, b: Guest) =>
  a.prefix === b.prefix &&
  a.name === b.name &&
  (a.template ?? "") === (b.template ?? "") &&
  (a.lang ?? "vi") === (b.lang ?? "vi");

export default function Generator({
  path,
  shareTemplate,
  shareTemplateEn,
  lang,
  problems,
  monogram,
  ready,
  english,
  host,
  defaultTemplate,
  ownDesign = false,
  when = { vi: "", en: "" },
}: Props) {
  const t = adminText[lang].gen;
  // "Default" = the template set on the invite info page; name it so it's clear what guests on it see
  const defOpt = templateOptions.find(
    (x) => x.id === normalizeTemplateId(defaultTemplate),
  );
  const defLabel = defOpt
    ? `${t.default} (${optionText(defOpt, lang).label})`
    : t.default;
  const tplName = (id?: string) => {
    const o = templateOptions.find((x) => x.id === id);
    return o ? optionText(o, lang).label : defLabel;
  };
  const [tab, setTab] = useState<Tab>("one");
  const [origin, setOrigin] = useState("");
  const [prefix, setPrefix] = useState("anh");
  const [name, setName] = useState("");
  const [tpl, setTpl] = useState(""); // "" = default template
  const [cardLang, setCardLang] = useState<Lang>("vi");
  const [tone, setTone] = useState<"close" | "polite" | null>(null); // null = picked from the title
  const [custom, setCustom] = useState<string | null>(null); // edited message template, null = sample
  const [bulkLang, setBulkLang] = useState<Lang>("vi");
  const [bulkTpl, setBulkTpl] = useState(ready.length > 1 ? ROTATE : "");
  const [bulkText, setBulkText] = useState("");
  const [bulkPfx, setBulkPfx] = useState<Record<number, string>>({}); // per-line title overrides
  const [list, setList] = useState<GuestLink[] | null>(null); // guest list from the server
  const [sent, setSent] = useState<Set<string>>(new Set());
  const [sentSync, setSentSync] = useState(false); // marks stored on the account (all devices) rather than this browser
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [old, setOld] = useState<OldSaved[]>([]);
  const [error, setError] = useState<GuestError | null>(null);
  const [toast, setToast] = useState<{
    text: string;
    markId?: string;
    stay?: boolean;
  } | null>(null); // stay: until replaced
  const [canShare, setCanShare] = useState(false); // share sheet, offered on phones
  const [canCopyCard, setCanCopyCard] = useState(false); // card picture to the clipboard, offered on computers
  const [qrFor, setQrFor] = useState<GuestLink | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [focusId, setFocusId] = useState<string | null>(null); // guest picked in the list: the preview shows their card
  const [allTpl, setAllTpl] = useState(""); // template picked for "change all" ("" = default)
  const [picking, setPicking] = useState(false); // "Select to delete" mode on the guest list
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [openName, setOpenName] = useState("");
  const [openTpl, setOpenTpl] = useState("");
  const [openLang, setOpenLang] = useState<Lang>("vi");
  const [busy, startBusy] = useTransition();

  useEffect(() => {
    setOrigin(linkOrigin());
    if (path === "/") setOld(loadOld()); // links from the old browser history were all for the main invite

    // On a computer the share sheet's own Copy puts the picture (twice, on a Mac) over the copied message, so
    // computers get "Copy picture" instead: paste the picture, then the message
    const phone = matchMedia("(pointer: coarse)").matches;
    setCanShare(phone && typeof navigator.share === "function");
    setCanCopyCard(
      !phone &&
        typeof ClipboardItem !== "undefined" &&
        typeof navigator.clipboard?.write === "function",
    );
    loadGuests().then((r) => {
      if (r.ok) {
        setList(r.guests);
        const local = loadSent();
        if (!r.sentSync) {
          setSent(local);
          return;
        }
        setSentSync(true);
        const onServer = new Set(
          r.guests.filter((g) => g.sent_at).map((g) => g.id),
        );
        // Marks made in this browser before they were stored on the account: carry them over once
        const carry = r.guests
          .filter((g) => local.has(g.id) && !onServer.has(g.id))
          .map((g) => g.id);
        setSent(new Set([...onServer, ...carry]));
        if (carry.length)
          markGuestsSent(carry, true).then((m) => {
            if (m.ok) forgetLocalSent();
          });
        else if (local.size) forgetLocalSent();
      } else {
        setList([]);
        setError(r.error);
      }
    });
  }, []);

  useEffect(() => {
    if (!toast || toast.stay) return;
    const id = setTimeout(
      () => setToast(null),
      toast.markId ? 4000 : toast.text.length > 40 ? 5000 : 1800,
    );
    return () => clearTimeout(id);
  }, [toast]);

  function setSentFor(id: string, on: boolean) {
    const flip = (want: boolean) =>
      setSent((prev) => {
        const next = new Set(prev);
        if (want) next.add(id);
        else next.delete(id);
        if (!sentSync)
          try {
            localStorage.setItem(SENT_KEY, JSON.stringify([...next]));
          } catch {}
        return next;
      });
    flip(on);
    if (sentSync)
      markGuestsSent([id], on).then((r) => {
        if (r.ok) return;
        flip(!on); // not saved: put the mark back as it was
        setError(r.error);
      });
  }

  /* ---------- Messages ---------- */
  const autoTone = POLITE.includes(prefix.toLowerCase()) ? "polite" : "close";
  const curTone = tone ?? autoTone;
  const sample = (l: Lang, tn: "close" | "polite") =>
    tn === "polite"
      ? adminText[l].gen.politeTemplate
      : l === "en"
        ? shareTemplateEn
        : shareTemplate;
  const template = custom ?? sample(cardLang, curTone);
  const linkFor = (g: GuestLink) => `${origin}${path}?to=${g.token}`;
  // English invites name the guest without the Vietnamese title
  const fill = (tmpl: string, g: Guest, url: string) => {
    const en = g.lang === "en";
    const who = en ? guestNameEn(g) || label(g) : label(g);
    return tmpl
      .replaceAll("{guest}", who)
      .replaceAll("{call}", en ? who : g.prefix || g.name)
      .replaceAll("{link}", url);
  };
  /** Message for a guest in the list: the sample template in the tone that fits their title */
  const msgFor = (link: GuestLink) => {
    const g = asGuest(link);
    const l = g.lang ?? "vi";
    return fill(
      sample(l, POLITE.includes(g.prefix.toLowerCase()) ? "polite" : "close"),
      g,
      linkFor(link),
    );
  };

  const current = useMemo<Guest>(
    () => ({
      prefix: clean(prefix),
      name: clean(name),
      template: tpl || undefined,
      lang: cardLang === "vi" ? undefined : cardLang,
    }),
    [prefix, name, tpl, cardLang],
  );
  const hasCurrent =
    !!current.name || GROUPS.includes(current.prefix.toLowerCase());
  const existing =
    list?.find((g) => g.via !== "*" && sameGuest(asGuest(g), current)) ?? null;
  const previewMsg = fill(
    template,
    current.name || current.prefix
      ? current
      : { prefix: "", name: lang === "en" ? "friend" : "bạn" },
    existing ? linkFor(existing) : `${origin || "https://…"}${path}?to=…`,
  );

  /* ---------- Server ---------- */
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
  /** The current guest's link: the stored one if they were made already, otherwise make it now */
  function withCurrent(then: (g: GuestLink) => void) {
    if (!hasCurrent) return;
    if (existing) then(existing);
    else create([current], ([g]) => g && then(g));
  }

  async function copy(text: string, done: string, markId?: string) {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try {
        ok = document.execCommand("copy");
      } catch {}
      ta.remove();
    }
    setToast(
      ok
        ? {
            text: done,
            markId: markId && !sent.has(markId) ? markId : undefined,
          }
        : { text: t.copyFailed },
    );
  }

  const copyInvite = () =>
    withCurrent((g) =>
      copy(fill(template, current, linkFor(g)), t.copiedInvite, g.id),
    );
  const copyLinkOnly = () =>
    withCurrent((g) => copy(linkFor(g), t.copiedLink, g.id));
  /* Share sheet: the guest's 9:16 card with its QR code (as in Export), the message and the link in one go.
     Messenger's encrypted chats show no preview for the link, so the picture carries the invitation instead.
     Drawing the card takes a few seconds (longer on a phone), by which time the phone no longer lets the page open
     the share sheet. So the first tap makes the card, with a message that stays until it is done, and the guest's
     button turns into Send now; that tap shares at once. A card that can't be made is shared as message and link. */
  const cards = useRef(new Map<string, File>());
  const [cardState, setCardState] = useState<
    Record<string, "making" | "ready" | "failed">
  >({});
  const markCard = (token: string, st: "making" | "ready" | "failed") =>
    setCardState((m) => ({ ...m, [token]: st }));
  async function cardFile(g: GuestLink): Promise<File | null> {
    const have = cards.current.get(g.token);
    if (have) return have;
    markCard(g.token, "making");
    setToast({ text: t.makingCard, stay: true });
    try {
      const { blob } = await encode(await story(exp, g), "jpg");
      const f = new File([blob], `thiep-${slug(label(g))}.jpg`, {
        type: "image/jpeg",
      });
      cards.current.set(g.token, f);
      markCard(g.token, "ready");
      return f;
    } catch {
      markCard(g.token, "failed");
      return null;
    }
  }
  const sharing = useRef(false); // one share sheet (or one card being made) at a time
  async function shareGuest(g: GuestLink, text: string, l: Lang) {
    if (sharing.current) return;
    const title = adminText[l].gen.shareTitle;
    const file = cards.current.get(g.token);
    if (!file && cardState[g.token] !== "failed") {
      // First tap: make the card now, share on the next tap
      sharing.current = true;
      const made = await cardFile(g);
      sharing.current = false;
      setToast({ text: made ? t.shareReady : t.cardFailed });
      return;
    }
    sharing.current = true;
    try {
      // With a picture, apps often drop the url field, so the link goes in the text
      const withPic =
        file && navigator.canShare?.({ files: [file] })
          ? { title, text, files: [file] }
          : null;
      // Some apps (Zalo) keep only the picture, so the message is on the clipboard to paste after it
      let copied = false;
      if (withPic) {
        try {
          await navigator.clipboard.writeText(text);
          copied = true;
        } catch {}
      }
      try {
        await navigator.share(
          withPic ?? {
            title,
            text: text.replace(linkFor(g), "").trim(),
            url: linkFor(g),
          },
        );
        setToast({
          text: copied ? t.sharedPasteMsg : t.copied,
          markId: sent.has(g.id) ? undefined : g.id,
        });
      } catch (e) {
        if ((e as Error)?.name !== "AbortError")
          setToast({ text: t.shareFailed });
      }
    } finally {
      sharing.current = false;
    }
  }
  /** Label of a guest's Share button: Share, Making…, or Send now once their card is ready */
  const shareLabel = (g: GuestLink | null, idle: string) =>
    g && cardState[g.token] === "making"
      ? t.makingShort
      : g && cardState[g.token] === "ready"
        ? t.sendNow
        : idle;
  /** The card picture to the clipboard as PNG (what browsers accept), to paste into a chat */
  async function copyCard(g: GuestLink) {
    const png = (async () => {
      const f = await cardFile(g);
      if (!f) throw new Error("no picture");
      const bmp = await createImageBitmap(f);
      const c = document.createElement("canvas");
      c.width = bmp.width;
      c.height = bmp.height;
      c.getContext("2d")!.drawImage(bmp, 0, 0);
      return await new Promise<Blob>((ok, no) =>
        c.toBlob((b) => (b ? ok(b) : no(new Error("no png"))), "image/png"),
      );
    })();
    try {
      // The promise goes straight into the clipboard item, so the copy still counts as part of the click
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": png }),
      ]);
      setToast({ text: t.copiedCard });
    } catch {
      setToast({ text: t.copyFailed });
    }
  }
  const share = () =>
    withCurrent((g) =>
      shareGuest(g, fill(template, current, linkFor(g)), cardLang),
    );
  const openCard = () =>
    withCurrent((g) => window.open(linkFor(g), "_blank", "noopener"));

  function remakeOld() {
    const items = old.map(({ prefix: p, name: n, template: tp, lang: l }) => ({
      prefix: p,
      name: n,
      template: tp,
      lang: l,
    }));
    create(items, (gs) => {
      setToast({ text: t.remade(gs.length) });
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
      setSentFor(g.id, false);
    });
  }

  /** Delete the guests picked in "Select to delete" */
  function dropPicked() {
    const gone = (list ?? []).filter((g) => picked.has(g.id));
    if (!gone.length) return;
    const names =
      gone.slice(0, 5).map(label).join(", ") + (gone.length > 5 ? ", …" : "");
    if (!confirm(t.delPickedConfirm(gone.length, names))) return;
    setError(null);
    startBusy(async () => {
      const r = await removeGuests(gone.map((g) => g.id));
      if (!r.ok) return setError(r.error);
      const ids = new Set(gone.map((g) => g.id));
      setList((l) => (l ?? []).filter((x) => !ids.has(x.id)));
      setSent((s0) => new Set([...s0].filter((id) => !ids.has(id))));
      setPicked(new Set());
      setPicking(false);
      setToast({ text: t.deleted(gone.length) });
    });
  }
  const togglePick = (id: string) =>
    setPicked((s0) => {
      const n = new Set(s0);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  /** New link for a guest: the old one stops opening their card */
  function revoke(g: GuestLink) {
    if (!confirm(t.revokeConfirm(label(g)))) return;
    startBusy(async () => {
      const r = await reissueGuest(g.id);
      if (!r.ok) {
        setError(r.error);
        return;
      }
      const fresh = r.guests[0];
      setList((l) => (l ?? []).map((x) => (x.id === g.id ? fresh : x)));
      setQrFor(fresh);
      setSentFor(g.id, false);
      setToast({ text: t.revoked(label(g)) });
    });
  }

  /** Another template for a guest; the link already sent opens it too (same guest, same link version) */
  function retemplate(g: GuestLink, template: string) {
    if ((normalizeTemplateId(g.template) ?? "") === template) return;
    startBusy(async () => {
      const r = await changeGuestTemplate(g.id, template);
      if (!r.ok) {
        setError(r.error);
        return;
      }
      const fresh = r.guests[0];
      setList((l) => (l ?? []).map((x) => (x.id === g.id ? fresh : x)));
      setToast({
        text: t.tplChanged(label(g), tplName(template || undefined)),
      });
    });
  }

  /** One template for every guest shown (list filter and search apply), or a random one each */
  function retemplateAll(guests: GuestLink[], random: boolean) {
    if (!guests.length) return;
    const pool = ready.filter((id) => templateOptions.some((o) => o.id === id));
    if (random && pool.length < 2) return;
    if (
      !confirm(
        random
          ? t.allRandomConfirm(guests.length)
          : t.allConfirm(guests.length, tplName(allTpl || undefined)),
      )
    )
      return;
    // Random: shuffle the ready templates and deal them out in turn, reshuffling each round, so every style is used
    // about as often and two guests next to each other rarely share one
    let deck: string[] = [];
    const items = guests.map((g) => {
      if (!random) return { id: g.id, template: allTpl };
      if (!deck.length) {
        deck = [...pool];
        for (let i = deck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [deck[i], deck[j]] = [deck[j], deck[i]];
        }
      }
      return { id: g.id, template: deck.pop()! };
    });
    startBusy(async () => {
      const r = await changeGuestTemplates(items);
      if (!r.ok) {
        setError(r.error);
        return;
      }
      const fresh = new Map(r.guests.map((x) => [x.id, x]));
      setList((l) => (l ?? []).map((x) => fresh.get(x.id) ?? x));
      setToast({
        text: random
          ? t.allRandomDone(
              r.guests.length,
              new Set(items.map((x) => x.template)).size,
            )
          : t.allDone(r.guests.length, tplName(allTpl || undefined)),
      });
    });
  }

  /* ---------- Paste a list ---------- */
  const parsed = useMemo(() => {
    const seen = new Set<string>();
    return bulkText
      .split("\n")
      .slice(0, 200)
      .map((line, i) => ({ i, g: parseGuestLine(line) }))
      .filter(({ g }) => g.name || g.prefix)
      .map(({ i, g }) => {
        const p = bulkPfx[i] ?? g.prefix;
        const key = `${p.toLowerCase()}|${g.name.toLowerCase()}`;
        const dup =
          seen.has(key) ||
          !!list?.some(
            (x) => `${x.prefix.toLowerCase()}|${x.name.toLowerCase()}` === key,
          );
        seen.add(key);
        return { i, prefix: p, name: g.name, dup };
      });
  }, [bulkText, bulkPfx, list]);
  const fresh = parsed.filter((r) => !r.dup);

  function addAll() {
    if (!fresh.length) {
      setToast({ text: t.noNames });
      return;
    }
    const items = fresh.map((r, i) => ({
      prefix: r.prefix,
      name: r.name,
      template:
        bulkTpl === ROTATE && ready.length
          ? ready[i % ready.length]
          : bulkTpl === ROTATE
            ? undefined
            : bulkTpl || undefined,
      lang: bulkLang === "vi" ? undefined : bulkLang,
    }));
    create(items, (gs) => {
      setBulkText("");
      setBulkPfx({});
      setToast({ text: t.made(gs.length) });
      setTab("list");
    });
  }

  /* ---------- Open links ---------- */
  const openLinks = (list ?? []).filter((g) => g.via === "*");
  function makeOpen() {
    if (!openName.trim()) return;
    setError(null);
    startBusy(async () => {
      const r = await createOpenLink(openName, openTpl, openLang);
      if (!r.ok) return setError(r.error);
      setList((l) => [...r.guests, ...(l ?? [])]);
      setOpenName("");
      setToast({ text: t.openMade });
    });
  }

  /* ---------- Guest list ---------- */
  // People only: open links are listed on their own tab
  const all = (list ?? []).filter((g) => g.via !== "*");
  const sentCount = all.filter((g) => sent.has(g.id)).length;
  const shown = all.filter((g) => {
    if (filter === "todo" && sent.has(g.id)) return false;
    if (filter === "sent" && !sent.has(g.id)) return false;
    const needle = q.trim().toLowerCase();
    return !needle || label(g).toLowerCase().includes(needle);
  });

  const site: Record<string, string> = path === "/" ? {} : { u: path.slice(1) };
  const exp: Exp = {
    lang,
    host,
    label,
    who: (g) =>
      asGuest(g).lang === "en" ? guestNameEn(asGuest(g)) || label(g) : label(g),
    cardLang: (g) => asGuest(g).lang ?? "vi",
    link: linkFor,
    og: (g, scale) =>
      `/og?${new URLSearchParams({ ...(g.template ? { t: g.template } : {}), to: g.token, ...(asGuest(g).lang === "en" ? { lang: "en" } : {}), ...site, ...(scale > 1 ? { scale: String(scale) } : {}) })}`,
    story: (g) =>
      `/og/poster?${new URLSearchParams({ ...(g.template ? { t: g.template } : {}), to: g.token, ...(asGuest(g).lang === "en" ? { lang: "en" } : {}), ...site })}`,
    frame: (g) =>
      ownDesign
        ? `/frame?${new URLSearchParams({ to: g.token, ...site })}`
        : null,
    when: (g) => (asGuest(g).lang === "en" ? when.en : when.vi),
  };
  // On the guest list the preview shows the guest picked there (the first one shown until one is picked)
  const focused =
    tab === "list"
      ? (shown.find((g) => g.id === focusId) ?? shown[0] ?? null)
      : tab === "open"
        ? (openLinks[0] ?? null)
        : null;
  const focusTpl = focused ? (normalizeTemplateId(focused.template) ?? "") : "";
  const focusLang: Lang =
    focused && asGuest(focused).lang === "en" ? "en" : "vi";
  // Admin look follows the template of the guest being previewed ("" = the invite's default)
  useThemePreview(
    tab === "one" ? tpl || null : focused ? focusTpl || null : null,
  );
  const ogSrc = focused
    ? `/og?${new URLSearchParams({ ...(focusTpl ? { t: focusTpl } : {}), to: focused.token, ...(focusLang === "en" ? { lang: "en" } : {}), ...site })}`
    : existing
      ? `/og?${new URLSearchParams({ t: tpl || existing.template || "", to: existing.token, ...(cardLang === "en" ? { lang: "en" } : {}), ...site })}`
      : `/og?${new URLSearchParams({ t: tpl, ...(cardLang === "en" ? { lang: "en" } : {}), ...site })}`;

  return (
    <>
      <header className={s.header}>
        <div className={s.hd}>
          <span className={s.mono} aria-hidden="true">
            {monogram}
          </span>
          <div>
            <h1>{t.sendTitle}</h1>
            <p>{t.sendIntro}</p>
          </div>
          <div className={s.stat}>
            <b>
              {sentCount}/{all.length}
            </b>
            {t.sentStat}
          </div>
        </div>
      </header>

      <main className={`${s.main} ${s.wide}`}>
        {(problems.length > 0 || error) && (
          <div className={`${s.warn} ${s.span}`} role="alert">
            {[...new Set([...problems, ...(error ? [error] : [])])].map(
              (code) => (
                <p key={code}>{t.errors[code]}</p>
              ),
            )}
          </div>
        )}

        <section className={`${s.section} ${s.card}`} aria-label={t.title}>
          <div className={s.tabs} role="tablist">
            {(
              [
                ["one", t.one],
                ["many", t.tabMany],
                ["list", t.tabGuests],
                ["open", t.tabOpen],
              ] as const
            ).map(([id, text]) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`t-${id}`}
                aria-selected={tab === id}
                aria-controls={`p-${id}`}
                onClick={() => setTab(id)}
              >
                {text}
                {id === "list" && <span className={s.n}>{all.length}</span>}
              </button>
            ))}
          </div>

          {tab === "one" && (
            <div
              className={s.pane}
              id="p-one"
              role="tabpanel"
              aria-labelledby="t-one"
            >
              <span className={s.lbl} id="l-pfx">
                {t.callAs}
              </span>
              <div className={s.chips} role="group" aria-labelledby="l-pfx">
                {CHIPS.map((p) => (
                  <button
                    key={p || "none"}
                    type="button"
                    aria-pressed={prefix === p}
                    onClick={() => setPrefix(p)}
                  >
                    {p || t.noTitle}
                  </button>
                ))}
                <input
                  className={s.pfxOther}
                  list="prefixes"
                  aria-label={t.prefix}
                  placeholder="…"
                  value={CHIPS.includes(prefix) ? "" : prefix}
                  onChange={(e) => setPrefix(e.target.value)}
                />
                <datalist id="prefixes">
                  {PREFIXES.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>
              </div>
              <label className={s.lbl} htmlFor="g-name">
                {t.name}
              </label>
              <div className={s.namerow}>
                {prefix && <span className={s.pfx}>{prefix}</span>}
                <input
                  id="g-name"
                  className={s.big}
                  maxLength={60}
                  autoComplete="off"
                  placeholder="Tuấn"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className={s.pair}>
                <label>
                  {t.template}
                  <select value={tpl} onChange={(e) => setTpl(e.target.value)}>
                    <option value="">{defLabel}</option>
                    {templateOptions.map((o) => (
                      <option
                        key={o.id}
                        value={o.id}
                        disabled={!ready.includes(o.id)}
                      >
                        {optionText(o, lang).label}
                        {ready.includes(o.id) ? "" : ` (${t.notReady})`}
                      </option>
                    ))}
                  </select>
                </label>
                {english && (
                  <label>
                    {t.lang}
                    <LangSelect value={cardLang} onChange={setCardLang} />
                  </label>
                )}
              </div>
              {ready.length < templateOptions.length && (
                <p className={s.hint}>
                  {t.notReadyHint(templateOptions.length - ready.length)}
                </p>
              )}
              <div className={s.tone}>
                <div className={s.seg} role="group" aria-label={t.toneLabel}>
                  {(["close", "polite"] as const).map((tn) => (
                    <button
                      key={tn}
                      type="button"
                      aria-pressed={curTone === tn}
                      onClick={() => setTone(tn)}
                    >
                      {tn === "close" ? t.toneClose : t.tonePolite}
                    </button>
                  ))}
                </div>
                {tone === null && <span className={s.auto}>{t.toneAuto}</span>}
              </div>
              <label className={s.lbl} htmlFor="g-msg">
                {t.msgLabel}
              </label>
              <textarea
                id="g-msg"
                rows={4}
                className={s.msg}
                value={template}
                onChange={(e) => setCustom(e.target.value)}
              />
              <p className={s.hint} style={{ margin: "6px 0 0" }}>
                {t.msgHint}
              </p>
              {custom !== null && (
                <button
                  type="button"
                  className={s.reset}
                  onClick={() => setCustom(null)}
                >
                  {t.resetMsg}
                </button>
              )}
              <div className={s.acts}>
                <button
                  type="button"
                  className={`${s.go} ${s.main1}`}
                  disabled={!hasCurrent || busy}
                  onClick={copyInvite}
                >
                  {busy ? t.making : t.copyInvite}
                </button>
                {canShare && (
                  <button
                    type="button"
                    className={s.main1}
                    disabled={
                      !hasCurrent ||
                      busy ||
                      (!!existing && cardState[existing.token] === "making")
                    }
                    onClick={share}
                  >
                    {shareLabel(existing, t.share)}
                  </button>
                )}
                {canCopyCard && existing && (
                  <button
                    type="button"
                    className={s.sm}
                    disabled={busy}
                    onClick={() => copyCard(existing)}
                  >
                    {t.copyCard}
                  </button>
                )}
                <button
                  type="button"
                  className={s.sm}
                  disabled={!hasCurrent || busy}
                  onClick={copyLinkOnly}
                >
                  {t.copyLink}
                </button>
                <button
                  type="button"
                  className={s.sm}
                  disabled={!hasCurrent || busy}
                  onClick={openCard}
                >
                  {t.openCard}
                </button>
                {existing && (
                  <button
                    type="button"
                    className={s.sm}
                    onClick={() => setQrFor(existing)}
                  >
                    QR
                  </button>
                )}
              </div>
              <p className={s.linkline}>
                {existing ? <code>{linkFor(existing)}</code> : t.linkPending}
              </p>
            </div>
          )}

          {tab === "many" && (
            <div
              className={s.pane}
              id="p-many"
              role="tabpanel"
              aria-labelledby="t-many"
            >
              <h2>{t.pasteTitle}</h2>
              <p className={s.hint}>{t.manyHint}</p>
              <div className={s.pair}>
                <label>
                  {t.template}
                  <select
                    value={bulkTpl}
                    onChange={(e) => setBulkTpl(e.target.value)}
                  >
                    {ready.length > 1 && (
                      <option value={ROTATE}>
                        {ready.length < templateOptions.length
                          ? t.rotateN(ready.length)
                          : t.rotate}
                      </option>
                    )}
                    <option value="">{defLabel}</option>
                    {templateOptions.map((o) => (
                      <option
                        key={o.id}
                        value={o.id}
                        disabled={!ready.includes(o.id)}
                      >
                        {optionText(o, lang).label}
                        {ready.includes(o.id) ? "" : ` (${t.notReady})`}
                      </option>
                    ))}
                  </select>
                </label>
                {english && (
                  <label>
                    {t.lang}
                    <LangSelect value={bulkLang} onChange={setBulkLang} />
                  </label>
                )}
              </div>
              <label
                className={s.lbl}
                htmlFor="g-bulk"
                style={{ marginTop: 14 }}
              >
                {t.pasteLabel}
              </label>
              <textarea
                id="g-bulk"
                rows={6}
                placeholder={"anh Tuấn\nchị Lan\nMinh Thư"}
                value={bulkText}
                onChange={(e) => {
                  setBulkText(e.target.value);
                  setBulkPfx({});
                }}
              />
              {parsed.length > 0 && (
                <div className={s.parsed}>
                  {parsed.map((r) => (
                    <div key={r.i} className={s.prow}>
                      <select
                        aria-label={`${t.prefix}: ${r.name}`}
                        value={r.prefix}
                        onChange={(e) =>
                          setBulkPfx((m) => ({ ...m, [r.i]: e.target.value }))
                        }
                      >
                        <option value="">{t.noTitle}</option>
                        {[
                          ...new Set([...PREFIXES, r.prefix].filter(Boolean)),
                        ].map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                      <span className={s.nm}>{r.name}</span>
                      {r.dup ? (
                        <span className={s.dup}>{t.dupe}</span>
                      ) : (
                        <span />
                      )}
                    </div>
                  ))}
                </div>
              )}
              <div className={s.sum}>
                <span>
                  {parsed.length
                    ? t.bulkSum(fresh.length, parsed.length - fresh.length)
                    : ""}
                </span>
                <button
                  type="button"
                  className={s.go}
                  onClick={addAll}
                  disabled={busy || !fresh.length}
                >
                  {busy ? t.making : t.addAll}
                </button>
              </div>
            </div>
          )}

          {tab === "open" && (
            <div
              className={s.pane}
              id="p-open"
              role="tabpanel"
              aria-labelledby="t-open"
            >
              <h2>{t.openTitle}</h2>
              <p className={s.hint}>{t.openHint}</p>
              <label className={s.lbl} htmlFor="o-name">
                {t.openName}
              </label>
              <input
                id="o-name"
                className={s.big}
                maxLength={60}
                autoComplete="off"
                placeholder={t.openNamePh}
                value={openName}
                onChange={(e) => setOpenName(e.target.value)}
              />
              <div className={s.pair}>
                <label>
                  {t.template}
                  <select
                    value={openTpl}
                    onChange={(e) => setOpenTpl(e.target.value)}
                  >
                    <option value="">{defLabel}</option>
                    {templateOptions.map((o) => (
                      <option
                        key={o.id}
                        value={o.id}
                        disabled={!ready.includes(o.id)}
                      >
                        {optionText(o, lang).label}
                        {ready.includes(o.id) ? "" : ` (${t.notReady})`}
                      </option>
                    ))}
                  </select>
                </label>
                {english && (
                  <label>
                    {t.lang}
                    <LangSelect value={openLang} onChange={setOpenLang} />
                  </label>
                )}
              </div>
              <div className={s.acts}>
                <button
                  type="button"
                  className={`${s.go} ${s.main1}`}
                  disabled={!openName.trim() || busy}
                  onClick={makeOpen}
                >
                  {busy ? t.making : t.openMake}
                </button>
              </div>
              {list !== null && !openLinks.length ? (
                <p className={s.empty}>{t.openNone}</p>
              ) : (
                <ul className={s.gl}>
                  {openLinks.map((g) => (
                    <li key={g.id} className={s.openRow}>
                      <span className={s.who}>
                        <b>{label(g)}</b>
                        <small>
                          {tplName(normalizeTemplateId(g.template))}
                          {g.lang === "en" ? " · EN" : ""} ·{" "}
                          {t.openJoined(
                            all.filter((x) => x.via === g.id).length,
                          )}
                        </small>
                        <code className={s.openUrl}>{linkFor(g)}</code>
                      </span>
                      <span className={s.ra}>
                        <button
                          type="button"
                          className={s.sm}
                          onClick={() => copy(linkFor(g), t.copiedLink)}
                        >
                          {t.copy}
                        </button>
                        <button
                          type="button"
                          className={s.sm}
                          onClick={() => setQrFor(g)}
                          aria-label={t.expOf(label(g))}
                        >
                          {t.exp}
                        </button>
                        <button
                          type="button"
                          className={s.sm}
                          disabled={busy}
                          onClick={() => drop(g)}
                          aria-label={t.delOf(label(g))}
                        >
                          {t.del}
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {openLinks.length > 0 && (
                <p className={s.hint} style={{ marginTop: 10 }}>
                  <a href={`/admin/stats`}>{t.openStats}</a>
                </p>
              )}
            </div>
          )}

          {tab === "list" && (
            <div
              className={s.pane}
              id="p-list"
              role="tabpanel"
              aria-labelledby="t-list"
            >
              <div className={s.prog}>
                <div className={s.pt}>
                  <span>{t.sentOf(sentCount, all.length)}</span>
                  <span>{t.left(all.length - sentCount)}</span>
                </div>
                <div className={s.bar}>
                  <i
                    style={{
                      width: all.length
                        ? `${(sentCount / all.length) * 100}%`
                        : 0,
                    }}
                  />
                </div>
              </div>
              {old.length > 0 && (
                <div className={s.old}>
                  <p>{t.oldNote(old.length)}</p>
                  <button
                    type="button"
                    className={s.sm}
                    disabled={busy}
                    onClick={remakeOld}
                  >
                    {t.remakeOld(old.length)}
                  </button>
                </div>
              )}
              <div className={s.tools}>
                <input
                  type="search"
                  placeholder={t.search}
                  aria-label={t.search}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
                <button
                  type="button"
                  className={s.sm}
                  disabled={!shown.length}
                  onClick={() =>
                    copy(
                      shown.map((g) => `${label(g)}: ${linkFor(g)}`).join("\n"),
                      t.copiedAll(shown.length),
                    )
                  }
                >
                  {t.copyAll}
                </button>
                <button
                  type="button"
                  className={s.sm}
                  disabled={!shown.length}
                  onClick={() => setBulkOpen(true)}
                >
                  {t.bulk}
                </button>
                <button
                  type="button"
                  className={s.sm}
                  aria-pressed={picking}
                  disabled={!all.length && !picking}
                  onClick={() => {
                    setPicking((v) => !v);
                    setPicked(new Set());
                  }}
                >
                  {picking ? t.cancel : t.pick}
                </button>
              </div>
              {picking && (
                <div className={s.pickBar} role="region" aria-label={t.pick}>
                  <span aria-live="polite">{t.picked(picked.size)}</span>
                  <button
                    type="button"
                    className={s.sm}
                    disabled={!shown.length}
                    onClick={() => setPicked(new Set(shown.map((g) => g.id)))}
                  >
                    {t.pickAll(shown.length)}
                  </button>
                  {picked.size > 0 && (
                    <button
                      type="button"
                      className={s.sm}
                      onClick={() => setPicked(new Set())}
                    >
                      {t.pickNone}
                    </button>
                  )}
                  <button
                    type="button"
                    className={`${s.sm} ${s.danger}`}
                    disabled={!picked.size || busy}
                    onClick={dropPicked}
                  >
                    {t.delPicked(picked.size)}
                  </button>
                </div>
              )}
              <div className={s.allTpl}>
                <label>
                  <span>{t.allTpl}</span>
                  <select
                    value={allTpl}
                    onChange={(e) => setAllTpl(e.target.value)}
                    disabled={busy}
                  >
                    <option value="">{defLabel}</option>
                    {templateOptions.map((o) => (
                      <option
                        key={o.id}
                        value={o.id}
                        disabled={!ready.includes(o.id)}
                      >
                        {optionText(o, lang).label}
                        {ready.includes(o.id) ? "" : ` (${t.notReady})`}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  className={s.sm}
                  disabled={busy || !shown.length}
                  onClick={() => retemplateAll(shown, false)}
                >
                  {t.allApply(shown.length)}
                </button>
                <button
                  type="button"
                  className={s.sm}
                  disabled={busy || !shown.length || ready.length < 2}
                  onClick={() => retemplateAll(shown, true)}
                >
                  {t.allRandom}
                </button>
              </div>
              <div className={s.filt} role="group" aria-label={t.fAll}>
                {(
                  [
                    ["all", t.fAll],
                    ["todo", t.fTodo],
                    ["sent", t.fSent],
                  ] as const
                ).map(([f, text]) => (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={filter === f}
                    onClick={() => setFilter(f)}
                  >
                    {text}
                  </button>
                ))}
              </div>
              {list === null ? (
                <p className={s.empty}>{t.loading}</p>
              ) : all.length === 0 ? (
                <p className={s.empty}>{t.empty}</p>
              ) : shown.length === 0 ? (
                <p className={s.empty}>{t.noMatch}</p>
              ) : (
                <ul className={s.gl}>
                  {shown.map((g) => {
                    const on = sent.has(g.id);
                    return (
                      <li
                        key={g.id}
                        className={
                          [
                            on ? s.sent : "",
                            focused?.id === g.id ? s.focus : "",
                          ]
                            .filter(Boolean)
                            .join(" ") || undefined
                        }
                        onClick={() => setFocusId(g.id)}
                      >
                        {picking ? (
                          <button
                            type="button"
                            className={`${s.chk} ${s.pickChk}`}
                            aria-pressed={picked.has(g.id)}
                            aria-label={t.pickOf(label(g))}
                            onClick={(e) => (
                              e.stopPropagation(),
                              togglePick(g.id)
                            )}
                          >
                            {picked.has(g.id) && (
                              <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="3"
                                aria-hidden="true"
                              >
                                <path d="M5 12l5 5L20 7" />
                              </svg>
                            )}
                          </button>
                        ) : (
                          <button
                            type="button"
                            className={s.chk}
                            aria-pressed={on}
                            aria-label={t.toggleSent(label(g))}
                            onClick={() => setSentFor(g.id, !on)}
                          >
                            {on && (
                              <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="3"
                                aria-hidden="true"
                              >
                                <path d="M5 12l5 5L20 7" />
                              </svg>
                            )}
                          </button>
                        )}
                        <span className={s.who}>
                          <button
                            type="button"
                            className={s.whoBtn}
                            aria-current={
                              focused?.id === g.id ? "true" : undefined
                            }
                            aria-label={t.pvShow(label(g))}
                            onClick={() => setFocusId(g.id)}
                          >
                            {label(g)}
                          </button>
                          <small>
                            <select
                              className={s.rowTpl}
                              value={
                                templateOptions.find(
                                  (o) =>
                                    o.id === normalizeTemplateId(g.template),
                                )?.id ?? ""
                              }
                              disabled={busy}
                              aria-label={t.tplOf(label(g))}
                              onChange={(e) => retemplate(g, e.target.value)}
                            >
                              <option value="">{defLabel}</option>
                              {templateOptions.map((o) => (
                                <option
                                  key={o.id}
                                  value={o.id}
                                  disabled={
                                    !ready.includes(o.id) &&
                                    o.id !== normalizeTemplateId(g.template)
                                  }
                                >
                                  {optionText(o, lang).label}
                                  {ready.includes(o.id)
                                    ? ""
                                    : ` (${t.notReady})`}
                                </option>
                              ))}
                            </select>
                            {g.lang === "en" ? " · EN" : ""}
                            {g.via ? ` · ${t.viaOpen}` : ""}
                          </small>
                        </span>
                        <span className={s.ra}>
                          <button
                            type="button"
                            className={s.sm}
                            onClick={() =>
                              copy(msgFor(g), t.copiedWithMsg, g.id)
                            }
                          >
                            {t.copy}
                          </button>
                          {canShare && (
                            <button
                              type="button"
                              className={s.sm}
                              disabled={cardState[g.token] === "making"}
                              onClick={() =>
                                shareGuest(
                                  g,
                                  msgFor(g),
                                  asGuest(g).lang ?? "vi",
                                )
                              }
                              aria-label={t.shareOf(label(g))}
                            >
                              {shareLabel(g, t.shareRow)}
                            </button>
                          )}
                          {canCopyCard && (
                            <button
                              type="button"
                              className={s.sm}
                              onClick={() => copyCard(g)}
                              aria-label={t.copyCardOf(label(g))}
                            >
                              {t.copyCard}
                            </button>
                          )}
                          <button
                            type="button"
                            className={s.sm}
                            onClick={() => setQrFor(g)}
                            aria-label={t.expOf(label(g))}
                          >
                            {t.exp}
                          </button>
                          <button
                            type="button"
                            className={s.sm}
                            disabled={busy}
                            onClick={() => drop(g)}
                            aria-label={t.delOf(label(g))}
                          >
                            {t.del}
                          </button>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
              {list !== null && (
                <p className={s.hint} style={{ marginTop: 10 }}>
                  {sentSync ? t.sentNote : t.sentNoteLocal}
                </p>
              )}
            </div>
          )}
        </section>

        <aside className={s.aside}>
          <section className={`${s.section} ${s.pv}`} aria-label={t.pvTitle}>
            <div className={s.pvh}>
              <h2>{t.pvTitle}</h2>
              <span>
                {focused
                  ? t.pvOf(label(focused), tplName(focusTpl || undefined))
                  : t.pvLive}
              </span>
            </div>
            <div className={s.stage}>
              <IntroPreview
                template={focused ? focusTpl : tpl}
                prefix={focused ? focused.prefix : clean(prefix)}
                name={
                  focused
                    ? focusLang === "en"
                      ? guestNameEn(asGuest(focused)) || focused.name
                      : focused.name
                    : clean(name) || (cardLang === "en" ? "Alex" : "Tuấn")
                }
                lang={focused ? focusLang : cardLang}
                replayLabel={t.replay}
                title={t.pvTitle}
              />
              <p>{t.pvFirst}</p>
            </div>
          </section>
          <section className={`${s.section} ${s.pv}`} aria-label={t.chatTitle}>
            <div className={s.pvh}>
              <h2>{t.chatTitle}</h2>
              <span>{t.chatApps}</span>
            </div>
            <div className={s.chat}>
              <span className={s.from}>{t.chatFrom}</span>
              <div className={s.bub}>
                {focused ? msgFor(focused) : previewMsg}
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className={s.og}
                src={ogSrc}
                alt=""
                width={1200}
                height={630}
                loading="lazy"
              />
            </div>
          </section>
        </aside>
      </main>

      {tab === "one" && (
        <div className={s.dock}>
          <button
            type="button"
            className={s.go}
            disabled={!hasCurrent || busy}
            onClick={copyInvite}
          >
            {busy ? t.making : t.copyInvite}
          </button>
          {canShare && (
            <button
              type="button"
              disabled={
                !hasCurrent ||
                busy ||
                (!!existing && cardState[existing.token] === "making")
              }
              onClick={share}
              aria-label={shareLabel(existing, t.share)}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M12 3v13M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
              </svg>
            </button>
          )}
        </div>
      )}

      {qrFor && (
        <GuestExport
          e={exp}
          g={qrFor}
          onClose={() => setQrFor(null)}
          onRevoke={() => revoke(qrFor)}
          revoking={busy}
        />
      )}
      {bulkOpen && (
        <BulkExport e={exp} guests={shown} onClose={() => setBulkOpen(false)} />
      )}
      <div
        className={`${s.toast} ${toast ? s.on : ""}`}
        role="status"
        aria-live="polite"
      >
        {toast?.text}
        {toast?.markId && (
          <button
            type="button"
            onClick={() => {
              setSentFor(toast.markId!, true);
              setToast(null);
            }}
          >
            {t.markSent}
          </button>
        )}
      </div>
    </>
  );
}

/** Language of a guest's invite: Vietnamese or English, each named in its own language */
function LangSelect({
  value,
  onChange,
}: {
  value: Lang;
  onChange: (l: Lang) => void;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value === "en" ? "en" : "vi")}
    >
      <option value="vi">{common.vi.langName}</option>
      <option value="en">{common.en.langName}</option>
    </select>
  );
}
