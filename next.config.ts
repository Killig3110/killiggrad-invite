import type { NextConfig } from "next";

// Security headers for every page. The CSP has no script-src (Next.js inline scripts would need a nonce on every
// page, which turns off static rendering); it stops other sites from embedding the pages in an iframe (clickjacking),
// blocks plugins, <base> tricks and forms posting to other sites, and upgrades any http:// request to https.
// There is no connect-src: if one is ever added, allow https://*.supabase.co and wss://*.supabase.co (live updates).
const csp = ["frame-ancestors 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "upgrade-insecure-requests"].join("; ");
const securityHeaders = [
  { key: "Content-Security-Policy", value: process.env.NODE_ENV === "production" ? csp : csp.replace("; upgrade-insecure-requests", "") },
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
    return [
      { source: "/tao-link", destination: "/admin", permanent: true },
      { source: "/admin/dang-nhap", destination: "/admin/login", permanent: true },
      { source: "/admin/thong-tin", destination: "/admin/content", permanent: true },
      { source: "/lich.ics", destination: "/calendar.ics", permanent: true },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
