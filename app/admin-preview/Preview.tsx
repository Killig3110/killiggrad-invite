"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Invite } from "@/lib/invite";
import type { Lang } from "@/lib/i18n";
import { buildView, localizeInvite, type InviteView } from "@/lib/view";
import { isEmpty, needsOf, type NeedKey } from "@/lib/requirements";
import { getTemplate } from "@/templates";

export type PreviewMessage = {
  type: "kg-preview";
  invite: Invite;
  template: string;
  lang: Lang;
  prefix: string;
  name: string;
  selected?: string | null; // edit mode: the field being edited, outlined on the card
  intro?: number; // Send invites page: show the opening screen again; bump the number to replay it
  ui?: Lang; // edit mode: language of the "+ Add photo" placeholders
};
/** The Send invites page has no draft content, so it may leave the invite out and keep the saved one */
export type IntroMessage = Omit<PreviewMessage, "invite"> & { invite?: Invite; intro: number };
/** Sent to the parent page in edit mode when a text or photo on the card is clicked */
export type PickMessage = { type: "kg-pick"; key: string };

/* ---------- Edit mode: empty spots become visible, clickable placeholders ----------
   An empty photo becomes a dashed "+ Main photo" picture, an empty text "‹Full name›", and the album is padded up to
   the number of photos the template shows. Each photo also carries its slot (kg), which Pic writes as data-kgslot. */
const HOLD: Record<Lang, { texts: Partial<Record<NeedKey, string>>; portrait: string; stamp: string; photo: (i: number) => string }> = {
  vi: {
    texts: {
      "graduate.name": "Họ và tên",
      "graduate.shortName": "Tên gọi",
      "graduate.degree": "Ngành học",
      "graduate.school": "Tên trường",
      "graduate.classOf": "Khoá",
      "event.venue": "Hội trường",
      "event.address": "Địa chỉ",
      "event.city": "Thành phố",
      message: "Lời mời ngắn",
      letter: "Lá thư cuối thiệp",
    },
    portrait: "Ảnh chính",
    stamp: "Ảnh con tem",
    photo: (i) => `Ảnh ${i}`,
  },
  en: {
    texts: {
      "graduate.name": "Full name",
      "graduate.shortName": "Short name",
      "graduate.degree": "Degree",
      "graduate.school": "School",
      "graduate.classOf": "Year",
      "event.venue": "Venue",
      "event.address": "Address",
      "event.city": "City",
      message: "Short invitation",
      letter: "Closing letter",
    },
    portrait: "Main photo",
    stamp: "Stamp photo",
    photo: (i) => `Photo ${i}`,
  },
};

function holder(label: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800"><rect width="800" height="800" fill="#f3ead9"/><rect x="24" y="24" width="752" height="752" rx="28" fill="none" stroke="#c08a4a" stroke-width="10" stroke-dasharray="34 22"/><text x="400" y="380" text-anchor="middle" font-family="system-ui,sans-serif" font-size="120" fill="#a8402c">+</text><text x="400" y="480" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="64" fill="#7a5a3a">${label}</text></svg>`;
  return "data:image/svg+xml," + encodeURIComponent(svg);
}

function withPlaceholders(inv: Invite, template: string, ui: Lang): Invite {
  const h = HOLD[ui];
  const out: Invite = structuredClone(inv);
  for (const [key, label] of Object.entries(h.texts) as [NeedKey, string][]) {
    if (!isEmpty(inv, key)) continue;
    const text = `‹${label}›`;
    if (key === "message" || key === "letter") out[key] = text;
    else {
      const [a, b] = key.split(".") as ["graduate" | "event", string];
      (out[a] as Record<string, unknown>)[b] = text;
    }
  }
  if (!out.photos.portrait.src) out.photos.portrait = { src: holder(h.portrait), position: "50% 50%" };
  if (!out.photos.stamp) out.photos.stamp = holder(h.stamp);
  const want = needsOf(template).photos;
  const gallery = out.photos.gallery.map((g, i) => (g.src ? g : { ...g, src: holder(h.photo(i + 1)) }));
  for (let i = gallery.length; i < want; i++) gallery.push({ src: holder(h.photo(i + 1)), caption: "" });
  out.photos.gallery = gallery.map((g, i) => ({ ...g, kg: `photo:g:${i}` }));
  (out.photos.portrait as { kg?: string }).kg = "photo:portrait";
  return out;
}

/* ---------- Edit mode: find which content field each piece of the card shows ----------
   Templates are not instrumented. Instead, after each render we match the text of every element (and the src of every image)
   against the content values, and tag the element with data-kg="<field>". Clicking a tagged element tells the parent page. */
type Entry = { key: string; text: string; exact: boolean };

function entriesFor(inv: Invite, v: InviteView): Entry[] {
  const e = (key: string, text: string | undefined) =>
    text && text.trim()
      ? [{ key, text: norm(text), exact: norm(text).length < 6 }]
      : [];
  return [
    ...e("graduate.name", inv.graduate.name),
    ...e("graduate.shortName", inv.graduate.shortName),
    ...e("graduate.degree", inv.graduate.degree),
    ...e("graduate.school", inv.graduate.school),
    ...e("graduate.classOf", inv.graduate.classOf),
    ...e("event.venue", inv.event.venue),
    ...e("event.address", inv.event.address),
    ...e("event.city", inv.event.city),
    ...e("message", v.message),
    ...e("letter", v.letter),
    ...e("event.start", v.date.short),
    ...e("event.start", `${v.date.weekday}, ${v.date.short}`),
    ...e("event.start", v.date.weekday),
    ...e("event.start", v.date.time),
    ...e("event.start", `${v.date.time} ${v.date.daypart}`),
    ...e("event.start", v.date.stamp),
    ...inv.photos.gallery.flatMap((g, i) => e(`photo:g:${i}`, g.caption)),
  ];
}
const norm = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();

function ownText(el: Element) {
  let t = "";
  for (const n of el.childNodes)
    if (n.nodeType === Node.TEXT_NODE) t += n.textContent;
  return norm(t);
}

function matchText(own: string, entries: Entry[]) {
  let best: Entry | null = null;
  let score = 0;
  for (const en of entries) {
    let s = 0;
    if (own === en.text) s = 1000 + en.text.length;
    else if (!en.exact && en.text.length >= 4 && own.includes(en.text))
      s = en.text.length;
    else if (own.length >= 12 && en.text.includes(own)) s = own.length; // a paragraph of a longer text
    if (s > score) {
      score = s;
      best = en;
    }
  }
  return best?.key ?? null;
}

/** "/_next/image?url=%2Fphotos%2Fa.jpg&w=640" -> "/photos/a.jpg" */
function realSrc(img: HTMLImageElement) {
  const raw = img.getAttribute("src") ?? "";
  try {
    const u = new URL(raw, location.origin);
    if (u.pathname === "/_next/image") return u.searchParams.get("url") ?? raw;
    return u.origin === location.origin ? u.pathname : u.toString();
  } catch {
    return raw;
  }
}

function tag(inv: Invite, v: InviteView, selected: string | null) {
  const entries = entriesFor(localizeInvite(inv, v.lang), v);
  const photos: [string, string][] = [
    ["photo:portrait", inv.photos.portrait.src],
    ["photo:stamp", inv.photos.stamp],
    ...inv.photos.gallery.map((g, i): [string, string] => [
      `photo:g:${i}`,
      g.src,
    ]),
  ];
  for (const el of document.body.querySelectorAll<HTMLElement>("body *")) {
    if (el.closest("script,style,noscript")) continue;
    let key: string | null = null;
    if (el.dataset.kgslot) key = el.dataset.kgslot;
    else if (el instanceof HTMLImageElement) {
      const src = realSrc(el);
      key = photos.find(([, p]) => p && p === src)?.[0] ?? null;
    } else {
      const own = ownText(el);
      if (own) key = matchText(own, entries);
    }
    if (key) {
      if (el.dataset.kg !== key) el.dataset.kg = key;
    } else if (el.dataset.kg) delete el.dataset.kg;
    el.classList.toggle("kg-sel", !!key && key === selected);
  }
}

const EDIT_CSS = `
[data-kg]{cursor:pointer!important;outline:2px dashed transparent;outline-offset:3px;transition:outline-color .15s}
[data-kg]:hover{outline-color:rgba(224,168,75,.95)!important}
.kg-sel{outline:3px solid #e0a84b!important;outline-offset:3px}
`;

export default function Preview({
  initial,
  edit = false,
}: {
  initial: Invite;
  edit?: boolean;
}) {
  const [msg, setMsg] = useState<PreviewMessage>({
    type: "kg-preview",
    invite: initial,
    template: initial.template,
    lang: "vi",
    prefix: "anh",
    name: "Tuấn",
  });

  useEffect(() => {
    // Opening the envelope once is enough while editing
    try {
      sessionStorage.clear();
    } catch {}
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.data?.type !== "kg-preview") return;
      const data = e.data as PreviewMessage | IntroMessage;
      if (data.intro)
        try {
          sessionStorage.clear(); // forget "already opened" so the intro shows again
        } catch {}
      setMsg((prev) => ({ ...prev, ...data, invite: data.invite ?? prev.invite }));
    };
    addEventListener("message", onMsg);
    parent.postMessage({ type: "kg-preview-ready" }, location.origin);
    return () => removeEventListener("message", onMsg);
  }, []);

  if (edit && typeof document !== "undefined")
    document.documentElement.dataset.kgOpen = "1";
  const tpl = getTemplate(msg.template, msg.invite.template);
  const shown = useMemo(() => (edit ? withPlaceholders(msg.invite, tpl.id, msg.ui ?? "vi") : msg.invite), [edit, msg.invite, tpl.id, msg.ui]);
  const view = useMemo(
    () =>
      buildView(
        msg.name ? { prefix: msg.prefix, name: msg.name } : null,
        shown,
        msg.lang,
      ),
    [msg.name, msg.prefix, msg.lang, shown],
  );

  // Edit mode: tag elements after every render (templates load lazily and animate, so watch the DOM too)
  const latest = useRef({ inv: shown, view, sel: msg.selected ?? null, shownSel: null as string | null });
  latest.current = { ...latest.current, inv: shown, view, sel: msg.selected ?? null };
  /** Bring the field being edited into view on the card, once per new selection */
  const reveal = () => {
    const { sel, shownSel } = latest.current;
    if (!sel) latest.current.shownSel = null;
    if (!sel || sel === shownSel) return;
    const el = document.querySelector<HTMLElement>(".kg-sel");
    if (!el) return;
    latest.current.shownSel = sel;
    const r = el.getBoundingClientRect();
    // Scroll this page only (scrollIntoView would also scroll the admin page around the frame)
    if (r.bottom < 0 || r.top > innerHeight) scrollTo({ top: scrollY + r.top - innerHeight / 2 + r.height / 2, behavior: "smooth" });
  };
  useEffect(() => {
    if (!edit) return;
    const style = document.createElement("style");
    style.textContent = EDIT_CSS;
    document.head.appendChild(style);
    let frame = 0;
    const run = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        obs.disconnect();
        tag(latest.current.inv, latest.current.view, latest.current.sel);
        reveal();
        obs.observe(document.body, {
          childList: true,
          subtree: true,
          characterData: true,
        });
      });
    };
    const obs = new MutationObserver(run);
    obs.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    run();
    const onClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      // A decoration (tape, frame, light leak) may sit on top of the photo: look under it too
      const el =
        target?.closest<HTMLElement>("[data-kg]") ??
        document
          .elementsFromPoint(e.clientX, e.clientY)
          .map((x) => x.closest<HTMLElement>("[data-kg]"))
          .find(Boolean);
      if (!el) {
        // Links (map, calendar, contact) would leave the editor
        if (target?.closest("a")) e.preventDefault();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      const pick: PickMessage = { type: "kg-pick", key: el.dataset.kg! };
      parent.postMessage(pick, location.origin);
    };
    document.addEventListener("click", onClick, true);
    return () => {
      obs.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("click", onClick, true);
      style.remove();
    };
  }, [edit]);
  useEffect(() => {
    if (edit) {
      tag(shown, view, msg.selected ?? null);
      reveal();
    }
  });

  // Intro previews remount on every change so the opening screen starts over
  const key = msg.intro ? `${tpl.id}|${msg.lang}|${msg.prefix}|${msg.name}|${msg.intro}` : tpl.id;
  return <tpl.Component key={key} view={view} />;
}
