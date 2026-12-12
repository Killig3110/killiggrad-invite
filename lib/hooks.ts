"use client";
/* Hành vi dùng chung cho mọi mẫu thiệp: đếm ngược và phong bì. */
import { useEffect, useState } from "react";

const pad = (n: number) => String(n).padStart(2, "0");

/** Trả về null trước khi chạy trên trình duyệt (tránh lệch khi hydrate), 0 khi đã tới giờ. */
export function useCountdown(iso: string) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const target = new Date(iso).getTime();
    const tick = () => setLeft(Math.max(0, Math.floor((target - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [iso]);
  const units: [string, string][] =
    left === null
      ? [["--", "ngày"], ["--", "giờ"], ["--", "phút"], ["--", "giây"]]
      : [
          [String(Math.floor(left / 86400)), "ngày"],
          [pad(Math.floor((left % 86400) / 3600)), "giờ"],
          [pad(Math.floor((left % 3600) / 60)), "phút"],
          [pad(left % 60), "giây"],
        ];
  return { left, units, done: left === 0 };
}

/** Phong bì: closed → opening (đang mở nắp) → open. Nhớ trạng thái trong phiên để tải lại không phải mở lại. */
export function useEnvelope(key: string, openMs = 750) {
  const [phase, setPhase] = useState<"closed" | "opening" | "open">("closed");
  const storageKey = "opened:" + key;
  useEffect(() => {
    try {
      if (sessionStorage.getItem(storageKey) === "1") setPhase("open");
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
