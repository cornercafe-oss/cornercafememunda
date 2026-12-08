import { supabase } from '../lib/supabase';

export const MENU_IMAGES_BUCKET = 'menu-images';
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 4096;
const MAX_IMAGE_PIXELS = 16_777_216;
const ALLOWED_MIME_TYPES = new Set(['image/webp', 'image/jpeg', 'image/png']);

type DetectedFormat = {
  mime: 'image/webp' | 'image/jpeg' | 'image/png';
  ext: 'webp' | 'jpg' | 'png';
};

function detectImageSignature(bytes: Uint8Array): DetectedFormat | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: 'png' };
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { mime: 'image/webp', ext: 'webp' };
  }

  return null;
}

async function readImageDimensions(file: File): Promise<{ width: number; height: number }> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file);
    try {
      return { width: bitmap.width, height: bitmap.height };
    } finally {
      bitmap.close();
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    return await new Promise<{ width: number; height: number }>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => reject(new Error('Image decoding failed.'));
      img.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function validateMenuImageFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return 'Please choose a WebP, PNG, or JPEG image.';
  }
  if (file.size <= 0) {
    return 'The selected image file is empty.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image file must be 5 MB or smaller.';
  }
  return null;
}

export async function validateMenuImageContent(file: File): Promise<DetectedFormat> {
  const basicError = validateMenuImageFile(file);
  if (basicError) {
    throw new Error(basicError);
  }

  const headerBuffer = await file.slice(0, 12).arrayBuffer();
  const detected = detectImageSignature(new Uint8Array(headerBuffer));
  if (!detected) {
    throw new Error('Please choose a valid WebP, PNG, or JPEG image.');
  }

  let dims: { width: number; height: number };
  try {
    dims = await readImageDimensions(file);
  } catch {
    throw new Error('The selected image appears corrupted or unsupported.');
  }

  if (
    dims.width <= 0 ||
    dims.height <= 0 ||
    dims.width > MAX_IMAGE_DIMENSION ||
    dims.height > MAX_IMAGE_DIMENSION ||
    dims.width * dims.height > MAX_IMAGE_PIXELS
  ) {
    throw new Error(
      `Image dimensions must be ${MAX_IMAGE_DIMENSION}x${MAX_IMAGE_DIMENSION} pixels or smaller.`,
    );
  }

  return detected;
}

export async function uploadMenuImage(
  file: File,
  folder: 'items' | 'hero' | 'story' = 'items',
): Promise<{ url: string; key: string }> {
  const detected = await validateMenuImageContent(file);

  const uuid =
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  const objectKey = `${folder}/${uuid}.${detected.ext}`;

  const normalizedFile =
    file.type === detected.mime
      ? file
      : new File([file], `${uuid}.${detected.ext}`, { type: detected.mime });

  const { data, error } = await supabase.storage
    .from(MENU_IMAGES_BUCKET)
    .upload(objectKey, normalizedFile, {
      contentType: detected.mime,
      cacheControl: '31536000',
      upsert: false,
    });

  if (error || !data?.path) {
    throw new Error(error?.message ?? 'Image upload failed.');
  }

  const { data: urlData } = supabase.storage.from(MENU_IMAGES_BUCKET).getPublicUrl(data.path);
  return { url: urlData.publicUrl, key: data.path };
}

export async function deleteMenuImage(imageKey: string | null | undefined): Promise<void> {
  const trimmed = imageKey?.trim();
  if (!trimmed) return;
  const { error } = await supabase.storage.from(MENU_IMAGES_BUCKET).remove([trimmed]);
  if (error) {
    throw new Error(error.message);
  }
}
