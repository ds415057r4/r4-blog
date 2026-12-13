const MAX_IMAGE_EDGE = 2048;
const WEBP_QUALITY = 0.85;
const PNG_SIGNATURE_LENGTH = 8;
const PNG_CHUNK_HEADER_LENGTH = 8;
const PNG_CHUNK_OVERHEAD = 12;
const PNG_ANIMATION_CONTROL = 0x6163544c; // acTL
const PNG_IMAGE_DATA = 0x49444154; // IDAT

async function isStaticPng(file: File): Promise<boolean> {
  // An animated PNG declares its animation before the first image data chunk.
  for (let offset = PNG_SIGNATURE_LENGTH; offset + PNG_CHUNK_HEADER_LENGTH <= file.size;) {
    const header = new DataView(await file.slice(offset, offset + PNG_CHUNK_HEADER_LENGTH).arrayBuffer());
    const type = header.getUint32(4);
    if (type === PNG_ANIMATION_CONTROL) return false;
    if (type === PNG_IMAGE_DATA) return true;
    offset += PNG_CHUNK_OVERHEAD + header.getUint32(0);
  }
  return false;
}

export async function optimizeImageUpload(file: File): Promise<File> {
  if (file.type !== "image/jpeg" && file.type !== "image/png") return file;

  try {
    if (file.type === "image/png" && !(await isStaticPng(file))) return file;
    const bitmap = await createImageBitmap(file);
    try {
      const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) return file;
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      const encoded = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/webp", WEBP_QUALITY)
      );
      if (!encoded || encoded.type !== "image/webp" || encoded.size >= file.size) return file;

      const name = file.name.replace(/\.[^.]+$/, "");
      return new File([encoded], `${name}.webp`, { type: encoded.type });
    } finally {
      bitmap.close();
    }
  } catch {
    return file;
  }
}
