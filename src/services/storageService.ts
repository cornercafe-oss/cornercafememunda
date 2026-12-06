import { insforge } from '../lib/insforge';

export const MENU_IMAGES_BUCKET = 'menu-images';
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/webp', 'image/jpeg', 'image/png']);

const EXTENSION_BY_MIME: Record<string, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
};

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function validateMenuImageFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return 'Please choose a WebP, PNG, or JPEG image.';
  }
  if (file.size <= 0) {
    return 'The selected image file is empty.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image file must be 10 MB or smaller.';
  }
  return null;
}

export async function uploadMenuImage(file: File, dishName: string): Promise<{ url: string; key: string }> {
  const validationError = validateMenuImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const ext = EXTENSION_BY_MIME[file.type] ?? 'webp';
  const baseSlug = slugify(dishName) || 'dish';
  const suffix = globalThis.crypto?.randomUUID?.().slice(0, 8) ?? Math.random().toString(36).slice(2, 10);
  const objectKey = `items/${baseSlug}-${Date.now()}-${suffix}.${ext}`;

  const { data, error } = await insforge.storage
    .from(MENU_IMAGES_BUCKET)
    .upload(objectKey, file);

  if (error || !data?.url || !data?.key) {
    throw new Error(error?.message ?? 'Image upload failed.');
  }

  return { url: data.url, key: data.key };
}

export async function deleteMenuImage(imageKey: string | null | undefined): Promise<void> {
  const trimmed = imageKey?.trim();
  if (!trimmed) return;
  const { error } = await insforge.storage.from(MENU_IMAGES_BUCKET).remove(trimmed);
  if (error) {
    throw new Error(error.message);
  }
}
