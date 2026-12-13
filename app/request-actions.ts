"use server";

/* "Request an account" form on the public home page (app/RequestDialog.tsx). Anyone can call this, so:
   - a hidden honeypot field and a minimum fill time quietly drop most bots (they get "ok" and nothing is saved);
   - burst limits per IP (lib/rate-limit.ts allowPublic) and a cap on open requests (lib/account-requests.ts);
   - every field is cleaned and length-limited before it is stored; the admin page shows it as plain text.
   The main admin gets a push notification for each new request. */
import { addRequest, cleanRequest, type RequestError } from "@/lib/account-requests";
import { isLang } from "@/lib/i18n";
import { MAIN_OWNER } from "@/lib/owner";
import { notifyOwner } from "@/lib/push";
import { allowPublic } from "@/lib/rate-limit";

export type RequestResult = { ok: true } | { ok: false; error: RequestError | "slow" | "failed" };

/** Fewer milliseconds than this between opening the form and sending it = a script */
const MIN_FILL_MS = 2500;

export async function sendAccountRequest(form: FormData): Promise<RequestResult> {
  const lang = isLang(form.get("lang")) ? (form.get("lang") as "vi" | "en") : "vi";
  // Honeypot: a field people never see. Filled in = a bot; pretend it worked.
  if (String(form.get("website") ?? "").trim()) return { ok: true };
  // Time spent on the form, measured in the browser (an elapsed time, so a wrong clock on the phone doesn't matter)
  const spent = Number(form.get("t"));
  if (!Number.isFinite(spent) || spent < MIN_FILL_MS) return { ok: true };
  if (!(await allowPublic("request"))) return { ok: false, error: "slow" };
  try {
    const r = cleanRequest({
      name: form.get("name"),
      username: form.get("username"),
      school: form.get("school"),
      ceremony: form.get("ceremony"),
      contact: form.get("contact"),
      note: form.get("note"),
    });
    const { fresh } = await addRequest(r, lang);
    if (fresh) notifyOwner(MAIN_OWNER, "request", r.name, [r.school, r.ceremony].filter(Boolean).join(" · "));
    return { ok: true };
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    if (m === "name" || m === "contact" || m === "full" || m === "noStore") return { ok: false, error: m };
    console.error("account request:", m);
    return { ok: false, error: "failed" };
  }
}
