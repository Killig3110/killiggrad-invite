"use client";

import { useEffect, useMemo, useState } from "react";
import type { Invite } from "@/lib/invite";
import type { Lang } from "@/lib/i18n";
import { buildView } from "@/lib/view";
import { getTemplate } from "@/templates";

export type PreviewMessage = { type: "kg-preview"; invite: Invite; template: string; lang: Lang; prefix: string; name: string };

export default function Preview({ initial }: { initial: Invite }) {
  const [msg, setMsg] = useState<PreviewMessage>({ type: "kg-preview", invite: initial, template: initial.template, lang: "vi", prefix: "anh", name: "Tuấn" });

  useEffect(() => {
    // Opening the envelope once is enough while editing
    try {
      sessionStorage.clear();
    } catch {}
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.data?.type !== "kg-preview") return;
      setMsg(e.data as PreviewMessage);
    };
    addEventListener("message", onMsg);
    parent.postMessage({ type: "kg-preview-ready" }, location.origin);
    return () => removeEventListener("message", onMsg);
  }, []);

  const view = useMemo(() => buildView(msg.name ? { prefix: msg.prefix, name: msg.name } : null, msg.invite, msg.lang), [msg]);
  const tpl = getTemplate(msg.template, msg.invite.template);
  return <tpl.Component key={tpl.id} view={view} />;
}
