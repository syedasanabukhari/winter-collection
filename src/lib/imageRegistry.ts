import {
  CategoryItem,
  GALLERY_LOOKS,
  IMAGES,
  INITIAL_CATEGORIES,
  PRODUCTS,
  Product,
  SHAWL_TYPES,
} from '../data/catalog';
import { IDB_PREFIX, isValidImageSource } from './imageDb';

export interface ProductImageRecord {
  main: string;
  gallery: string[];
  styling?: string;
}

/**
 * Centralized product-ID -> image registry built from curated catalog seeds.
 */
export const PRODUCT_IMAGE_REGISTRY: Record<string, ProductImageRecord> = Object.fromEntries(
  PRODUCTS.map((p) => [
    p.id,
    {
      main: p.image,
      gallery: p.images && p.images.length > 0 ? p.images : [p.image],
      styling: p.stylingImage,
    },
  ]),
);

/**
 * Centralized category-ID -> cover image registry.
 */
export const CATEGORY_IMAGE_REGISTRY: Record<string, string> = Object.fromEntries(
  INITIAL_CATEGORIES.map((c) => [c.id, c.image]),
);

/**
 * Centralized homepage & editorial section images (reserved against reuse in product cards).
 */
export const SECTION_IMAGE_REGISTRY = {
  heroDraped: IMAGES.heroDraped,
  shawlBannerWide: IMAGES.shawlBannerWide,
  shawlMacroEmbroidery: IMAGES.shawlMacroEmbroidery,
  shawlTypes: Object.fromEntries(SHAWL_TYPES.map((s) => [s.id, s.image])),
  galleryLooks: Object.fromEntries(GALLERY_LOOKS.map((g) => [g.id, g.image])),
} as const;

/**
 * Maps seed IDs whose previous default URLs had accidental duplicates/mismatches
 * so existing localStorage sessions seamlessly upgrade without touching custom admin uploads.
 */
export const LEGACY_SEED_DUPLICATE_MAP: Record<string, Set<string>> = {
  'black-embroidered-shawl': new Set([IMAGES.shawlKashmiriBrown, IMAGES.galleryOutdoorWinter]),
  'charcoal-merino-sweater': new Set([IMAGES.catSweaters]),
  'cream-cable-sweater': new Set([IMAGES.catSweaters]),
  'espresso-merino-cardigan': new Set([IMAGES.shawlPrintedWool]),
  'chocolate-wool-coat': new Set([IMAGES.catWinterSuits]),
  'camel-trench-coat': new Set([IMAGES.galleryOutdoorWinter]),
  'cashmere-accessories-set': new Set([IMAGES.catAccessories]),
  'kani-border-shawl': new Set([IMAGES.heroDraped]),
  'sozni-detail-luxury': new Set([IMAGES.shawlMacroEmbroidery]),
};

export const LEGACY_CATEGORY_DUPLICATE_MAP: Record<string, Set<string>> = {
  'winter-shawls': new Set([IMAGES.shawlPashminaCream]),
  cardigans: new Set([IMAGES.shawlPrintedWool]),
  'coats-jackets': new Set([IMAGES.galleryOutdoorWinter]),
};

export const SEED_PRODUCT_IDS = new Set(PRODUCTS.map((p) => p.id));

export function normalizeImageUrl(url: string): string {
  return url.trim();
}

export function buildReservedSectionMap(): Map<string, string> {
  const reserved = new Map<string, string>();
  reserved.set(IMAGES.heroDraped, 'Hero Banner');
  reserved.set(IMAGES.shawlBannerWide, 'Shawl Collection Wide Banner');
  reserved.set(IMAGES.shawlMacroEmbroidery, 'Shawl Collection Craft Close-Up');
  for (const look of GALLERY_LOOKS) {
    reserved.set(look.image, `Gallery: ${look.title}`);
  }
  for (const st of SHAWL_TYPES) {
    reserved.set(st.image, `Shawl Tradition: ${st.title}`);
  }
  for (const cat of INITIAL_CATEGORIES) {
    reserved.set(cat.image, `Category Card: ${cat.name}`);
  }
  return reserved;
}

export function findReservedSectionLabel(url: string): string | null {
  const normalized = normalizeImageUrl(url);
  if (!normalized) return null;
  return buildReservedSectionMap().get(normalized) ?? null;
}

export function findDuplicateProductByImage(
  imageUrl: string,
  products: Product[],
  excludeProductId?: string,
): Product | null {
  const normalized = normalizeImageUrl(imageUrl);
  if (!normalized) return null;
  return (
    products.find(
      (p) => p.id !== excludeProductId && normalizeImageUrl(p.image) === normalized,
    ) ?? null
  );
}

export function findDuplicateCategoryByImage(
  imageUrl: string,
  categories: CategoryItem[],
  excludeCategoryId?: string,
): CategoryItem | null {
  const normalized = normalizeImageUrl(imageUrl);
  if (!normalized) return null;
  return (
    categories.find(
      (c) => c.id !== excludeCategoryId && normalizeImageUrl(c.image) === normalized,
    ) ?? null
  );
}

export function deduplicateImageList(list: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    const clean = normalizeImageUrl(item);
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
  }
  return out;
}

export interface ProductImageValidationResult {
  valid: boolean;
  error?: string;
  warning?: string;
  cleanedMainImage: string;
  cleanedImages: string[];
}

export function validateProductImages(params: {
  mainImage: string;
  images: string[];
  products: Product[];
  excludeProductId?: string;
}): ProductImageValidationResult {
  const dedupedGallery = deduplicateImageList(params.images);
  const candidateMain = normalizeImageUrl(params.mainImage) || dedupedGallery[0] || '';

  if (!candidateMain) {
    return {
      valid: false,
      error: 'Please upload or enter a unique product image before saving.',
      cleanedMainImage: '',
      cleanedImages: dedupedGallery,
    };
  }

  if (!isValidImageSource(candidateMain)) {
    return {
      valid: false,
      error: 'Main product image must be a valid https://, http://, relative path, or uploaded file.',
      cleanedMainImage: candidateMain,
      cleanedImages: dedupedGallery,
    };
  }

  const invalidGalleryUrl = dedupedGallery.find((u) => !isValidImageSource(u));
  if (invalidGalleryUrl) {
    return {
      valid: false,
      error: `Invalid image URL detected in gallery: "${invalidGalleryUrl}".`,
      cleanedMainImage: candidateMain,
      cleanedImages: dedupedGallery,
    };
  }

  const duplicateOwner = findDuplicateProductByImage(
    candidateMain,
    params.products,
    params.excludeProductId,
  );
  if (duplicateOwner) {
    return {
      valid: false,
      error: `Duplicate main image detected: "${duplicateOwner.name}" already uses this image. Please upload or select a unique image.`,
      cleanedMainImage: candidateMain,
      cleanedImages: dedupedGallery,
    };
  }

  const reservedSection = findReservedSectionLabel(candidateMain);
  const orderedGallery = deduplicateImageList([candidateMain, ...dedupedGallery]);

  return {
    valid: true,
    warning: reservedSection
      ? `Note: this image is also used in "${reservedSection}". Consider a dedicated product shot.`
      : undefined,
    cleanedMainImage: candidateMain,
    cleanedImages: orderedGallery,
  };
}

/**
 * Finds `idb://` URIs that are no longer referenced by any remaining product or category.
 */
export function collectOrphanedIdbImages(
  removedCandidateUrls: string[],
  remainingProducts: Product[],
  remainingCategories: CategoryItem[],
): string[] {
  const activeUrls = new Set<string>();
  for (const p of remainingProducts) {
    if (p.image) activeUrls.add(p.image);
    for (const img of p.images ?? []) activeUrls.add(img);
    if (p.stylingImage) activeUrls.add(p.stylingImage);
  }
  for (const c of remainingCategories) {
    if (c.image) activeUrls.add(c.image);
  }

  const orphaned = new Set<string>();
  for (const u of removedCandidateUrls) {
    if (u && u.startsWith(IDB_PREFIX) && !activeUrls.has(u)) {
      orphaned.add(u);
    }
  }
  return Array.from(orphaned);
}
