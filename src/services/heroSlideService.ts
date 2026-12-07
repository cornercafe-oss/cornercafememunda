import { insforge, isInsForgeConfigured } from '../lib/insforge';
import { toSafeHttpsImageUrl } from '../lib/security';
import type { HeroSlide, HeroSlideDraft } from '../types';
import type { DatabaseHeroSlide } from '../types/database.types';
import { deleteMenuImage, uploadMenuImage } from './storageService';

const HERO_SLIDE_COLUMNS = 'id, title, image_url, image_key, placement, display_order, is_active';

function normalizeDisplayOrder(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(10000, Math.max(0, Math.trunc(value)));
}

export function toHeroSlide(
  row: Pick<
    DatabaseHeroSlide,
    'id' | 'title' | 'image_url' | 'image_key' | 'placement' | 'display_order' | 'is_active'
  >,
): HeroSlide {
  return {
    id: row.id,
    title: row.title,
    imageUrl: toSafeHttpsImageUrl(row.image_url),
    imageKey: row.image_key,
    placement: row.placement === 'story' ? 'story' : 'hero',
    displayOrder: row.display_order,
    isActive: row.is_active,
  };
}

export async function fetchHeroSlides(
  options: { includeInactive?: boolean } = {},
): Promise<HeroSlide[]> {
  if (!isInsForgeConfigured()) {
    throw new Error('InsForge environment variables are not configured.');
  }

  let query = insforge.database
    .from('hero_slides')
    .select(HERO_SLIDE_COLUMNS)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: true })
    .limit(200);

  if (!options.includeInactive) {
    query = query.eq('is_active', true);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return ((data ?? []) as DatabaseHeroSlide[])
    .map(toHeroSlide)
    .filter((slide) => Boolean(slide.imageUrl));
}

export async function createHeroSlide(draft: HeroSlideDraft): Promise<HeroSlide> {
  const title = draft.title.trim();
  if (!title) throw new Error('Enter a banner title.');
  if (title.length > 80) throw new Error('Banner title must be 80 characters or fewer.');
  if (!draft.imageFile) throw new Error('Choose a banner image to upload.');

  const placement = draft.placement === 'story' ? 'story' : 'hero';
  const uploaded = await uploadMenuImage(draft.imageFile, placement);

  const { data, error } = await insforge.database
    .from('hero_slides')
    .insert([
      {
        title,
        image_url: uploaded.url,
        image_key: uploaded.key,
        placement,
        display_order: normalizeDisplayOrder(draft.displayOrder),
        is_active: draft.isActive,
      },
    ])
    .select(HERO_SLIDE_COLUMNS)
    .single();

  if (error || !data) {
    await deleteMenuImage(uploaded.key).catch(() => {});
    throw new Error(error?.message ?? 'Could not create hero banner.');
  }

  return toHeroSlide(data as DatabaseHeroSlide);
}

export async function updateHeroSlide(
  existing: HeroSlide,
  draft: HeroSlideDraft,
): Promise<HeroSlide> {
  const title = draft.title.trim();
  if (!title) throw new Error('Enter a banner title.');
  if (title.length > 80) throw new Error('Banner title must be 80 characters or fewer.');

  let uploaded: { url: string; key: string } | null = null;
  if (draft.imageFile) {
    uploaded = await uploadMenuImage(draft.imageFile, existing.placement);
  }

  const nextImageUrl = uploaded?.url ?? toSafeHttpsImageUrl(draft.imageUrl);
  const nextImageKey = uploaded?.key ?? existing.imageKey;
  if (!nextImageUrl) {
    throw new Error('Choose a banner image to upload.');
  }

  const { data, error } = await insforge.database
    .from('hero_slides')
    .update({
      title,
      image_url: nextImageUrl,
      image_key: nextImageKey,
      display_order: normalizeDisplayOrder(draft.displayOrder),
      is_active: draft.isActive,
    })
    .eq('id', existing.id)
    .select(HERO_SLIDE_COLUMNS)
    .single();

  if (error || !data) {
    if (uploaded?.key) {
      await deleteMenuImage(uploaded.key).catch(() => {});
    }
    throw new Error(error?.message ?? 'Could not update hero banner.');
  }

  if (uploaded && existing.imageKey && existing.imageKey !== nextImageKey) {
    await deleteMenuImage(existing.imageKey).catch(() => {});
  }

  return toHeroSlide(data as DatabaseHeroSlide);
}

export async function setHeroSlideActive(id: string, isActive: boolean): Promise<HeroSlide> {
  const { data, error } = await insforge.database
    .from('hero_slides')
    .update({ is_active: isActive })
    .eq('id', id)
    .select(HERO_SLIDE_COLUMNS)
    .single();

  if (error || !data) throw new Error(error?.message ?? 'Could not update hero banner status.');
  return toHeroSlide(data as DatabaseHeroSlide);
}

export async function deleteHeroSlide(slide: HeroSlide): Promise<void> {
  const { error } = await insforge.database.from('hero_slides').delete().eq('id', slide.id);
  if (error) throw new Error(error.message);

  if (slide.imageKey && /^(?:hero|story)\//.test(slide.imageKey)) {
    await deleteMenuImage(slide.imageKey).catch(() => {});
  }
}
