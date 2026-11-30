import { type FunctionDeclaration, GoogleGenAI, Type } from '@google/genai';
import { PRODUCTS, type Product, formatPKR } from '../data/catalog.ts';
import { type ProductSearchFilters, searchCatalog } from './productSearch.ts';

export interface GeminiChatHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

export interface GeminiChatResult {
  reply: string;
  products: Product[];
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const searchWinterCatalogDeclaration: FunctionDeclaration = {
  name: 'search_winter_catalog',
  description:
    'Search the Zari & Pashm winter clothing catalog by keyword, category, color, material, price range (PKR), discount availability, or tag (bestseller/new). Can also refine a previous set of product IDs for follow-up questions.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: {
        type: Type.STRING,
        description: 'Optional free-text keywords (e.g. Sozni, Kani, ribbed, cable).',
      },
      category: {
        type: Type.STRING,
        description:
          'Category filter such as shawl, pashmina, kashmiri, embroidered, printed, sweater, cardigan, suit, coat, or accessories.',
      },
      color: {
        type: Type.STRING,
        description: 'Color filter such as black, charcoal, cream, ivory, beige, brown, chocolate, gold, or grey.',
      },
      material: {
        type: Type.STRING,
        description: 'Fabric or craft filter such as pashmina, cashmere, wool, merino, khaddar, or embroidered.',
      },
      minPrice: {
        type: Type.NUMBER,
        description: 'Minimum price in PKR (e.g. 2000).',
      },
      maxPrice: {
        type: Type.NUMBER,
        description: 'Maximum price in PKR (e.g. 3000, 5000, 15000).',
      },
      discountedOnly: {
        type: Type.BOOLEAN,
        description: 'Set to true when the user asks for discounted, sale, or reduced-price items.',
      },
      tag: {
        type: Type.STRING,
        description: 'Set to "bestseller" for best-selling items or "new" for new arrivals.',
      },
      refinePreviousIds: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description:
          'Pass the previously shown product IDs when the user is narrowing down or filtering previous results (e.g., "show only black ones" or "under Rs. 3000").',
      },
    },
  },
};

function sanitizeProductForPrompt(p: Product) {
  return {
    id: p.id,
    name: p.name,
    category: p.category,
    color: p.color,
    material: p.material,
    pricePKR: p.price,
    priceFormatted: formatPKR(p.price),
    originalPricePKR: p.originalPrice,
    discount: p.discount,
    tag: p.tag,
    description: p.description,
    stock: p.stock,
    status: p.status,
  };
}

export async function runGeminiStylistChat(params: {
  message: string;
  history: GeminiChatHistoryItem[];
  activeProductIds?: string[];
  catalogProducts?: Product[];
}): Promise<GeminiChatResult> {
  const ai = getGeminiClient();
  const liveCatalog =
    params.catalogProducts && params.catalogProducts.length > 0 ? params.catalogProducts : PRODUCTS;

  const systemInstruction = `You are the Zari & Pashm Winter Fashion Stylist for a luxury Pakistani winter clothing store.
Rules:
1. You have NO built-in product inventory in memory—ALWAYS call the search_winter_catalog tool whenever the user asks about products, outfits, shawls, sweaters, suits, coats, accessories, colors, prices, discounts, best sellers, or follow-up filters.
2. When the user asks a follow-up refinement (like "show only black ones" or "under Rs. 3000"), pass the activeProductIds from the conversation context into refinePreviousIds if appropriate.
3. Recommend ONLY products returned by search_winter_catalog. Never invent product names, prices, discounts, or stock.
4. Keep your response concise, refined, and helpful (2-3 sentences). Quote prices accurately in PKR.`;

  const historyLines = params.history
    .slice(-6)
    .map((h) => `${h.role === 'user' ? 'Customer' : 'Stylist'}: ${h.text}`)
    .join('\n');

  const contextHint =
    params.activeProductIds && params.activeProductIds.length > 0
      ? `\nPreviously displayed product IDs (for follow-up refinement if applicable): ${JSON.stringify(params.activeProductIds)}`
      : '';

  const userPrompt = `${historyLines ? `Recent conversation:\n${historyLines}\n` : ''}${contextHint}\nCustomer message: ${params.message}`;

  const tools = [{ functionDeclarations: [searchWinterCatalogDeclaration] }];

  const response1 = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    config: {
      systemInstruction,
      tools,
    },
  });

  const previousContent = response1.candidates?.[0]?.content;
  const toolCall = response1.functionCalls?.[0];

  if (!toolCall || !previousContent) {
    return {
      reply:
        response1.text?.trim() ||
        'How may I assist you in styling your Winter ’26 wardrobe today? Feel free to ask about our Pashmina shawls, sweaters, coats, or PKR price ranges.',
      products: [],
    };
  }

  const rawArgs = (toolCall.args ?? {}) as Record<string, unknown>;
  const filters: ProductSearchFilters = {
    query: typeof rawArgs.query === 'string' ? rawArgs.query : undefined,
    category: typeof rawArgs.category === 'string' ? rawArgs.category : undefined,
    color: typeof rawArgs.color === 'string' ? rawArgs.color : undefined,
    material: typeof rawArgs.material === 'string' ? rawArgs.material : undefined,
    minPrice: typeof rawArgs.minPrice === 'number' ? rawArgs.minPrice : undefined,
    maxPrice: typeof rawArgs.maxPrice === 'number' ? rawArgs.maxPrice : undefined,
    discountedOnly: typeof rawArgs.discountedOnly === 'boolean' ? rawArgs.discountedOnly : undefined,
    tag: rawArgs.tag === 'bestseller' || rawArgs.tag === 'new' ? rawArgs.tag : undefined,
    baseProductIds: Array.isArray(rawArgs.refinePreviousIds)
      ? rawArgs.refinePreviousIds.filter((id): id is string => typeof id === 'string')
      : undefined,
  };

  let matchedProducts = searchCatalog(filters, liveCatalog);

  if (matchedProducts.length === 0 && filters.baseProductIds && filters.baseProductIds.length > 0) {
    matchedProducts = searchCatalog({ ...filters, baseProductIds: undefined }, liveCatalog);
  }

  const serializedResults = matchedProducts.slice(0, 6).map(sanitizeProductForPrompt);

  const response2 = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: [
      { role: 'user', parts: [{ text: userPrompt }] },
      previousContent,
      {
        role: 'user',
        parts: [
          {
            functionResponse: {
              id: toolCall.id,
              name: toolCall.name,
              response: {
                matchCount: serializedResults.length,
                products: serializedResults,
              },
            },
          },
        ],
      },
    ],
    config: {
      systemInstruction,
      tools,
    },
  });

  const finalReply =
    response2.text?.trim() ||
    (matchedProducts.length > 0
      ? `Here are ${matchedProducts.length} matching pieces from our Winter ’26 collection:`
      : 'No pieces matched those exact criteria. You can try broadening your budget or switching to another color.');

  return {
    reply: finalReply,
    products: matchedProducts.slice(0, 6),
  };
}
