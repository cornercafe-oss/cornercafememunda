export const config = {
  runtime: 'edge',
};

const VALID_KEY_PATTERN = /^(?:items|hero|story)\/[a-z0-9._-]+\.(?:webp|png|jpe?g)$/i;
const ALLOWED_IMAGE_TYPES = new Set(['image/webp', 'image/png', 'image/jpeg']);
const UPSTREAM_TIMEOUT_MS = 8000;

export default async function handler(request) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed', { status: 405 });
  }

  const requestUrl = new URL(request.url);
  const key = requestUrl.searchParams.get('key')?.trim() ?? '';
  if (!key || key.includes('..') || !VALID_KEY_PATTERN.test(key)) {
    return new Response('Invalid image key', { status: 400 });
  }

  const baseUrl = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    'https://dgfckoymkceabgcmasef.supabase.co'
  )
    .trim()
    .replace(/\/+$/, '');
  const encodedKey = key
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  const upstreamUrl = `${baseUrl}/storage/v1/object/public/menu-images/${encodedKey}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const upstream = await fetch(upstreamUrl, {
      method: request.method,
      redirect: 'follow',
      signal: controller.signal,
    });

    if (!upstream.ok) {
      return new Response('Image not found', { status: upstream.status === 404 ? 404 : 502 });
    }

    const contentType =
      upstream.headers.get('content-type')?.split(';')[0].trim().toLowerCase() ?? '';
    if (!ALLOWED_IMAGE_TYPES.has(contentType)) {
      return new Response('Unsupported image format', { status: 415 });
    }

    const headers = new Headers();
    headers.set('Content-Type', contentType);
    headers.set(
      'Cache-Control',
      'public, max-age=86400, s-maxage=31536000, stale-while-revalidate=86400',
    );
    headers.set(
      'Vercel-CDN-Cache-Control',
      'public, s-maxage=31536000, stale-while-revalidate=86400',
    );
    headers.set('X-Content-Type-Options', 'nosniff');

    const contentLength = upstream.headers.get('content-length');
    if (contentLength) headers.set('Content-Length', contentLength);

    return new Response(request.method === 'HEAD' ? null : upstream.body, {
      status: 200,
      headers,
    });
  } catch {
    return new Response('Upstream image fetch failed', { status: 502 });
  } finally {
    clearTimeout(timer);
  }
}
