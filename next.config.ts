import type { NextConfig } from "next";

// Header bảo mật cho mọi trang. Không đặt CSP đầy đủ để khỏi chặn script nội tuyến của Next.js;
// frame-ancestors chặn trang khác nhúng thiệp hoặc trang admin vào iframe (chống clickjacking).
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  // Đảm bảo font cho ảnh xem trước được đóng gói cùng route /og khi deploy
  outputFileTracingIncludes: { "/og": ["./assets/**/*"] },
  // Ảnh tải lên ở trang admin nằm trên Vercel Blob
  images: { remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }] },
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
