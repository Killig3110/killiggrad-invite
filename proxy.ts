/* Content Security Policy with a per-request nonce for the admin pages (Next.js 16 "proxy", formerly middleware).
   Only scripts Next.js itself adds (they get the nonce) and scripts those load may run, so an injected <script> or
   inline event handler is blocked. Public invite pages keep the CSP in next.config.ts without script-src: a nonce needs
   every page rendered per request, and the invites are static. The admin pages already render per request (session
   cookie), so here it costs nothing. worker-src allows the push notification service worker (/admin-sw.js). */
import { NextResponse, type NextRequest } from "next/server";
import { baseCsp } from "./lib/csp";

export function proxy(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const dev = process.env.NODE_ENV !== "production";
  const csp = [
    baseCsp(dev),
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "script-src-attr 'none'",
    "worker-src 'self'",
    "frame-src 'self'",
  ].join("; ");
  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp); // Next.js reads the nonce from here and puts it on its own scripts
  const res = NextResponse.next({ request: { headers } });
  res.headers.set("Content-Security-Policy", csp);
  return res;
}

export const config = {
  // Admin pages only; not their API routes or prefetches of static files
  matcher: [{ source: "/admin/:path*", missing: [{ type: "header", key: "next-router-prefetch" }] }, "/admin"],
};
