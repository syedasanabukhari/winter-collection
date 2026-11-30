import { CategoryItem, Product } from '../data/catalog';
import { deleteImageFromIdb, isValidImageSource } from './imageDb';
import {
  collectOrphanedIdbImages,
  findDuplicateCategoryByImage,
} from './imageRegistry';
import {
  readCategoriesStorage,
  readProductsStorage,
  writeCategoriesStorage,
  writeProductsStorage,
} from './storage';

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
  const name = input.name.trim();
  if (!name) {
    throw new Error('Category name is required.');
  }

  const wardrobeGroup = slugifyCategory(input.wardrobeGroup.trim() || name);
  const current = readCategoriesStorage();

  const dupName = current.find((c) => c.name.trim().toLowerCase() === name.toLowerCase());
  if (dupName) {
    throw new Error(`Category "${dupName.name}" already exists.`);
  }
  const dupSlug = current.find(
    (c) => c.wardrobeGroup.trim().toLowerCase() === wardrobeGroup.toLowerCase(),
  );
  if (dupSlug) {
    throw new Error(
      `Category "${dupSlug.name}" already uses the group slug "${wardrobeGroup}". Please choose a unique slug.`,
    );
  }

  const baseId = input.id?.trim() || slugifyCategory(name);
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
    name,
    wardrobeGroup,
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
): { categories: CategoryItem[]; products: Product[] } {
  const current = readCategoriesStorage();
  const existing = current.find((c) => c.id === id);
  if (!existing) {
    throw new Error('Category record could not be found.');
  }

  const nextName = updates.name !== undefined ? updates.name.trim() : existing.name;
  if (!nextName) {
    throw new Error('Category name is required.');
  }

  const nextGroup =
    updates.wardrobeGroup !== undefined
      ? slugifyCategory(updates.wardrobeGroup.trim() || nextName)
      : existing.wardrobeGroup;

  const dupName = current.find(
    (c) => c.id !== id && c.name.trim().toLowerCase() === nextName.toLowerCase(),
  );
  if (dupName) {
    throw new Error(`Category "${dupName.name}" already exists.`);
  }
  const dupSlug = current.find(
    (c) => c.id !== id && c.wardrobeGroup.trim().toLowerCase() === nextGroup.toLowerCase(),
  );
  if (dupSlug) {
    throw new Error(
      `Category "${dupSlug.name}" already uses the group slug "${nextGroup}". Please choose a unique slug.`,
    );
  }

  let nextImage = existing.image;
  if (updates.image !== undefined) {
    const trimmed = updates.image.trim();
    if (!trimmed || !isValidImageSource(trimmed)) {
      throw new Error('Please provide a valid cover image URL or uploaded file.');
    }
    const dup = findDuplicateCategoryByImage(trimmed, current, id);
    if (dup) {
      throw new Error(`Category "${dup.name}" already uses this cover image. Please select a unique image.`);
    }
    nextImage = trimmed;
  }

  const next = current.map((c) =>
    c.id === id
      ? {
          ...c,
          ...updates,
          id: c.id,
          name: nextName,
          wardrobeGroup: nextGroup,
          image: nextImage,
          description:
            updates.description !== undefined ? updates.description.trim() : c.description,
        }
      : c,
  );
  writeCategoriesStorage(next);

  const currentProducts = readProductsStorage();
  let nextProducts = currentProducts;
  const groupChanged = nextGroup !== existing.wardrobeGroup;
  const nameChanged = nextName !== existing.name;

  if (groupChanged || nameChanged) {
    let productsModified = false;
    nextProducts = currentProducts.map((p) => {
      const matchesGroup = p.wardrobeGroup === existing.wardrobeGroup;
      const matchesName = p.category.trim().toLowerCase() === existing.name.trim().toLowerCase();
      if (!matchesGroup && !matchesName) return p;

      productsModified = true;
      return {
        ...p,
        wardrobeGroup: matchesGroup && groupChanged ? nextGroup : p.wardrobeGroup,
        category: matchesName && nameChanged ? nextName : p.category,
      };
    });
    if (productsModified) {
      writeProductsStorage(nextProducts);
    }
  }

  if (nextImage !== existing.image) {
    const orphans = collectOrphanedIdbImages(
      [existing.image],
      nextProducts,
      next,
    );
    for (const uri of orphans) {
      void deleteImageFromIdb(uri);
    }
  }

  return { categories: next, products: nextProducts };
}

export function deleteCategoryInStorage(id: string): CategoryItem[] {
  const current = readCategoriesStorage();
  const target = current.find((c) => c.id === id);
  if (!target) {
    throw new Error('Category record could not be found.');
  }
  const next = current.filter((c) => c.id !== id);
  writeCategoriesStorage(next);

  if (target.image) {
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
