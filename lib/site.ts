/** The site's base URL, used for preview images (Open Graph).
    On Vercel it uses the production domain automatically; set NEXT_PUBLIC_SITE_URL to use a custom domain. */
export const siteUrl = new URL(
  process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
);

/** The origin the visitor (or a chat app's link-preview bot) actually used, so a link opened on
    killiggrad.thanhdi.id.vn gets its preview image from that domain and one on the vercel.app address from there.
    Both domains serve the site; Messenger's encrypted chats skip preview images on *.vercel.app.
    Falls back to siteUrl outside a request or for a host that doesn't look like a hostname. */
export async function requestOrigin(): Promise<string> {
  try {
    const { headers } = await import("next/headers");
    const h = await headers();
    const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(",")[0].trim().toLowerCase();
    if (!/^[a-z0-9.-]+(:\d+)?$/.test(host)) return siteUrl.origin;
    const proto = host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https";
    return `${proto}://${host}`;
  } catch {
    return siteUrl.origin;
  }
}
