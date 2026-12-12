/* Which invite (account) a piece of data belongs to. "main" = the owner's invite at /, friends' ids are their address (/<id>). */
export const MAIN = "main";

/** A safe owner id for queries and file names, or "" */
export const cleanOwner = (v: unknown) => (typeof v === "string" && /^[a-z0-9][a-z0-9-]{0,28}[a-z0-9]$/.test(v) ? v : "");
