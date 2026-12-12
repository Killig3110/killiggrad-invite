import type { NextConfig } from "next";

// Security headers for every page. No full CSP so Next.js inline scripts aren't blocked;
// frame-ancestors stops other sites from embedding the card or admin pages in an iframe (clickjacking).
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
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
