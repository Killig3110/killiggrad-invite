/* Upload one recap photo (after the ceremony), admin only. The browser shrinks it first (2000px JPEG, which also
   drops EXIF/GPS); the file goes to the private bucket and is added to the end of invite.recap.photos.
   The admin page sends photos one at a time, so two uploads never overwrite each other's list. */
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { randomBytes } from "node:crypto";
import { getSession } from "@/lib/auth";
import { getInvite, saveInvite } from "@/lib/content";
import { MAX_RECAP_BYTES, MAX_RECAP_PHOTOS, type RecapPhoto } from "@/lib/recap";
import { canStore, deleteRecapFiles, saveRecapFile } from "@/lib/store";

const TYPES = ["image/jpeg", "image/png", "image/webp"];
type UploadError = "login" | "noStore" | "badPhoto" | "tooBig" | "tooMany" | "failed";
const fail = (error: UploadError, status = 400) => NextResponse.json({ ok: false, error }, { status });

const newId = () => randomBytes(9).toString("base64url").replace(/[^A-Za-z0-9]/g, "").slice(0, 10).padEnd(6, "x");

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return fail("login", 401);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_RECAP_BYTES + 64 * 1024) return fail("tooBig", 413);
  if (!canStore()) return fail("noStore", 503);
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail("badPhoto");
  }
  const photo = form.get("photo");
  if (!(photo instanceof File) || !TYPES.includes(photo.type)) return fail("badPhoto");
  if (photo.size > MAX_RECAP_BYTES) return fail("tooBig", 413);
  const bytes = new Uint8Array(await photo.arrayBuffer());
  if (!looksLikeImage(bytes, photo.type)) return fail("badPhoto");

  const owner = session.owner;
  let file = "";
  try {
    const current = await getInvite(owner);
    if (current.recap.photos.length >= MAX_RECAP_PHOTOS) return fail("tooMany", 429);
    file = await saveRecapFile(owner, bytes, photo.type);
    const added: RecapPhoto = { id: newId(), path: file, caption: "", hidden: false };
    const saved = await saveInvite(owner, { ...current, recap: { ...current.recap, photos: [...current.recap.photos, added] } });
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, photo: saved.recap.photos.find((p) => p.id === added.id) ?? added });
  } catch {
    if (file) await deleteRecapFiles([file]).catch(() => {});
    return fail("failed", 500);
  }
}

/** Check the file's first bytes match its declared type (JPEG, PNG or WebP) */
function looksLikeImage(b: Uint8Array, type: string) {
  if (type === "image/jpeg") return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (type === "image/png") return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  return String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP";
}
