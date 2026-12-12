"use client";
/* Behaviour shared by all templates: countdown and envelope. */
import { useEffect, useState } from "react";
import { common, type Lang } from "./i18n";

const pad = (n: number) => String(n).padStart(2, "0");

/** Returns null until running in the browser (avoids hydration mismatch), 0 once the time has come. */
export function useCountdown(iso: string, lang: Lang = "vi") {
  const [d, h, m, sec] = common[lang].countdown;
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const target = new Date(iso).getTime();
    const tick = () =>
      setLeft(Math.max(0, Math.floor((target - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [iso]);
  const units: [string, string][] =
    left === null
      ? [
          ["--", d],
          ["--", h],
          ["--", m],
          ["--", sec],
        ]
      : [
          [String(Math.floor(left / 86400)), d],
          [pad(Math.floor((left % 86400) / 3600)), h],
          [pad(Math.floor((left % 3600) / 60)), m],
          [pad(left % 60), sec],
        ];
  return { left, units, done: left === 0 };
}

/** Envelope: closed → opening (flap opening) → open. Remembered for the session so a reload doesn't reopen it. */
export function useEnvelope(key: string, openMs = 750) {
  const [phase, setPhase] = useState<"closed" | "opening" | "open">("closed");
  const storageKey = "opened:" + key;
  useEffect(() => {
    try {
      // The admin's visual editor opens every envelope so the whole card can be edited
      if (
        document.documentElement.dataset.kgOpen === "1" ||
        sessionStorage.getItem(storageKey) === "1"
      )
        setPhase("open");
    } catch {}
  }, [storageKey]);
  function open() {
    if (phase !== "closed") return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPhase("opening");
    setTimeout(() => setPhase("open"), reduce ? 0 : openMs);
    try {
      sessionStorage.setItem(storageKey, "1");
    } catch {}
  }
  function reset() {
    setPhase("closed");
    try {
      sessionStorage.removeItem(storageKey);
    } catch {}
    window.scrollTo(0, 0);
  }
  return { phase, open, reset };
}
