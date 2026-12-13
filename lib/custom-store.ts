/* Where each owner's imported HTML design lives: Supabase table custom_designs (supabase/schema.sql), or
   .data/custom-designs.json on a developer's machine. Not on public Blob: the design is the invite itself, and a
   public Blob path could be opened without a guest link. The HTML is stored already cleaned (lib/custom-html.ts)
   and is cleaned again when shown. Server only. */
import "server-only";
import { cache } from "react";
import { MAIN_OWNER } from "./owner";
import { canStore, hasSupabase, readLocal, rest, writeLocal } from "./store";
import { jsApprovedFor } from "./shared-designs";

export type CustomDesign = {
  owner: string;
  /** Saved design ("" = none saved yet, only a draft) */
  html: string;
  enabled: boolean;
  /** Keep the file's own JavaScript (sandboxed). Only ever true for the main admin (scriptsAllowed). */
  scripts: boolean;
  name: string;
  /** Version being edited on /admin/design, shown by its preview */
  draft: string;
  draft_scripts: boolean;
  /** Set by the main admin on /admin/users: this friend may keep their file's JavaScript */
  js_allowed: boolean;
  updated_at: string;
};
const FILE = "custom-designs.json";
const COLS = "owner,html,enabled,scripts,name,draft,draft_scripts,js_allowed,updated_at";
const q = (owner: string) => encodeURIComponent(owner);
const missingTable = (e: unknown) => /^SUPABASE_\d+_(PGRST205|42P01)_/.test(e instanceof Error ? e.message : "");

/** Whether an owner may keep their file's JavaScript: the main admin always, a friend only once the main admin
    allowed it on /admin/users (js_allowed). Without it, friends' designs are always script-free. */
const mayRunJs = (owner: string, d: Pick<CustomDesign, "js_allowed"> | null) => owner === MAIN_OWNER || d?.js_allowed === true;
export const scriptsAllowed = async (owner: string) => mayRunJs(owner, await getCustom(owner));

const EMPTY = (owner: string): CustomDesign => ({ owner, html: "", enabled: false, scripts: false, name: "", draft: "", draft_scripts: false, js_allowed: false, updated_at: new Date().toISOString() });

async function read(owner: string): Promise<CustomDesign | null> {
  if (hasSupabase()) {
    try {
      return (await rest<CustomDesign[]>("GET", `custom_designs?owner=eq.${q(owner)}&select=${COLS}`))[0] ?? null;
    } catch (e) {
      // js_allowed not added yet (schema.sql not run again): read without it, nobody else is allowed JS meanwhile
      if (!/^SUPABASE_\d+_(42703|PGRST204)_/.test(e instanceof Error ? e.message : "")) throw e;
      const row = (await rest<CustomDesign[]>("GET", `custom_designs?owner=eq.${q(owner)}&select=${COLS.replace(",js_allowed", "")}`))[0];
      return row ? { ...row, js_allowed: false } : null;
    }
  }
  return (await readLocal<CustomDesign>(FILE)).find((d) => d.owner === owner) ?? null;
}

/** The owner's design row (saved design and/or draft), or null (none, storage missing, table not created yet) */
export const getCustom = cache(async (owner: string): Promise<CustomDesign | null> => {
  if (!canStore()) return null;
  try {
    const d = await read(owner);
    if (!d) return null;
    const ok = mayRunJs(owner, d);
    // Taking the permission back turns scripts off at once, without touching what was saved. Without the permission,
    // JavaScript the main admin approved in the shared gallery (exactly that code) still runs.
    const scripts = d.scripts && (ok || (await jsApprovedFor(d.html)));
    const draftScripts = d.draft_scripts && (ok || (await jsApprovedFor(d.draft)));
    return { ...d, js_allowed: d.js_allowed === true, scripts, draft_scripts: draftScripts };
  } catch {
    return null;
  }
});

/** Every saved design's HTML and draft (for the photo cleanup: images uploaded for a design must be kept) */
export async function allCustomHtml(): Promise<string[]> {
  if (!canStore()) return [];
  try {
    const rows = hasSupabase() ? await rest<{ html: string; draft: string }[]>("GET", "custom_designs?select=html,draft") : await readLocal<CustomDesign>(FILE);
    return rows.flatMap((d) => [d.html, d.draft]);
  } catch (e) {
    if (missingTable(e)) return []; // schema.sql not run again yet: there are no designs. Other errors stop the cleanup.
    throw e;
  }
}

async function upsert(owner: string, patch: Partial<CustomDesign>) {
  if (!canStore()) throw new Error("NO_STORE");
  const now = new Date().toISOString();
  if (hasSupabase()) {
    await rest("POST", "custom_designs?on_conflict=owner", { owner, ...patch, updated_at: now }, "resolution=merge-duplicates,return=minimal");
    return;
  }
  const rows = await readLocal<CustomDesign>(FILE);
  const old = rows.find((x) => x.owner === owner) ?? EMPTY(owner);
  await writeLocal(FILE, [...rows.filter((x) => x.owner !== owner), { ...old, ...patch, updated_at: now }]);
}

/** Callers pass scripts already checked with scriptsAllowed() and the JS scan */
export const saveDraft = (owner: string, draft: string, scripts: boolean) => upsert(owner, { draft, draft_scripts: scripts });

export const saveCustom = (owner: string, d: { html: string; enabled: boolean; scripts: boolean; name: string }) =>
  upsert(owner, { html: d.html, enabled: d.enabled, scripts: d.scripts, name: d.name.slice(0, 120), draft: "", draft_scripts: false });

/** Main admin only (checked by the caller): let a friend keep their file's JavaScript, or take it back */
export const setJsAllowed = (owner: string, allowed: boolean) => upsert(owner, { js_allowed: allowed && owner !== MAIN_OWNER });

/** js_allowed for every friend who has a design row (for /admin/users) */
export async function jsAllowedOwners(): Promise<Set<string>> {
  if (!canStore()) return new Set();
  try {
    const rows = hasSupabase() ? await rest<{ owner: string }[]>("GET", "custom_designs?js_allowed=is.true&select=owner") : (await readLocal<CustomDesign>(FILE)).filter((d) => d.js_allowed);
    return new Set(rows.map((r) => r.owner));
  } catch {
    return new Set();
  }
}

export const setCustomOn = (owner: string, enabled: boolean) => upsert(owner, { enabled });

export async function deleteCustom(owner: string) {
  if (!canStore()) return;
  if (hasSupabase()) return void (await rest("DELETE", `custom_designs?owner=eq.${q(owner)}`));
  await writeLocal(FILE, (await readLocal<CustomDesign>(FILE)).filter((x) => x.owner !== owner));
}
