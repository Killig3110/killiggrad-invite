"use client";

/* Live updates, browser side. A page gets a LiveConfig from the server (lib/live.ts) and wraps its parts in
   <LiveProvider>. A part calls useLive(kind, refresh): refresh runs as soon as the database signals a change on that
   channel (at most about once a second), and once more after a reconnect to catch anything missed.
   It returns whether the channel is connected, so the part can poll slowly (a safety net) instead of every few
   seconds. If Realtime can't connect (blocked network, Supabase down, no config), it stays false and the part keeps
   its usual polling. The Realtime library is only downloaded when a page has a config. */
import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { RealtimeClient } from "@supabase/realtime-js";
import type { LiveConfig, LiveKind } from "./live-types";

const Ctx = createContext<LiveConfig>(null);

export function LiveProvider({ config, children }: { config: LiveConfig; children: React.ReactNode }) {
  return <Ctx.Provider value={config}>{children}</Ctx.Provider>;
}

/** How often a part polls when the live channel is connected: only a safety net */
export const SAFETY_POLL_MS = 60_000;

type Sub = { listeners: Set<() => void>; status: Set<(live: boolean) => void>; live: boolean; connectedBefore?: boolean; close: () => void };
let client: { key: string; value: Promise<RealtimeClient | null> } | null = null;
const subs = new Map<string, Sub>();

function getClient(cfg: NonNullable<LiveConfig>) {
  const key = `${cfg.url}|${cfg.key}`;
  if (client?.key !== key) {
    client = {
      key,
      value: import("@supabase/realtime-js")
        .then(({ RealtimeClient }) => new RealtimeClient(`${cfg.url}/realtime/v1`, { params: { apikey: cfg.key } }))
        .catch(() => null),
    };
  }
  return client.value;
}

/** One channel per topic, shared by every part listening to it */
function join(cfg: NonNullable<LiveConfig>, topic: string): Sub {
  const found = subs.get(topic);
  if (found) return found;
  let closed = false;
  let channel: ReturnType<RealtimeClient["channel"]> | null = null;
  const sub: Sub = {
    listeners: new Set(),
    status: new Set(),
    live: false,
    close: () => {
      closed = true;
      subs.delete(topic);
      getClient(cfg).then((c) => channel && c?.removeChannel(channel));
    },
  };
  const setLive = (v: boolean) => {
    const wasLive = sub.live;
    sub.live = v;
    sub.status.forEach((f) => f(v));
    // Back after a drop: refresh once, in case something happened meanwhile
    if (v && !wasLive && sub.connectedBefore) sub.listeners.forEach((f) => f());
    if (v) sub.connectedBefore = true;
  };
  subs.set(topic, sub);
  getClient(cfg).then((c) => {
    if (!c || closed) return;
    channel = c.channel(topic, { config: { private: false } });
    channel
      .on("broadcast", { event: "ping" }, () => sub.listeners.forEach((f) => f()))
      .subscribe((state) => {
        if (!closed) setLive(state === "SUBSCRIBED");
      });
  });
  return sub;
}

/** Calls refresh when this kind of data changes. Returns true while the live channel is connected. */
export function useLive(kind: LiveKind, refresh: () => void): boolean {
  const cfg = useContext(Ctx);
  const topic = cfg?.topics[kind];
  const url = cfg?.url;
  const key = cfg?.key;
  const cb = useRef(refresh);
  cb.current = refresh;
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (!url || !key || !topic) return;
    let last = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let recent: number[] = [];
    // Several signals in a row (e.g. a message and its "seen" mark) give one refresh. Channels are public, so someone
    // holding a guest link could flood one with pings: after more than 10 signals in 10 s, refresh at most every 10 s.
    const fire = () => {
      const now = Date.now();
      recent = recent.filter((t) => now - t < 10_000);
      recent.push(now);
      if (recent.length > 50) recent = recent.slice(-50);
      if (timer) return;
      const gap = recent.length > 10 ? 10_000 : 1000;
      const wait = Math.max(0, last + gap - now);
      timer = setTimeout(() => {
        timer = undefined;
        last = Date.now();
        cb.current();
      }, Math.max(150, wait));
    };
    const sub = join({ url, key, topics: {} }, topic);
    sub.listeners.add(fire);
    sub.status.add(setLive);
    setLive(sub.live);
    return () => {
      clearTimeout(timer);
      sub.listeners.delete(fire);
      sub.status.delete(setLive);
      if (!sub.listeners.size) sub.close();
    };
  }, [url, key, topic]);

  return live;
}
