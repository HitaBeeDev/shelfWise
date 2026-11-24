/**
 * Shrinks a photo in the browser to a JPEG data URL under `maxBytes` (CHECKLIST 25.9:
 * return and support photos). Phones take 4–12 MB photos; scaled to 1280 px and
 * re-encoded they fit a few hundred KB without looking worse on screen.
 */
export async function photoToDataUrl(
  file: File,
  maxBytes: number,
  maxSide = 1280,
): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("JPEG, PNG or WebP only");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.85, 0.7, 0.55, 0.4]) {
    const url = canvas.toDataURL("image/jpeg", quality);
    if (dataUrlBytes(url) <= maxBytes) return url;
  }
  throw new Error("This photo is too large even after shrinking it");
}

/** The decoded size of a base64 data URL. */
export function dataUrlBytes(url: string): number {
  const base64 = url.slice(url.indexOf(",") + 1);
  return (
    Math.floor((base64.length * 3) / 4) - (base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0)
  );
}
