/** The site's base URL, used for preview images (Open Graph).
    On Vercel it uses the production domain automatically; set NEXT_PUBLIC_SITE_URL to use a custom domain. */
export const siteUrl = new URL(
  process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
);
