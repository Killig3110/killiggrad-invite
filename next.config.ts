import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Đảm bảo font cho ảnh xem trước được đóng gói cùng route /og khi deploy
  outputFileTracingIncludes: { "/og": ["./assets/**/*"] },
  // Ảnh tải lên ở trang admin nằm trên Vercel Blob
  images: { remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }] },
};

export default nextConfig;
