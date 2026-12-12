"use client";

/* Shared shell for the opening screen ("intro") each template shows before the card.
   The template draws its own scene inside; the shell covers the screen, opens on a tap or Enter/Space,
   exposes data-phase="closed|opening" for the template's CSS, and fades itself out at the end of the opening. */
import type { CSSProperties, ReactNode } from "react";
import { useEnvelope } from "@/lib/hooks";
import s from "./intro.module.css";

export function useIntro(key: string, openMs: number) {
  return useEnvelope(key, openMs);
}

export function IntroShell({
  phase,
  open,
  openMs,
  label,
  className,
  children,
}: {
  phase: "closed" | "opening" | "open";
  open: () => void;
  openMs: number;
  label: string;
  className?: string;
  children: ReactNode;
}) {
  if (phase === "open") return null;
  return (
    <div
      className={`${s.shell} ${className ?? ""}`}
      data-phase={phase}
      data-intro=""
      style={{ "--open-ms": `${openMs}ms` } as CSSProperties}
      role="button"
      tabIndex={0}
      aria-label={label}
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      }}
    >
      {children}
    </div>
  );
}
