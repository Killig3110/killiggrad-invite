/** Where guest links point, for the admin pages (client side): the custom domain when NEXT_PUBLIC_SITE_URL is set,
    whichever address the admin is open on, otherwise that address. Both domains serve the site, so removing the
    variable (say the domain lapses) brings links back to the vercel.app address with no other change. */
export function linkOrigin(): string {
  const site = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (site) {
    try {
      return new URL(site).origin;
    } catch {}
  }
  return location.origin;
}
