/* Photo upload. On Vercel: the browser uploads straight to Vercel Blob; this route only issues the upload token (admin login required).
   Locally without Blob: receives the file and saves it to public/uploads/ for testing. */
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { hasBlob } from "@/lib/content";

const TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX = 8 * 1024 * 1024;

export async function POST(req: Request): Promise<NextResponse> {
  if (!hasBlob()) return localUpload(req);

  const body = (await req.json()) as HandleUploadBody;
  // Only the token step needs login. The "upload completed" callback comes from Vercel and is already signed.
  if (body.type === "blob.generate-client-token" && !(await isAdmin())) {
    return NextResponse.json({ error: "Cần đăng nhập" }, { status: 401 });
  }
  try {
    const json = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith("photos/")) throw new Error("Đường dẫn không hợp lệ");
        return { allowedContentTypes: TYPES, maximumSizeInBytes: MAX, addRandomSuffix: true };
      },
    });
    return NextResponse.json(json);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Lỗi tải ảnh" }, { status: 400 });
  }
}

async function localUpload(req: Request) {
  if (process.env.NODE_ENV === "production") return NextResponse.json({ error: "Chưa kết nối Vercel Blob" }, { status: 503 });
  if (!(await isAdmin())) return NextResponse.json({ error: "Cần đăng nhập" }, { status: 401 });
  const file = (await req.formData()).get("file");
  if (!(file instanceof File) || !TYPES.includes(file.type) || file.size > MAX) {
    return NextResponse.json({ error: "File không hợp lệ" }, { status: 400 });
  }
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const name = `${randomBytes(8).toString("hex")}.${ext}`;
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return NextResponse.json({ url: `/uploads/${name}` });
}
