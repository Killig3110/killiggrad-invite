/* Setup check for the main admin (/admin/setup): which Vercel variables are set and whether Supabase answers.
   Only reports yes/no and lengths, never a value. Server only. */
import "server-only";
import { hasBlob } from "./content";
import { linkSetupProblem } from "./guest-link";
import { hasSupabase, rest, storeErrorCause, storeSetupProblem } from "./store";
import { siteUrl } from "./site";

export type Check = { key: string; state: "ok" | "missing" | "bad" | "optional"; code?: string; detail?: string };

const len = (v?: string) => (v ?? "").trim().length;

/** "SUPABASE_400_42703_column guests.owner does not exist" -> "HTTP 400, 42703: column guests.owner does not exist" */
function readable(m: string) {
  const r = /^SUPABASE_(\d+)_([^_]*)_(.*)$/s.exec(m);
  if (!r) return m.slice(0, 200);
  return `HTTP ${r[1]}${r[2] ? `, ${r[2]}` : ""}${r[3] ? `: ${r[3]}` : ""}`;
}

/* Each query asks for a column added by a later version of supabase/schema.sql, so an old schema shows up too */
const PROBES = [
  "guests?select=id,owner&limit=1",
  "rsvps?select=guest_id,owner&limit=1",
  "messages?select=id,owner&limit=1",
  "opens?select=guest_id,owner&limit=1",
  "checkins?select=id,owner&limit=1",
  "accounts?select=username,delete_at&limit=1",
  "presence?select=who&limit=1",
  "chats?select=id,seen&limit=1",
];

export async function runSetupCheck(): Promise<{ checks: Check[]; site: string }> {
  const checks: Check[] = [];
  checks.push({ key: "ADMIN_PASSWORD", state: len(process.env.ADMIN_PASSWORD) >= 16 ? "ok" : len(process.env.ADMIN_PASSWORD) ? "bad" : "missing" });
  checks.push({ key: "SESSION_SECRET", state: len(process.env.SESSION_SECRET) >= 32 ? "ok" : len(process.env.SESSION_SECRET) ? "bad" : "missing" });
  const link = linkSetupProblem();
  checks.push({ key: "GUEST_LINK_SECRET", state: !link ? "ok" : len(process.env.GUEST_LINK_SECRET) ? "bad" : "missing" });
  const sb = storeSetupProblem();
  checks.push({ key: "SUPABASE_URL", state: sb === "noSupabase" ? "missing" : sb === "badSupabaseUrl" ? "bad" : "ok" });
  checks.push({ key: "SUPABASE_SECRET_KEY", state: sb === "noSupabase" ? "missing" : sb === "badSupabaseKey" ? "bad" : "ok" });
  if (hasSupabase()) {
    // Try every table so the page lists all of them at once; the detail is Supabase's own error (no secrets in it)
    let code = "";
    const details: string[] = [];
    for (const q of PROBES) {
      try {
        await rest("GET", q);
      } catch (e) {
        const m = e instanceof Error ? e.message : String(e);
        code ||= storeErrorCause(e);
        console.error("setup check:", q.split("?")[0], m);
        details.push(`${q.split("?")[0]}: ${readable(m)}`);
      }
    }
    checks.push({ key: "supabase", state: code ? "bad" : "ok", code: code || undefined, detail: details.join("\n") || undefined });
  } else checks.push({ key: "supabase", state: "missing" });
  checks.push({ key: "BLOB_READ_WRITE_TOKEN", state: hasBlob() ? "ok" : "missing" });
  checks.push({ key: "SUPABASE_PUBLISHABLE_KEY", state: len(process.env.SUPABASE_PUBLISHABLE_KEY) >= 20 ? "ok" : len(process.env.SUPABASE_PUBLISHABLE_KEY) ? "bad" : "optional" });
  checks.push({ key: "CRON_SECRET", state: len(process.env.CRON_SECRET) >= 16 ? "ok" : len(process.env.CRON_SECRET) ? "bad" : "optional" });
  checks.push({ key: "ACCOUNT_REQUEST_EMAIL", state: len(process.env.ACCOUNT_REQUEST_EMAIL) ? "ok" : "optional" });
  checks.push({ key: "NEXT_PUBLIC_SITE_URL", state: len(process.env.NEXT_PUBLIC_SITE_URL) ? "ok" : "optional" });
  return { checks, site: siteUrl.origin };
}
