/* Resolve which invite a public request is for. Server only. */
import "server-only";
import { cache } from "react";
import { getAccount } from "./accounts";
import { cleanOwner, MAIN } from "./owner";

/** "main" for the owner's invite (empty or "main"), a friend's id if that account exists and isn't locked, else null */
export const inviteOwner = cache(async (raw: string | null | undefined): Promise<string | null> => {
  if (!raw || raw === MAIN) return MAIN;
  const id = cleanOwner(raw);
  if (!id) return null;
  const a = await getAccount(id);
  return a && !a.disabled ? a.id : null;
});

/** Public address of an invite: "/" for the owner's, "/<id>" for a friend's */
export const invitePath = (owner: string) => (owner === MAIN ? "/" : `/${owner}`);
