import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Đảm bảo font cho ảnh xem trước được đóng gói cùng route /og khi deploy
  outputFileTracingIncludes: { "/og": ["./assets/**/*"] },
};

export default nextConfig;
