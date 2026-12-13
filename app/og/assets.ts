/* Fonts and the portrait for the images drawn with next/og (satori): /og and /og/story. */
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const font = (f: string) => readFile(join(process.cwd(), "assets", f));

export async function loadFonts() {
  const list = [
    ["Dancing", "DancingScript-Bold.ttf", 700],
    ["Fraunces", "Fraunces-Black.ttf", 900],
    ["Inter", "Inter-Medium.ttf", 500],
    ["Mono", "JetBrainsMono-Bold.ttf", 700],
    ["Baloo", "Baloo2-ExtraBold.ttf", 800],
  ] as const;
  return Promise.all(list.map(async ([name, file, weight]) => ({ name, data: await font(file), weight, style: "normal" as const })));
}

/** The portrait as something satori can draw: a data URL for files in public/, or the Blob URL fetched with a short timeout. */
export async function loadPhoto(src: string): Promise<string | null> {
  if (!src) return null;
  try {
    if (src.startsWith("/")) {
      if (src.includes("..")) return null;
      const buf = await readFile(join(process.cwd(), "public", src));
      const type = src.endsWith(".png") ? "image/png" : "image/jpeg";
      return `data:${type};base64,${buf.toString("base64")}`;
    }
    const res = await fetch(src, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) return null;
    const type = res.headers.get("content-type") ?? "image/jpeg";
    if (!/^image\/(jpeg|png)/.test(type)) return null; // satori can't draw webp
    return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}
