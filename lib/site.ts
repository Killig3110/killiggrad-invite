/** Địa chỉ gốc của trang, dùng cho ảnh xem trước (Open Graph).
    Trên Vercel tự lấy tên miền production; muốn dùng tên miền riêng thì đặt NEXT_PUBLIC_SITE_URL. */
export const siteUrl = new URL(
  process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
);
