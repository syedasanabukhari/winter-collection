import { PRODUCTS, type Product } from '../data/catalog.ts';

export interface ProductSearchFilters {
  query?: string;
  category?: string;
  color?: string;
  material?: string;
  minPrice?: number;
  maxPrice?: number;
  discountedOnly?: boolean;
  tag?: 'bestseller' | 'new';
  baseProductIds?: string[];
  includeInactive?: boolean;
}

export interface SearchFilterContext {
  filters: ProductSearchFilters;
  lastProductIds: string[];
}

const KNOWN_COLORS = [
  'black',
  'charcoal',
  'cream',
  'ivory',
  'beige',
  'brown',
  'chocolate',
  'espresso',
  'camel',
  'gold',
  'grey',
  'gray',
  'maroon',
  'emerald',
  'navy',
];

const CATEGORY_ALIASES: Array<{ terms: string[]; categoryFilter: string }> = [
  { terms: ['pashmina'], categoryFilter: 'pashmina' },
  { terms: ['kashmiri', 'kani'], categoryFilter: 'kashmiri' },
  { terms: ['embroidered', 'sozni', 'aari'], categoryFilter: 'embroidered' },
  { terms: ['printed'], categoryFilter: 'printed' },
  { terms: ['shawl', 'shawls', 'wrap', 'wraps'], categoryFilter: 'shawl' },
  { terms: ['sweater', 'sweaters', 'pullover', 'knitwear'], categoryFilter: 'sweater' },
  { terms: ['cardigan', 'cardigans'], categoryFilter: 'cardigan' },
  { terms: ['suit', 'suits', 'khaddar'], categoryFilter: 'suit' },
  { terms: ['coat', 'coats', 'jacket', 'jackets', 'trench', 'outerwear'], categoryFilter: 'coat' },
  { terms: ['accessory', 'accessories', 'scarf', 'gloves', 'beanie'], categoryFilter: 'accessories' },
];

const KNOWN_MATERIALS = [
  'pashmina',
  'cashmere',
  'merino',
  'wool',
  'khaddar',
  'embroidered',
  'knit',
  'printed',
  'sozni',
  'kani',
  'velvet',
];

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array<number>(b.length + 1);

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) {
      prev[j] = curr[j];
    }
  }
  return prev[b.length];
}

function fuzzyIncludes(haystackWords: string[], haystackFull: string, token: string): boolean {
  const normalized = token.toLowerCase().trim();
  if (!normalized) return true;
  const stem = normalized.endsWith('s') && normalized.length > 3 ? normalized.slice(0, -1) : normalized;

  if (haystackFull.includes(normalized) || haystackFull.includes(stem)) {
    return true;
  }

  if (normalized.length >= 4) {
    const maxDist = normalized.length >= 7 ? 2 : 1;
    return haystackWords.some((word) => {
      if (Math.abs(word.length - normalized.length) > maxDist) return false;
      return levenshtein(word, normalized) <= maxDist || levenshtein(word, stem) <= maxDist;
    });
  }

  return false;
}

function matchCategoryFilter(product: Product, categoryFilter: string): boolean {
  const cat = categoryFilter.toLowerCase().trim();
  const searchable = `${product.category} ${product.wardrobeGroup} ${product.name} ${product.material} ${product.embroideryType ?? ''}`.toLowerCase();

  if (cat === 'shawl' || cat === 'shawls') {
    return product.wardrobeGroup === 'shawls' || searchable.includes('shawl');
  }
  if (cat === 'sweater' || cat === 'sweaters') {
    return product.wardrobeGroup === 'sweaters';
  }
  if (cat === 'cardigan' || cat === 'cardigans') {
    return product.wardrobeGroup === 'cardigans';
  }
  if (cat === 'suit' || cat === 'suits') {
    return product.wardrobeGroup === 'suits';
  }
  if (cat === 'coat' || cat === 'coats' || cat === 'jacket' || cat === 'jackets') {
    return product.wardrobeGroup === 'coats' || product.name.toLowerCase().includes('coat');
  }
  if (cat === 'accessories' || cat === 'accessory') {
    return product.wardrobeGroup === 'accessories';
  }
  return searchable.includes(cat);
}

export function searchCatalog(
  filters: ProductSearchFilters = {},
  catalogProducts: Product[] = PRODUCTS,
): Product[] {
  const activePool = filters.includeInactive
    ? catalogProducts
    : catalogProducts.filter((p) => p.status !== 'draft');

  const pool =
    filters.baseProductIds && filters.baseProductIds.length > 0
      ? activePool.filter((p) => filters.baseProductIds!.includes(p.id))
      : activePool;

  const queryTokens = (filters.query || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);

  return pool.filter((product) => {
    const fullText = `${product.name} ${product.category} ${product.wardrobeGroup} ${product.color} ${product.material} ${product.description} ${product.origin} ${product.embroideryType ?? ''} ${product.borderDesign ?? ''}`.toLowerCase();
    const words = fullText.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);

    if (filters.category && !matchCategoryFilter(product, filters.category)) {
      return false;
    }

    if (filters.color) {
      const colorTarget = filters.color.toLowerCase() === 'gray' ? 'grey' : filters.color.toLowerCase();
      const colorHaystack = `${product.color} ${product.name} ${product.description}`.toLowerCase();
      if (!fuzzyIncludes(colorHaystack.split(/\s+/), colorHaystack, colorTarget)) {
        return false;
      }
    }

    if (filters.material) {
      const matHaystack = `${product.material} ${product.name} ${product.description} ${product.embroideryType ?? ''}`.toLowerCase();
      if (!fuzzyIncludes(matHaystack.split(/\s+/), matHaystack, filters.material)) {
        return false;
      }
    }

    if (typeof filters.minPrice === 'number' && product.price < filters.minPrice) {
      return false;
    }

    if (typeof filters.maxPrice === 'number' && product.price > filters.maxPrice) {
      return false;
    }

    if (filters.discountedOnly && !product.originalPrice && !(product.discountPercent && product.discountPercent > 0)) {
      return false;
    }

    if (filters.tag && product.tag !== filters.tag) {
      return false;
    }

    if (queryTokens.length > 0) {
      const matchesAll = queryTokens.every((token) => fuzzyIncludes(words, fullText, token));
      if (!matchesAll) return false;
    }

    return true;
  });
}

const STOP_WORDS = new Set([
  'show', 'me', 'find', 'get', 'give', 'search', 'looking', 'want', 'need',
  'for', 'the', 'a', 'an', 'in', 'of', 'on', 'with', 'and', 'or', 'to',
  'only', 'ones', 'one', 'those', 'them', 'these', 'please', 'what', 'are',
  'your', 'which', 'available', 'have', 'you', 'do', 'products', 'product',
  'items', 'item', 'pieces', 'piece', 'winter', 'collection', 'collections',
  'under', 'below', 'less', 'than', 'max', 'above', 'over', 'between', 'from',
  'rs', 'pkr', 'rupees', 'price', 'affordable', 'cheap', 'warm', 'best',
  'selling', 'bestseller', 'bestsellers', 'popular', 'top', 'new', 'arrival',
  'arrivals', 'latest', 'discount', 'discounted', 'sale', 'off', 'offer', 'offers',
]);

export function parseNaturalLanguageSearch(
  rawMessage: string,
  previousContext?: SearchFilterContext,
): {
  filters: ProductSearchFilters;
  isRefinement: boolean;
  hasSearchIntent: boolean;
} {
  const q = rawMessage.toLowerCase().trim();

  const wantsReset =
    q.includes('all products') ||
    q.includes('show everything') ||
    q.includes('start over') ||
    q.includes('reset');

  let minPrice: number | undefined;
  let maxPrice: number | undefined;

  const betweenMatch = q.match(
    /(?:between|from)\s*(?:rs\.?|pkr)?\s*(\d[\d,]*)\s*(?:and|to|-)\s*(?:rs\.?|pkr)?\s*(\d[\d,]*)/i,
  );
  if (betweenMatch) {
    const a = Number(betweenMatch[1].replace(/,/g, ''));
    const b = Number(betweenMatch[2].replace(/,/g, ''));
    minPrice = Math.min(a, b);
    maxPrice = Math.max(a, b);
  } else {
    const underMatch = q.match(/(?:under|below|less than|max|upto|up to)\s*(?:rs\.?|pkr)?\s*(\d[\d,]*)/i);
    if (underMatch) {
      maxPrice = Number(underMatch[1].replace(/,/g, ''));
    }
    const aboveMatch = q.match(/(?:above|over|more than|min|at least)\s*(?:rs\.?|pkr)?\s*(\d[\d,]*)/i);
    if (aboveMatch) {
      minPrice = Number(aboveMatch[1].replace(/,/g, ''));
    }
  }

  if (maxPrice === undefined && (q.includes('affordable') || q.includes('budget'))) {
    maxPrice = 15000;
  }

  const words = q.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  let detectedColor: string | undefined;
  for (const w of words) {
    const match = KNOWN_COLORS.find((c) => w === c || (w.length >= 4 && levenshtein(w, c) <= 1));
    if (match) {
      detectedColor = match === 'gray' ? 'grey' : match;
      break;
    }
  }

  let detectedCategory: string | undefined;
  for (const alias of CATEGORY_ALIASES) {
    const matched = alias.terms.some(
      (term) =>
        q.includes(term) ||
        words.some((w) => w.length >= 5 && levenshtein(w, term) <= 1),
    );
    if (matched) {
      detectedCategory = alias.categoryFilter;
      break;
    }
  }

  let detectedMaterial: string | undefined;
  for (const mat of KNOWN_MATERIALS) {
    if (q.includes(mat) || words.some((w) => w.length >= 5 && levenshtein(w, mat) <= 1)) {
      detectedMaterial = mat;
      break;
    }
  }

  const discountedOnly =
    q.includes('discount') ||
    q.includes('sale') ||
    q.includes('off') ||
    q.includes('offer');

  let tag: 'bestseller' | 'new' | undefined;
  if (q.includes('best') || q.includes('popular') || q.includes('top selling')) {
    tag = 'bestseller';
  } else if (q.includes('new arrival') || q.includes('new arrivals') || q.includes('latest')) {
    tag = 'new';
  }

  const remainingKeywords = words.filter((w) => {
    if (STOP_WORDS.has(w) || /^\d+$/.test(w)) return false;
    if (detectedColor && (w === detectedColor || levenshtein(w, detectedColor) <= 1)) return false;
    if (detectedMaterial && (w === detectedMaterial || levenshtein(w, detectedMaterial) <= 1)) return false;
    if (
      detectedCategory &&
      CATEGORY_ALIASES.some((a) =>
        a.terms.some((t) => w === t || (w.length >= 5 && levenshtein(w, t) <= 1)),
      )
    ) {
      return false;
    }
    return true;
  });

  const hasAttributeSignal =
    Boolean(detectedColor) ||
    Boolean(detectedCategory) ||
    Boolean(detectedMaterial) ||
    minPrice !== undefined ||
    maxPrice !== undefined ||
    discountedOnly ||
    Boolean(tag) ||
    remainingKeywords.length > 0;

  const looksLikeFollowUpPhrase =
    /\b(only|ones|under|below|above|cheaper|also|with|in|just|now|those|them|these|filter)\b/i.test(
      q,
    ) ||
    (!detectedCategory && (Boolean(detectedColor) || maxPrice !== undefined || minPrice !== undefined || discountedOnly));

  const canRefinePrevious =
    !wantsReset &&
    Boolean(previousContext && previousContext.lastProductIds.length > 0) &&
    looksLikeFollowUpPhrase &&
    !detectedCategory;

  if (canRefinePrevious && previousContext) {
    const merged: ProductSearchFilters = {
      ...previousContext.filters,
      baseProductIds: previousContext.lastProductIds,
      ...(detectedColor ? { color: detectedColor } : {}),
      ...(detectedMaterial ? { material: detectedMaterial } : {}),
      ...(minPrice !== undefined ? { minPrice } : {}),
      ...(maxPrice !== undefined ? { maxPrice } : {}),
      ...(discountedOnly ? { discountedOnly: true } : {}),
      ...(tag ? { tag } : {}),
      ...(remainingKeywords.length > 0 ? { query: remainingKeywords.join(' ') } : {}),
    };
    return { filters: merged, isRefinement: true, hasSearchIntent: true };
  }

  const freshFilters: ProductSearchFilters = {
    ...(detectedCategory ? { category: detectedCategory } : {}),
    ...(detectedColor ? { color: detectedColor } : {}),
    ...(detectedMaterial && detectedMaterial !== detectedCategory ? { material: detectedMaterial } : {}),
    ...(minPrice !== undefined ? { minPrice } : {}),
    ...(maxPrice !== undefined ? { maxPrice } : {}),
    ...(discountedOnly ? { discountedOnly: true } : {}),
    ...(tag ? { tag } : {}),
    ...(remainingKeywords.length > 0 ? { query: remainingKeywords.join(' ') } : {}),
  };

  return {
    filters: freshFilters,
    isRefinement: false,
    hasSearchIntent: hasAttributeSignal || wantsReset || q.includes('winter'),
  };
}
