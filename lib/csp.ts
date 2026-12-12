/* The CSP every page gets (next.config.ts). The admin pages add a nonce-based script-src on top (proxy.ts). It stops
   other sites from embedding the pages in an iframe (clickjacking), blocks plugins, <base> tricks and forms posting to
   other sites, and upgrades any http:// request to https. There is no connect-src: if one is ever added, allow
   https://*.supabase.co and wss://*.supabase.co (live updates) and Vercel Blob (uploads). */
export const baseCsp = (dev: boolean) =>
  ["frame-ancestors 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", ...(dev ? [] : ["upgrade-insecure-requests"])].join("; ");
