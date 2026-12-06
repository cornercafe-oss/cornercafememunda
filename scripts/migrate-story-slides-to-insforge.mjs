import fs from 'node:fs/promises';
import path from 'node:path';
import { createAdminClient } from '@insforge/sdk';

const DRINK_CATEGORY_PATTERN = /^(juices?|hot\s*drinks?|drinks?|beverages?)$/i;

function getMimeType(extOrUrl) {
  const lower = extOrUrl.toLowerCase();
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  return 'image/webp';
}

function getExtFromMime(mime, fallbackName) {
  if (mime === 'image/png') return 'png';
  if (mime === 'image/jpeg') return 'jpg';
  if (mime === 'image/webp') return 'webp';
  const ext = path.extname(fallbackName).replace('.', '').toLowerCase();
  return ext || 'webp';
}

async function resolveConnection() {
  if (process.env.INSFORGE_URL && process.env.INSFORGE_API_KEY) {
    return { baseUrl: process.env.INSFORGE_URL, apiKey: process.env.INSFORGE_API_KEY };
  }
  const raw = await fs.readFile(path.join(process.cwd(), '.insforge', 'project.json'), 'utf8');
  const project = JSON.parse(raw);
  if (!project.oss_host || !project.api_key) {
    throw new Error('Missing oss_host or api_key in .insforge/project.json.');
  }
  return { baseUrl: project.oss_host, apiKey: project.api_key };
}

async function main() {
  const { baseUrl, apiKey } = await resolveConnection();
  const admin = createAdminClient({ baseUrl, apiKey });

  const [
    { data: existingStory, error: storyErr },
    { data: cats, error: catErr },
    { data: items, error: itemErr },
  ] = await Promise.all([
    admin.database
      .from('hero_slides')
      .select('id, image_key, title')
      .eq('placement', 'story')
      .limit(200),
    admin.database.from('menu_categories').select('id, name').eq('is_active', true).limit(100),
    admin.database
      .from('menu_items')
      .select('id, name, slug, category_id, image_url, image_key, display_order, is_active')
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .limit(200),
  ]);

  if (storyErr) throw new Error(`hero_slides lookup failed: ${storyErr.message}`);
  if (catErr) throw new Error(`menu_categories lookup failed: ${catErr.message}`);
  if (itemErr) throw new Error(`menu_items lookup failed: ${itemErr.message}`);

  const existingKeys = new Set((existingStory ?? []).map((row) => row.image_key).filter(Boolean));
  const categoryMap = new Map((cats ?? []).map((c) => [c.id, c.name]));

  const foodItems = (items ?? []).filter((item) => {
    const catName = (categoryMap.get(item.category_id) ?? '').trim();
    return Boolean(item.image_url) && catName && !DRINK_CATEGORY_PATTERN.test(catName);
  });

  let inserted = 0;
  let skipped = 0;

  for (let index = 0; index < foodItems.length; index += 1) {
    const item = foodItems[index];
    const baseName = (item.slug || item.id).toLowerCase().replace(/[^a-z0-9._-]+/g, '-');
    const sourceKeyName = item.image_key ? path.basename(item.image_key) : `${baseName}.webp`;
    const localCandidate = path.join(process.cwd(), 'public', 'menu-items', sourceKeyName);

    let buffer;
    let mime;
    let ext;
    try {
      buffer = await fs.readFile(localCandidate);
      mime = getMimeType(localCandidate);
      ext = getExtFromMime(mime, sourceKeyName);
    } catch {
      const response = await fetch(item.image_url);
      if (!response.ok) {
        throw new Error(`Could not fetch photo for ${item.name}: HTTP ${response.status}`);
      }
      buffer = Buffer.from(await response.arrayBuffer());
      mime =
        response.headers.get('content-type')?.split(';')[0].trim() || getMimeType(item.image_url);
      ext = getExtFromMime(mime, sourceKeyName);
    }

    const targetKey = `story/${baseName}.${ext}`;
    if (existingKeys.has(targetKey)) {
      skipped += 1;
      continue;
    }

    const fileObj = new File([buffer], `${baseName}.${ext}`, { type: mime });
    const { data: uploaded, error: uploadError } = await admin.storage
      .from('menu-images')
      .upload(targetKey, fileObj);

    if (uploadError || !uploaded?.url) {
      throw new Error(`Upload failed for ${item.name}: ${uploadError?.message ?? 'unknown'}`);
    }

    const { error: insertError } = await admin.database.from('hero_slides').insert([
      {
        title: item.name.slice(0, 80),
        image_url: uploaded.url,
        image_key: uploaded.key,
        placement: 'story',
        display_order: index,
        is_active: true,
      },
    ]);

    if (insertError) throw new Error(`Insert failed for ${item.name}: ${insertError.message}`);
    inserted += 1;
  }

  console.log(JSON.stringify({ totalFoodItems: foodItems.length, inserted, skipped }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
