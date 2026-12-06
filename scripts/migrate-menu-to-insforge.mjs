import fs from 'node:fs/promises';
import path from 'node:path';
import { createAdminClient } from '@insforge/sdk';

const forceUpload = process.argv.includes('--force-upload');
const rootDir = process.cwd();

function slugify(value) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.webp') return 'image/webp';
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  return 'application/octet-stream';
}

async function resolveConnection() {
  if (process.env.INSFORGE_URL && process.env.INSFORGE_API_KEY) {
    return { baseUrl: process.env.INSFORGE_URL, apiKey: process.env.INSFORGE_API_KEY };
  }
  const raw = await fs.readFile(path.join(rootDir, '.insforge', 'project.json'), 'utf8');
  const project = JSON.parse(raw);
  if (!project.oss_host || !project.api_key) {
    throw new Error('Missing oss_host or api_key in .insforge/project.json.');
  }
  return { baseUrl: project.oss_host, apiKey: project.api_key };
}

async function main() {
  const { baseUrl, apiKey } = await resolveConnection();
  const admin = createAdminClient({ baseUrl, apiKey });
  const { seedMenu } = await import(new URL('../src/data/menu.ts', import.meta.url));

  const categoryNames = [...new Set(seedMenu.map((item) => item.category))];
  const categoryPayloads = categoryNames.map((name, index) => ({
    name,
    slug: slugify(name),
    description: null,
    display_order: index,
    is_active: true,
  }));

  const { data: categoryRows, error: categoryError } = await admin.database
    .from('menu_categories')
    .upsert(categoryPayloads, { onConflict: 'slug' })
    .select('id, name, slug');

  if (categoryError) throw new Error(`Category upsert failed: ${categoryError.message}`);
  const categoryByName = new Map((categoryRows ?? []).map((row) => [row.name, row]));

  const { data: existingItems, error: existingError } = await admin.database
    .from('menu_items')
    .select('id, slug, image_url, image_key')
    .limit(500);

  if (existingError) throw new Error(`Existing items lookup failed: ${existingError.message}`);
  const existingBySlug = new Map(
    (existingItems ?? []).filter((r) => r.slug).map((r) => [r.slug, r]),
  );

  const report = {
    totalCategoriesMigrated: categoryPayloads.length,
    totalFoodItemsMigrated: 0,
    totalImagesIdentified: 0,
    successfullyUploadedImages: 0,
    reusedExistingImages: 0,
    missingOrUnmatchedImages: [],
    recordsRequiringManualReview: [],
  };

  const itemPayloads = [];

  for (let index = 0; index < seedMenu.length; index += 1) {
    const dish = seedMenu[index];
    const category = categoryByName.get(dish.category);
    if (!category) {
      throw new Error(`Missing migrated category for "${dish.category}"`);
    }

    const relativeImagePath = dish.image.replace(/^\.\//, '');
    const localImagePath = path.join(rootDir, 'public', relativeImagePath);
    const ext = path.extname(localImagePath) || '.webp';
    const targetKey = `items/${dish.id}${ext}`;
    const existing = existingBySlug.get(dish.id);

    let imageUrl = existing?.image_url ?? null;
    let imageKey = existing?.image_key ?? null;

    let fileBuffer = null;
    try {
      const stat = await fs.stat(localImagePath);
      if (stat.isFile() && stat.size > 0) {
        fileBuffer = await fs.readFile(localImagePath);
        report.totalImagesIdentified += 1;
      } else {
        report.missingOrUnmatchedImages.push({
          id: dish.id,
          name: dish.name,
          path: localImagePath,
          reason: 'Empty file',
        });
      }
    } catch {
      report.missingOrUnmatchedImages.push({
        id: dish.id,
        name: dish.name,
        path: localImagePath,
        reason: 'File not found',
      });
    }

    if (fileBuffer) {
      if (!forceUpload && existing?.image_key === targetKey && existing?.image_url) {
        report.reusedExistingImages += 1;
      } else {
        const mimeType = getMimeType(localImagePath);
        const fileObj = new File([fileBuffer], `${dish.id}${ext}`, { type: mimeType });
        const { data: uploaded, error: uploadError } = await admin.storage
          .from('menu-images')
          .upload(targetKey, fileObj);
        if (uploadError || !uploaded) {
          report.recordsRequiringManualReview.push({
            id: dish.id,
            name: dish.name,
            reason: `Image upload failed: ${uploadError?.message ?? 'unknown error'}`,
          });
        } else {
          imageUrl = uploaded.url;
          imageKey = uploaded.key;
          report.successfullyUploadedImages += 1;
        }
      }
    } else if (!imageUrl) {
      report.recordsRequiringManualReview.push({
        id: dish.id,
        name: dish.name,
        reason: 'No local image file available',
      });
    }

    itemPayloads.push({
      category_id: category.id,
      slug: dish.id,
      name: dish.name,
      description: dish.description || null,
      price: dish.price,
      size_prices: dish.sizePrices ?? null,
      vegetarian: Boolean(dish.vegetarian),
      image_url: imageUrl,
      image_key: imageKey,
      is_available: Boolean(dish.available),
      is_active: true,
      display_order: index,
    });
  }

  const { data: upsertedItems, error: itemsError } = await admin.database
    .from('menu_items')
    .upsert(itemPayloads, { onConflict: 'slug' })
    .select('id, slug, name');

  if (itemsError) throw new Error(`Menu items upsert failed: ${itemsError.message}`);
  report.totalFoodItemsMigrated = upsertedItems?.length ?? 0;

  console.log(JSON.stringify(report, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
