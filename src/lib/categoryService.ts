import { CategoryItem } from '../data/catalog';
import { deleteImageFromIdb, isValidImageSource } from './imageDb';
import {
  collectOrphanedIdbImages,
  findDuplicateCategoryByImage,
} from './imageRegistry';
import { readCategoriesStorage, readProductsStorage, writeCategoriesStorage } from './storage';

function slugifyCategory(name: string): string {
  return (
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'category'
  );
}

export function getAllCategories(): CategoryItem[] {
  return readCategoriesStorage();
}

export function createCategoryInStorage(
  input: Omit<CategoryItem, 'id'> & { id?: string },
): { categories: CategoryItem[]; created: CategoryItem } {
  const current = readCategoriesStorage();
  const baseId = input.id?.trim() || slugifyCategory(input.name);
  const existingIds = new Set(current.map((c) => c.id));
  let uniqueId = baseId;
  let n = 2;
  while (existingIds.has(uniqueId)) {
    uniqueId = `${baseId}-${n++}`;
  }

  const image = input.image.trim();
  if (!image || !isValidImageSource(image)) {
    throw new Error('Please upload or enter a valid cover image for this category.');
  }

  const dup = findDuplicateCategoryByImage(image, current);
  if (dup) {
    throw new Error(`Category "${dup.name}" already uses this cover image. Please select a unique image.`);
  }

  const created: CategoryItem = {
    id: uniqueId,
    name: input.name.trim(),
    wardrobeGroup: input.wardrobeGroup.trim() || slugifyCategory(input.name),
    description: input.description.trim(),
    image,
    status: input.status,
  };

  const next = [...current, created];
  writeCategoriesStorage(next);
  return { categories: next, created };
}

export function updateCategoryInStorage(
  id: string,
  updates: Partial<CategoryItem>,
): CategoryItem[] {
  const current = readCategoriesStorage();
  const existing = current.find((c) => c.id === id);
  if (!existing) return current;

  if (updates.image !== undefined) {
    const trimmed = updates.image.trim();
    if (!trimmed || !isValidImageSource(trimmed)) {
      throw new Error('Please provide a valid cover image URL or uploaded file.');
    }
    const dup = findDuplicateCategoryByImage(trimmed, current, id);
    if (dup) {
      throw new Error(`Category "${dup.name}" already uses this cover image. Please select a unique image.`);
    }
  }

  const next = current.map((c) =>
    c.id === id ? { ...c, ...updates, id: c.id } : c,
  );
  writeCategoriesStorage(next);

  if (updates.image && updates.image !== existing.image) {
    const orphans = collectOrphanedIdbImages(
      [existing.image],
      readProductsStorage(),
      next,
    );
    for (const uri of orphans) {
      void deleteImageFromIdb(uri);
    }
  }

  return next;
}

export function deleteCategoryInStorage(id: string): CategoryItem[] {
  const current = readCategoriesStorage();
  const target = current.find((c) => c.id === id);
  const next = current.filter((c) => c.id !== id);
  writeCategoriesStorage(next);

  if (target?.image) {
    const orphans = collectOrphanedIdbImages(
      [target.image],
      readProductsStorage(),
      next,
    );
    for (const uri of orphans) {
      void deleteImageFromIdb(uri);
    }
  }

  return next;
}
