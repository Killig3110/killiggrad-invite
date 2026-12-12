"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Invite } from "@/lib/invite";
import type { Lang } from "@/lib/i18n";
import { buildView, type InviteView } from "@/lib/view";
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
};
/** The Send invites page has no draft content, so it may leave the invite out and keep the saved one */
export type IntroMessage = Omit<PreviewMessage, "invite"> & { invite?: Invite; intro: number };
/** Sent to the parent page in edit mode when a text or photo on the card is clicked */
export type PickMessage = { type: "kg-pick"; key: string };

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
  const entries = entriesFor(inv, v);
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
    if (el instanceof HTMLImageElement) {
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
  const view = useMemo(
    () =>
      buildView(
        msg.name ? { prefix: msg.prefix, name: msg.name } : null,
        msg.invite,
        msg.lang,
      ),
    [msg],
  );
  const tpl = getTemplate(msg.template, msg.invite.template);

  // Edit mode: tag elements after every render (templates load lazily and animate, so watch the DOM too)
  const latest = useRef({ inv: msg.invite, view, sel: msg.selected ?? null });
  latest.current = { inv: msg.invite, view, sel: msg.selected ?? null };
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
      const el = target?.closest<HTMLElement>("[data-kg]");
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
    if (edit) tag(msg.invite, view, msg.selected ?? null);
  });

  // Intro previews remount on every change so the opening screen starts over
  const key = msg.intro ? `${tpl.id}|${msg.lang}|${msg.prefix}|${msg.name}|${msg.intro}` : tpl.id;
  return <tpl.Component key={key} view={view} />;
}
