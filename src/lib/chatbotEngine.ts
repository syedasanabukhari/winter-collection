import { PRODUCTS, Product } from '../data/catalog.ts';
import {
  ProductSearchFilters,
  SearchFilterContext,
  parseNaturalLanguageSearch,
  searchCatalog,
} from './productSearch.ts';

export interface LocalChatbotResponse {
  reply: string;
  products: Product[];
  updatedContext: SearchFilterContext;
}

function describeFilters(filters: ProductSearchFilters): string {
  const parts: string[] = [];
  if (filters.tag === 'bestseller') parts.push('best-selling');
  if (filters.tag === 'new') parts.push('new arrival');
  if (filters.discountedOnly) parts.push('discounted');
  if (filters.color) parts.push(filters.color);
  if (filters.material && filters.material !== filters.category) parts.push(filters.material);
  if (filters.category) parts.push(filters.category);
  if (filters.minPrice !== undefined && filters.maxPrice !== undefined) {
    parts.push(`between Rs. ${filters.minPrice.toLocaleString('en-PK')} and Rs. ${filters.maxPrice.toLocaleString('en-PK')}`);
  } else if (filters.maxPrice !== undefined) {
    parts.push(`under Rs. ${filters.maxPrice.toLocaleString('en-PK')}`);
  } else if (filters.minPrice !== undefined) {
    parts.push(`above Rs. ${filters.minPrice.toLocaleString('en-PK')}`);
  }
  if (filters.query) parts.push(`"${filters.query}"`);
  return parts.join(' ');
}

export function runLocalChatbot(
  rawMessage: string,
  previousContext?: SearchFilterContext,
  catalogProducts: Product[] = PRODUCTS,
): LocalChatbotResponse {
  const trimmed = rawMessage.trim();
  const q = trimmed.toLowerCase();

  if (!trimmed) {
    return {
      reply: 'Please type a product name, color, category, or PKR budget so I can search our catalog for you.',
      products: [],
      updatedContext: previousContext ?? { filters: {}, lastProductIds: [] },
    };
  }

  const isGreetingOnly =
    /^(hi|hello|hey|assalam[- ]?o[- ]?alaikum|salam|good morning|good evening|how are you|thanks|thank you|shukriya)[!.\s]*$/i.test(
      trimmed,
    );

  if (isGreetingOnly) {
    if (/thanks|thank you|shukriya/i.test(q)) {
      return {
        reply:
          'You are very welcome! Let me know if you would like to filter by color, category, or PKR price range.',
        products: [],
        updatedContext: previousContext ?? { filters: {}, lastProductIds: [] },
      };
    }
    return {
      reply:
        'Assalam-o-Alaikum! I am using our instant local catalog search. Ask me for shawls, black sweaters under Rs. 3000, discounted items, or filter your previous results by color or price.',
      products: [],
      updatedContext: previousContext ?? { filters: {}, lastProductIds: [] },
    };
  }

  if (/\b(delivery|shipping|cod|cash on delivery|return|returns|exchange)\b/i.test(q)) {
    return {
      reply:
        'We offer complimentary Cash on Delivery across Pakistan (2–4 working days) and 14-day exchanges on unworn items with original atelier tags.',
      products: [],
      updatedContext: previousContext ?? { filters: {}, lastProductIds: [] },
    };
  }

  const { filters, isRefinement, hasSearchIntent } = parseNaturalLanguageSearch(
    trimmed,
    previousContext,
  );

  if (!hasSearchIntent) {
    return {
      reply:
        'I can search our local catalog by category (shawls, sweaters, cardigans, suits, coats, accessories), color (black, cream, brown), material (Pashmina, Sozni, merino), or PKR price range.',
      products: [],
      updatedContext: previousContext ?? { filters: {}, lastProductIds: [] },
    };
  }

  const results = searchCatalog(filters, catalogProducts);
  const summary = describeFilters(filters);

  if (results.length === 0) {
    return {
      reply: summary
        ? `No products matched ${summary}. Try broadening your price range, clearing the color filter, or ask for "all shawls" or "discounted items".`
        : 'No matching pieces found in our current catalog. Try searching for Pashmina shawls, sweaters, coats, or discounted items.',
      products: [],
      updatedContext: isRefinement && previousContext ? previousContext : { filters, lastProductIds: [] },
    };
  }

  const prefix = isRefinement ? 'Filtered your previous results' : 'Found';
  const countLabel = results.length === 1 ? '1 matching piece' : `${results.length} matching pieces`;

  return {
    reply: summary
      ? `${prefix} — showing ${countLabel} for ${summary}:`
      : `${prefix} ${countLabel} from our Winter ’26 collection:`,
    products: results,
    updatedContext: {
      filters: { ...filters, baseProductIds: undefined },
      lastProductIds: results.map((p) => p.id),
    },
  };
}
