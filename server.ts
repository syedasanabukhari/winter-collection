import express from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { PRODUCTS, type Product } from './src/data/catalog.ts';
import {
  type GeminiChatHistoryItem,
  isGeminiConfigured,
  runGeminiStylistChat,
} from './src/lib/gemini.ts';

dotenv.config();
dotenv.config({ path: '.env.local', override: false });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

const PORT = 3000;

function sanitizeDynamicCatalog(rawCatalog: unknown): Product[] | undefined {
  if (!Array.isArray(rawCatalog) || rawCatalog.length === 0) return undefined;

  const sanitized: Product[] = [];
  for (const item of rawCatalog.slice(0, 100)) {
    if (!item || typeof item !== 'object') continue;
    const p = item as Partial<Product>;
    if (
      typeof p.id === 'string' &&
      p.id.trim().length > 0 &&
      typeof p.name === 'string' &&
      p.name.trim().length > 0 &&
      typeof p.price === 'number' &&
      Number.isFinite(p.price) &&
      p.price > 0
    ) {
      sanitized.push({
        id: p.id.slice(0, 80),
        name: p.name.slice(0, 140),
        category: typeof p.category === 'string' && p.category.trim() ? p.category.slice(0, 80) : 'Winter Collection',
        wardrobeGroup: typeof p.wardrobeGroup === 'string' ? p.wardrobeGroup.slice(0, 40) : 'shawls',
        color: typeof p.color === 'string' ? p.color.slice(0, 80) : '',
        material: typeof p.material === 'string' ? p.material.slice(0, 100) : '',
        description: typeof p.description === 'string' ? p.description.slice(0, 300) : '',
        craftNote: typeof p.craftNote === 'string' ? p.craftNote.slice(0, 300) : '',
        origin: typeof p.origin === 'string' ? p.origin.slice(0, 80) : '',
        sizes: Array.isArray(p.sizes) ? p.sizes.map(String).slice(0, 8) : ['Standard'],
        price: p.price,
        originalPrice: typeof p.originalPrice === 'number' ? p.originalPrice : null,
        discount: typeof p.discount === 'string' ? p.discount.slice(0, 40) : '',
        discountPercent: typeof p.discountPercent === 'number' ? p.discountPercent : undefined,
        rating: typeof p.rating === 'string' ? p.rating : '4.9',
        reviews: typeof p.reviews === 'number' ? p.reviews : 1,
        tag: p.tag === 'new' ? 'new' : 'bestseller',
        image: typeof p.image === 'string' ? p.image : '',
        stock: typeof p.stock === 'number' ? p.stock : 10,
        status: p.status === 'draft' || p.status === 'out_of_stock' ? p.status : 'active',
        embroideryType: typeof p.embroideryType === 'string' ? p.embroideryType.slice(0, 100) : undefined,
        borderDesign: typeof p.borderDesign === 'string' ? p.borderDesign.slice(0, 100) : undefined,
      });
    }
  }

  return sanitized.length > 0 ? sanitized : undefined;
}

app.get('/api/chat/status', (_req, res) => {
  res.json({
    geminiConfigured: isGeminiConfigured(),
  });
});

async function handleChatRequest(req: express.Request, res: express.Response) {
  try {
    const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!rawMessage) {
      res.status(400).json({ error: 'Please enter a styling question or product search.' });
      return;
    }
    if (rawMessage.length > 500) {
      res.status(400).json({ error: 'Message is too long. Please keep your query under 500 characters.' });
      return;
    }

    if (!isGeminiConfigured()) {
      res.status(503).json({
        code: 'MISSING_API_KEY',
        error:
          'Gemini AI key is not configured in environment settings. Switch to Free Local Mode to continue searching our catalog.',
      });
      return;
    }

    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
    const history: GeminiChatHistoryItem[] = rawHistory
      .slice(-6)
      .filter(
        (item: unknown): item is GeminiChatHistoryItem =>
          Boolean(
            item &&
              typeof item === 'object' &&
              ((item as GeminiChatHistoryItem).role === 'user' ||
                (item as GeminiChatHistoryItem).role === 'assistant') &&
              typeof (item as GeminiChatHistoryItem).text === 'string',
          ),
      );

    const activeProductIds = Array.isArray(req.body?.activeProductIds)
      ? req.body.activeProductIds.filter((id: unknown): id is string => typeof id === 'string')
      : [];

    const catalogProducts = sanitizeDynamicCatalog(req.body?.catalog);

    const result = await runGeminiStylistChat({
      message: rawMessage,
      history,
      activeProductIds,
      catalogProducts,
    });

    res.json({
      reply: result.reply,
      productIds: result.products.map((p) => p.id),
      products: result.products,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unable to reach Gemini AI.';
    console.error('Gemini Chat API error:', err);

    if (msg === 'MISSING_API_KEY') {
      res.status(503).json({
        code: 'MISSING_API_KEY',
        error:
          'Gemini AI key is not configured. Switch to Free Local Mode for instant catalog search.',
      });
      return;
    }

    if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
      res.status(429).json({
        code: 'RATE_LIMIT',
        error: 'Gemini AI rate limit reached. Please wait a moment or switch to Free Local Mode.',
      });
      return;
    }

    if (msg.includes('API_KEY') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
      res.status(403).json({
        code: 'INVALID_API_KEY',
        error:
          'Please verify your Gemini API key in Settings > Secrets, or switch to Free Local Mode.',
      });
      return;
    }

    res.status(502).json({
      code: 'UPSTREAM_ERROR',
      error:
        'Gemini AI stylist is temporarily unavailable. You can switch to Free Local Mode for instant search.',
    });
  }
}

app.post('/api/chat', handleChatRequest);
app.post('/api/stylist', handleChatRequest);

app.post('/api/orders', (req, res) => {
  const { customer, items, catalogSnapshot } = req.body ?? {};
  if (
    !customer?.name ||
    !customer?.phone ||
    !customer?.city ||
    !customer?.address ||
    !Array.isArray(items) ||
    items.length === 0
  ) {
    res.status(400).json({ error: 'Complete delivery details and at least one item are required.' });
    return;
  }

  const dynamicCatalog = sanitizeDynamicCatalog(catalogSnapshot) ?? PRODUCTS;

  let authoritativeTotal = 0;
  const verifiedItems = items
    .map((entry: { id?: string; qty?: number; size?: string }) => {
      const product =
        dynamicCatalog.find((p) => p.id === entry.id) ??
        PRODUCTS.find((p) => p.id === entry.id);
      if (!product) return null;
      const qty = Math.max(1, Math.min(20, Number(entry.qty) || 1));
      authoritativeTotal += product.price * qty;
      return {
        id: product.id,
        name: product.name,
        price: product.price,
        qty,
        size: entry.size || product.sizes[0] || 'Standard',
        image: product.image,
      };
    })
    .filter(Boolean);

  if (verifiedItems.length === 0) {
    res.status(400).json({ error: 'No valid catalog items in order.' });
    return;
  }

  const orderNumber = 'ZP-' + Math.floor(1000 + Math.random() * 9000);
  res.json({
    orderNumber,
    status: 'Pending',
    paymentMethod: 'Cash on Delivery',
    total: authoritativeTotal,
    items: verifiedItems,
    customer: {
      name: String(customer.name).trim(),
      phone: String(customer.phone).trim(),
      city: String(customer.city).trim(),
      address: String(customer.address).trim(),
    },
    createdAt: new Date().toISOString(),
  });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Zari & Pashm server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
