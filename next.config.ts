import type { NextConfig } from "next";
import { baseCsp } from "./lib/csp";

// Security headers for every page. The CSP (lib/csp.ts) has no script-src here: Next.js inline scripts need a nonce on
// every page, which turns off static rendering for the invites. The admin pages get a nonce-based script-src from
// proxy.ts instead, so the CSP below is only sent outside /admin.
const csp = baseCsp(process.env.NODE_ENV !== "production");
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  // Make sure the preview image fonts are bundled with the /og route on deploy
  outputFileTracingIncludes: { "/og": ["./assets/**/*"] },
  // Photos uploaded on the admin page live on Vercel Blob
  images: { remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }] },
  poweredByHeader: false,
  // Old Vietnamese paths, kept so links and bookmarks that were already shared still work
  async redirects() {
    // With a custom domain set (NEXT_PUBLIC_SITE_URL), visits to the old vercel.app address move there, so links
    // already sent keep working and new ones are made on the custom domain (Messenger's encrypted chats show no
    // preview for *.vercel.app links). /api stays put: the cron job and push requests call it on any host.
    const site = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
    const toCustom = site && !site.endsWith(".vercel.app")
      ? [{ source: "/:path((?!api/).*)", has: [{ type: "host" as const, value: "killiggrad-invite.vercel.app" }], destination: `${site}/:path`, permanent: true }]
      : [];
    return [
      ...toCustom,
      { source: "/tao-link", destination: "/admin", permanent: true },
      { source: "/admin/dang-nhap", destination: "/admin/login", permanent: true },
      { source: "/admin/thong-tin", destination: "/admin/content", permanent: true },
      { source: "/lich.ics", destination: "/calendar.ics", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Everything but /admin (proxy.ts sends the admin CSP with its nonce) and /frame (imported HTML designs send
      // their own, stricter CSP from app/frame/route.ts)
      { source: "/:path((?!frame$).*)", missing: [{ type: "header", key: "x-nonce" }], headers: [{ key: "Content-Security-Policy", value: csp }] },
    ];
  },
};

export default nextConfig;
