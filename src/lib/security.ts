const SAFE_STORAGE_KEY_PATTERN = /^(?:items|hero|story)\/[a-z0-9._-]+\.(?:webp|png|jpe?g)$/i;

export function toSafeHttpsImageUrl(raw: string | null | undefined): string {
  const trimmed = raw?.trim() ?? '';
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

export function resolveOptimizedMenuImageUrl(
  rawUrl: string | null | undefined,
  imageKey: string | null | undefined,
  preferDirect = false,
): string {
  const safeUrl = toSafeHttpsImageUrl(rawUrl);
  if (!safeUrl) return '';
  if (
    !preferDirect &&
    import.meta.env.PROD &&
    typeof window !== 'undefined' &&
    window.location.protocol !== 'file:' &&
    imageKey &&
    SAFE_STORAGE_KEY_PATTERN.test(imageKey)
  ) {
    return `/api/menu-image?key=${encodeURIComponent(imageKey)}`;
  }
  return safeUrl;
}

export function toSafeAdminError(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : '';
  const lower = message.toLowerCase();

  if (
    lower.includes('jwt') ||
    lower.includes('expired') ||
    lower.includes('unauthorized') ||
    lower.includes('401')
  ) {
    return 'Your admin session expired. Please sign in again.';
  }
  if (
    lower.includes('row-level security') ||
    lower.includes('permission denied') ||
    lower.includes('403')
  ) {
    return 'You do not have permission to perform this action.';
  }
  if (lower.includes('duplicate') || lower.includes('unique')) {
    return 'An item or category with that name already exists.';
  }
  if (lower.includes('foreign key') || lower.includes('23503')) {
    return 'This category has dishes assigned to it. Deactivate it or move its dishes first.';
  }
  if (
    lower.includes('check constraint') ||
    lower.includes('price') ||
    lower.includes('display_order')
  ) {
    return 'Please check that all fields have valid values.';
  }
  if (
    lower.includes('webp, png, or jpeg') ||
    lower.includes('5 mb') ||
    lower.includes('corrupted') ||
    lower.includes('dimensions') ||
    lower.includes('empty') ||
    lower.includes('verify your email') ||
    lower.includes('invalid username or password') ||
    lower.includes('not authorized') ||
    lower.includes('enter ') ||
    lower.includes('choose ')
  ) {
    return message;
  }

  return fallback;
}

export function isAuthExpiredError(error: unknown): boolean {
  const message = error instanceof Error ? error.message.toLowerCase() : '';
  return (
    message.includes('jwt') ||
    message.includes('expired') ||
    message.includes('not authenticated') ||
    message.includes('401')
  );
}
