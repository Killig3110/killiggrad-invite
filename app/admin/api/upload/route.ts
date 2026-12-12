/* Photo upload. On Vercel: the browser uploads straight to Vercel Blob; this route only issues the upload token (admin login required,
   path inside the owner's own folder: lib/owner.ts uploadPrefix).
   Locally without Blob: receives the file and saves it to public/uploads/ for testing. */
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getSession, isAdmin } from "@/lib/auth";
import { uploadPrefix } from "@/lib/owner";
import { hasBlob } from "@/lib/content";

const TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX = 8 * 1024 * 1024;

export async function POST(req: Request): Promise<NextResponse> {
  if (!hasBlob()) return localUpload(req);

  const body = (await req.json()) as HandleUploadBody;
  // Only the token step needs login. The "upload completed" callback comes from Vercel and is already signed.
  if (body.type === "blob.generate-client-token" && !(await isAdmin())) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }
  try {
    const json = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        // Each friend uploads into their own folder only (deleting the account removes that folder)
        const session = await getSession();
        if (!session || !pathname.startsWith(uploadPrefix(session.owner)) || pathname.includes("..")) throw new Error("Invalid path");
        return { allowedContentTypes: TYPES, maximumSizeInBytes: MAX, addRandomSuffix: true };
      },
    });
    return NextResponse.json(json);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Upload failed" }, { status: 400 });
  }
}

async function localUpload(req: Request) {
  if (process.env.NODE_ENV === "production") return NextResponse.json({ error: "Vercel Blob is not connected" }, { status: 503 });
  if (!(await isAdmin())) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const file = (await req.formData()).get("file");
  if (!(file instanceof File) || !TYPES.includes(file.type) || file.size > MAX) {
    return NextResponse.json({ error: "Invalid file" }, { status: 400 });
  }
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const name = `${randomBytes(8).toString("hex")}.${ext}`;
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return NextResponse.json({ url: `/uploads/${name}` });
}
