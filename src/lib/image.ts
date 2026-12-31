export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_PICK_BYTES = 12 * 1024 * 1024;

/** Returns a message for the user, or null when the file is fine. */
export function checkFile(file: File) {
  if (!IMAGE_TYPES.includes(file.type)) return "That file type isn't supported. Choose a JPG, PNG or WebP image.";
  if (file.size > MAX_PICK_BYTES) return "That image is over 12 MB. Choose a smaller one, or take a new photo here.";
  return null;
}

/** Re-encodes as JPEG within `max` pixels. This also strips metadata such as GPS position. */
export async function shrink(source: Blob, max: number) {
  const bitmap = await createImageBitmap(source);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.85);
}

export const toBlob = async (dataUrl: string) => (await fetch(dataUrl)).blob();
