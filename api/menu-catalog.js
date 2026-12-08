export const config = {
  runtime: 'edge',
};

const UPSTREAM_TIMEOUT_MS = 8000;
const CATEGORY_COLUMNS = 'id,name,slug,description,display_order,is_active';
const ITEM_COLUMNS =
  'id,category_id,slug,name,description,price,size_prices,image_url,image_key,is_available,is_active,display_order';
const SLIDE_COLUMNS = 'id,title,image_url,image_key,placement,display_order,is_active';

async function fetchJsonWithTimeout(url, headers) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const response = await fetch(url, { headers, signal: controller.signal });
    if (!response.ok) {
      throw new Error(`Upstream status ${response.status}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(request) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed', { status: 405 });
  }

  const baseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  if (!baseUrl || !anonKey) {
    return new Response(JSON.stringify({ error: 'Catalog cache not configured' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  }

  const requestUrl = new URL(request.url);
  const versionParam = requestUrl.searchParams.get('v')?.trim() ?? '';
  const hasVersionToken = Boolean(versionParam);

  const authHeaders = {
    apikey: anonKey,
    Accept: 'application/json',
    ...(anonKey.startsWith('eyJ') ? { Authorization: `Bearer ${anonKey}` } : {}),
  };

  try {
    const [categoriesRaw, itemsRaw, slidesRaw] = await Promise.all([
      fetchJsonWithTimeout(
        `${baseUrl}/rest/v1/menu_categories?select=${CATEGORY_COLUMNS}&is_active=eq.true&order=display_order.asc,name.asc&limit=100`,
        authHeaders,
      ),
      fetchJsonWithTimeout(
        `${baseUrl}/rest/v1/menu_items?select=${ITEM_COLUMNS}&is_active=eq.true&order=display_order.asc,name.asc&limit=500`,
        authHeaders,
      ),
      fetchJsonWithTimeout(
        `${baseUrl}/rest/v1/hero_slides?select=${SLIDE_COLUMNS}&is_active=eq.true&order=display_order.asc,created_at.asc&limit=200`,
        authHeaders,
      ),
    ]);

    const categories = Array.isArray(categoriesRaw) ? categoriesRaw : [];
    const categoryOrder = new Map(
      categories.map((cat) => [cat.id, Number(cat.display_order) || 0]),
    );

    const items = (Array.isArray(itemsRaw) ? itemsRaw : [])
      .filter((row) => categoryOrder.has(row.category_id))
      .sort((a, b) => {
        const catA = categoryOrder.get(a.category_id) ?? Number.MAX_SAFE_INTEGER;
        const catB = categoryOrder.get(b.category_id) ?? Number.MAX_SAFE_INTEGER;
        if (catA !== catB) return catA - catB;
        const orderA = Number(a.display_order) || 0;
        const orderB = Number(b.display_order) || 0;
        if (orderA !== orderB) return orderA - orderB;
        return String(a.name ?? '').localeCompare(String(b.name ?? ''));
      });

    const slides = Array.isArray(slidesRaw) ? slidesRaw : [];

    const edgeMaxAge = hasVersionToken ? 60 : 30;
    const browserMaxAge = hasVersionToken ? 20 : 10;

    const headers = new Headers({
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': `public, max-age=${browserMaxAge}, s-maxage=${edgeMaxAge}, stale-while-revalidate=300`,
      'Vercel-CDN-Cache-Control': `public, s-maxage=${edgeMaxAge}, stale-while-revalidate=300`,
      'X-Content-Type-Options': 'nosniff',
    });

    if (request.method === 'HEAD') {
      return new Response(null, { status: 200, headers });
    }

    return new Response(
      JSON.stringify({
        categories,
        items,
        slides,
        version: versionParam || null,
      }),
      { status: 200, headers },
    );
  } catch {
    return new Response(JSON.stringify({ error: 'Upstream catalog unavailable' }), {
      status: 502,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  }
}
