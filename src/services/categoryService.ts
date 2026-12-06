import { insforge } from '../lib/insforge';
import type { CategoryDraft, MenuCategory } from '../types';
import type { DatabaseMenuCategory } from '../types/database.types';

const CATEGORY_COLUMNS = 'id, name, slug, description, display_order, is_active';

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function toMenuCategory(row: Pick<DatabaseMenuCategory, 'id' | 'name' | 'slug' | 'description' | 'display_order' | 'is_active'>): MenuCategory {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description ?? '',
    displayOrder: row.display_order,
    isActive: row.is_active,
  };
}

export async function fetchCategories(options: { includeInactive?: boolean } = {}): Promise<MenuCategory[]> {
  let query = insforge.database
    .from('menu_categories')
    .select(CATEGORY_COLUMNS)
    .order('display_order', { ascending: true })
    .order('name', { ascending: true })
    .limit(100);

  if (!options.includeInactive) {
    query = query.eq('is_active', true);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return ((data ?? []) as DatabaseMenuCategory[]).map(toMenuCategory);
}

export async function createCategory(draft: CategoryDraft): Promise<MenuCategory> {
  const name = draft.name.trim();
  if (!name) throw new Error('Enter a category name.');

  const baseSlug = slugify(name) || `category-${Date.now()}`;
  const payload = {
    name,
    slug: baseSlug,
    description: draft.description.trim() || null,
    display_order: Number.isFinite(draft.displayOrder) ? Math.trunc(draft.displayOrder) : 0,
    is_active: draft.isActive,
  };

  let { data, error } = await insforge.database
    .from('menu_categories')
    .insert([payload])
    .select(CATEGORY_COLUMNS)
    .single();

  if (error && /duplicate|unique/i.test(error.message)) {
    const suffix = Math.random().toString(36).slice(2, 6);
    ({ data, error } = await insforge.database
      .from('menu_categories')
      .insert([{ ...payload, slug: `${baseSlug}-${suffix}` }])
      .select(CATEGORY_COLUMNS)
      .single());
  }

  if (error || !data) throw new Error(error?.message ?? 'Could not create category.');
  return toMenuCategory(data as DatabaseMenuCategory);
}

export async function updateCategory(id: string, draft: CategoryDraft): Promise<MenuCategory> {
  const name = draft.name.trim();
  if (!name) throw new Error('Enter a category name.');

  const { data, error } = await insforge.database
    .from('menu_categories')
    .update({
      name,
      description: draft.description.trim() || null,
      display_order: Number.isFinite(draft.displayOrder) ? Math.trunc(draft.displayOrder) : 0,
      is_active: draft.isActive,
    })
    .eq('id', id)
    .select(CATEGORY_COLUMNS)
    .single();

  if (error || !data) throw new Error(error?.message ?? 'Could not update category.');
  return toMenuCategory(data as DatabaseMenuCategory);
}

export async function setCategoryActive(id: string, isActive: boolean): Promise<MenuCategory> {
  const { data, error } = await insforge.database
    .from('menu_categories')
    .update({ is_active: isActive })
    .eq('id', id)
    .select(CATEGORY_COLUMNS)
    .single();

  if (error || !data) throw new Error(error?.message ?? 'Could not update category status.');
  return toMenuCategory(data as DatabaseMenuCategory);
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await insforge.database
    .from('menu_categories')
    .delete()
    .eq('id', id);

  if (error) {
    if (/foreign key|23503|violates/i.test(error.message)) {
      throw new Error('This category has dishes assigned to it. Deactivate the category or move its dishes first.');
    }
    throw new Error(error.message);
  }
}
