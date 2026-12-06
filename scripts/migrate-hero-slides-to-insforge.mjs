import fs from 'node:fs/promises';
import path from 'node:path';
import { createAdminClient } from '@insforge/sdk';

const HERO_SEED_SLIDES = [
  {
    file: 'corner-cafe-storefront-hero.webp',
    title: 'Corner Cafe storefront illuminated at night',
  },
  {
    file: 'corner-cafe-hero-storefront.jpg',
    title: 'Corner Cafe exterior view at night',
  },
  {
    file: 'corner-cafe-hero-shawarma.webp',
    title: 'Freshly roasted chicken shawarma spit at Corner Cafe',
  },
  {
    file: 'corner-cafe-hero-alfaham-grill.webp',
    title: 'Charcoal-grilled Al Faham cooking over hot embers at Corner Cafe',
  },
  {
    file: 'corner-cafe-hero-delivery.webp',
    title: 'Corner Cafe home delivery available — call 9061216864',
  },
  {
    file: 'corner-cafe-hero-bulk-orders.webp',
    title: 'Corner Cafe takes bulk and party orders',
  },
];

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

  const { data: existingRows, error: existingError } = await admin.database
    .from('hero_slides')
    .select('id, image_key')
    .limit(100);

  if (existingError) throw new Error(`hero_slides lookup failed: ${existingError.message}`);
  const existingKeys = new Set((existingRows ?? []).map((row) => row.image_key).filter(Boolean));

  let inserted = 0;
  let skipped = 0;

  for (let index = 0; index < HERO_SEED_SLIDES.length; index += 1) {
    const slide = HERO_SEED_SLIDES[index];
    const targetKey = `hero/${slide.file}`;
    if (existingKeys.has(targetKey)) {
      skipped += 1;
      continue;
    }

    const localPath = path.join(process.cwd(), 'public', 'images', slide.file);
    const buffer = await fs.readFile(localPath);
    const fileObj = new File([buffer], slide.file, { type: getMimeType(localPath) });

    const { data: uploaded, error: uploadError } = await admin.storage
      .from('menu-images')
      .upload(targetKey, fileObj);

    if (uploadError || !uploaded?.url) {
      throw new Error(`Upload failed for ${slide.file}: ${uploadError?.message ?? 'unknown'}`);
    }

    const { error: insertError } = await admin.database.from('hero_slides').insert([
      {
        title: slide.title,
        image_url: uploaded.url,
        image_key: uploaded.key,
        display_order: index,
        is_active: true,
      },
    ]);

    if (insertError) throw new Error(`Insert failed for ${slide.file}: ${insertError.message}`);
    inserted += 1;
  }

  console.log(JSON.stringify({ totalSlides: HERO_SEED_SLIDES.length, inserted, skipped }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
