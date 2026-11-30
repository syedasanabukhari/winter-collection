import { DiscountOffer, Product } from '../data/catalog';
import { deleteImageFromIdb, isValidImageSource } from './imageDb';
import {
  collectOrphanedIdbImages,
  deduplicateImageList,
  validateProductImages,
} from './imageRegistry';
import {
  readCategoriesStorage,
  readDiscountsStorage,
  readProductsStorage,
  writeDiscountsStorage,
  writeProductsStorage,
} from './storage';

export function slugifyProductId(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'winter-piece';
}

export function generateUniqueProductId(title: string, existing: Product[]): string {
  const base = slugifyProductId(title);
  const existingIds = new Set(existing.map((p) => p.id));
  if (!existingIds.has(base)) return base;
  let suffix = 2;
  while (existingIds.has(`${base}-${suffix}`)) {
    suffix += 1;
  }
  return `${base}-${suffix}`;
}

export function computeEffectiveProducts(
  products: Product[],
  discounts: DiscountOffer[],
): Product[] {
  const today = new Date().toISOString().slice(0, 10);

  return products.map((product) => {
    const matchingDiscounts = discounts.filter((d) => {
      if (!d.active || d.percentage <= 0) return false;
      if (d.startDate && today < d.startDate) return false;
      if (d.expiryDate && today > d.expiryDate) return false;
      return d.productIds.includes(product.id);
    });

    if (matchingDiscounts.length === 0) {
      return product;
    }

    const bestDiscount = matchingDiscounts.reduce((best, curr) =>
      curr.percentage > best.percentage ? curr : best,
    );

    const basePrice =
      product.originalPrice && product.originalPrice > product.price
        ? product.originalPrice
        : product.price;

    const discountedPrice = Math.max(
      1,
      Math.min(basePrice, Math.round((basePrice * (100 - bestDiscount.percentage)) / 100)),
    );

    return {
      ...product,
      originalPrice: basePrice,
      price: discountedPrice,
      discount: `${bestDiscount.percentage}% OFF`,
      discountPercent: bestDiscount.percentage,
    };
  });
}

export function getAllProducts(): Product[] {
  return readProductsStorage();
}

function cleanupDiscountsForDeletedProducts(deletedIds: Set<string>): DiscountOffer[] {
  const currentDiscounts = readDiscountsStorage();
  let changed = false;
  const nextDiscounts = currentDiscounts.map((d) => {
    const filtered = d.productIds.filter((pid) => !deletedIds.has(pid));
    if (filtered.length !== d.productIds.length) {
      changed = true;
      return { ...d, productIds: filtered };
    }
    return d;
  });
  if (changed) {
    writeDiscountsStorage(nextDiscounts);
  }
  return nextDiscounts;
}

export function createProductInStorage(
  input: Omit<Product, 'id' | 'rating' | 'reviews' | 'createdAt'> & { id?: string },
): { products: Product[]; created: Product } {
  if (!input.name || !input.name.trim()) {
    throw new Error('Product title is required.');
  }
  if (!input.category || !input.category.trim()) {
    throw new Error('Product category is required.');
  }
  if (typeof input.price !== 'number' || !Number.isFinite(input.price) || input.price <= 0) {
    throw new Error('Enter a valid selling price greater than 0.');
  }
  if (typeof input.stock !== 'number' || !Number.isFinite(input.stock) || input.stock < 0) {
    throw new Error('Stock quantity must be 0 or greater.');
  }
  if (input.stylingImage && !isValidImageSource(input.stylingImage)) {
    throw new Error('Styling look image must be a valid URL, asset path, or uploaded image.');
  }

  const current = readProductsStorage();
  const uniqueId =
    input.id && !current.some((p) => p.id === input.id)
      ? input.id
      : generateUniqueProductId(input.name, current);

  const validation = validateProductImages({
    mainImage: input.image,
    images: input.images ?? (input.image ? [input.image] : []),
    products: current,
  });

  if (!validation.valid) {
    throw new Error(validation.error || 'Invalid product image assignment.');
  }

  const created: Product = {
    ...input,
    name: input.name.trim(),
    category: input.category.trim(),
    id: uniqueId,
    image: validation.cleanedMainImage,
    images: validation.cleanedImages,
    rating: '4.9',
    reviews: 1,
    createdAt: new Date().toISOString(),
  };

  const next = [created, ...current];
  writeProductsStorage(next);
  return { products: next, created };
}

export function updateProductInStorage(
  id: string,
  updates: Partial<Product>,
): Product[] {
  const current = readProductsStorage();
  const existing = current.find((p) => p.id === id);
  if (!existing) {
    throw new Error('Product record could not be found. Please refresh and try again.');
  }

  const nextName = updates.name !== undefined ? updates.name.trim() : existing.name;
  const nextCategory = updates.category !== undefined ? updates.category.trim() : existing.category;
  const nextPrice = updates.price !== undefined ? updates.price : existing.price;
  const nextStock = updates.stock !== undefined ? updates.stock : existing.stock;
  const nextStyling =
    'stylingImage' in updates ? updates.stylingImage : existing.stylingImage;

  if (!nextName) {
    throw new Error('Product title is required.');
  }
  if (!nextCategory) {
    throw new Error('Product category is required.');
  }
  if (typeof nextPrice !== 'number' || !Number.isFinite(nextPrice) || nextPrice <= 0) {
    throw new Error('Enter a valid selling price greater than 0.');
  }
  if (typeof nextStock !== 'number' || !Number.isFinite(nextStock) || nextStock < 0) {
    throw new Error('Stock quantity must be 0 or greater.');
  }
  if (nextStyling && !isValidImageSource(nextStyling)) {
    throw new Error('Styling look image must be a valid URL, asset path, or uploaded image.');
  }

  const candidateImages =
    updates.images !== undefined
      ? updates.images
      : existing.images ?? (existing.image ? [existing.image] : []);
  const candidateMain =
    updates.image !== undefined ? updates.image : existing.image || candidateImages[0] || '';

  const validation = validateProductImages({
    mainImage: candidateMain,
    images: candidateImages,
    products: current,
    excludeProductId: id,
  });

  if (!validation.valid) {
    throw new Error(validation.error || 'Invalid product image assignment.');
  }

  const removedCandidateUrls = deduplicateImageList([
    existing.image,
    ...(existing.images ?? []),
    ...(existing.stylingImage ? [existing.stylingImage] : []),
  ]);

  const next = current.map((p) => {
    if (p.id !== id) return p;
    return {
      ...p,
      ...updates,
      name: nextName,
      category: nextCategory,
      id: p.id,
      image: validation.cleanedMainImage,
      images: validation.cleanedImages,
    };
  });

  writeProductsStorage(next);

  const orphans = collectOrphanedIdbImages(
    removedCandidateUrls,
    next,
    readCategoriesStorage(),
  );
  for (const uri of orphans) {
    void deleteImageFromIdb(uri);
  }

  return next;
}

export function deleteProductInStorage(id: string): {
  products: Product[];
  discounts: DiscountOffer[];
} {
  const current = readProductsStorage();
  const target = current.find((p) => p.id === id);
  if (!target) {
    throw new Error('Product record could not be found.');
  }
  const next = current.filter((p) => p.id !== id);
  writeProductsStorage(next);
  const nextDiscounts = cleanupDiscountsForDeletedProducts(new Set([id]));

  const removedUrls = deduplicateImageList([
    target.image,
    ...(target.images ?? []),
    ...(target.stylingImage ? [target.stylingImage] : []),
  ]);
  const orphans = collectOrphanedIdbImages(
    removedUrls,
    next,
    readCategoriesStorage(),
  );
  for (const uri of orphans) {
    void deleteImageFromIdb(uri);
  }

  return { products: next, discounts: nextDiscounts };
}

export function bulkDeleteProductsInStorage(ids: string[]): {
  products: Product[];
  discounts: DiscountOffer[];
} {
  const toDelete = new Set(ids);
  const current = readProductsStorage();
  const removedProducts = current.filter((p) => toDelete.has(p.id));
  const next = current.filter((p) => !toDelete.has(p.id));
  writeProductsStorage(next);
  const nextDiscounts = cleanupDiscountsForDeletedProducts(toDelete);

  if (removedProducts.length > 0) {
    const removedUrls = deduplicateImageList(
      removedProducts.flatMap((p) => [
        p.image,
        ...(p.images ?? []),
        ...(p.stylingImage ? [p.stylingImage] : []),
      ]),
    );
    const orphans = collectOrphanedIdbImages(
      removedUrls,
      next,
      readCategoriesStorage(),
    );
    for (const uri of orphans) {
      void deleteImageFromIdb(uri);
    }
  }

  return { products: next, discounts: nextDiscounts };
}
