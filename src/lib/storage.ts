import {
  AdminOrder,
  CategoryItem,
  CustomerRecord,
  DiscountOffer,
  INITIAL_CATEGORIES,
  INITIAL_DISCOUNTS,
  INITIAL_ORDERS,
  INITIAL_WEBSITE_SETTINGS,
  PRODUCTS,
  Product,
  WebsiteSettings,
} from '../data/catalog';
import {
  CATEGORY_IMAGE_REGISTRY,
  LEGACY_CATEGORY_DUPLICATE_MAP,
  LEGACY_SEED_DUPLICATE_MAP,
  PRODUCT_IMAGE_REGISTRY,
} from './imageRegistry';

export const STORAGE_KEYS = {
  PRODUCTS: 'winter_products',
  CATEGORIES: 'winter_categories',
  ORDERS: 'winter_orders',
  CUSTOMERS: 'winter_customers',
  DISCOUNTS: 'winter_discounts',
  ADMIN_SESSION: 'winter_admin_session',
  ADMIN_CONFIG: 'winter_admin_config',
  WEBSITE_SETTINGS: 'winter_website_settings',
} as const;

export function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function deriveCustomersFromOrders(orders: AdminOrder[]): CustomerRecord[] {
  const map = new Map<string, CustomerRecord>();

  for (const order of orders) {
    if (!order || !order.customer) continue;
    const rawPhone = typeof order.customer.phone === 'string' ? order.customer.phone : '';
    const rawName = typeof order.customer.name === 'string' ? order.customer.name : 'Guest Customer';
    const phoneKey = rawPhone.replace(/\s+/g, '').toLowerCase() || rawName.toLowerCase();
    const existing = map.get(phoneKey);
    const isCancelled = order.status === 'Cancelled';
    const spent = isCancelled ? 0 : Number(order.total) || 0;

    if (existing) {
      existing.orderCount += 1;
      existing.totalSpent += spent;
      if (new Date(order.createdAt) > new Date(existing.lastOrderDate)) {
        existing.lastOrderDate = order.createdAt;
        existing.city = order.customer.city || existing.city;
        existing.address = order.customer.address || existing.address;
      }
    } else {
      map.set(phoneKey, {
        id: 'cust_' + (phoneKey.replace(/[^a-z0-9]/g, '') || Date.now()),
        name: rawName,
        phone: rawPhone,
        email: typeof order.customer.email === 'string' ? order.customer.email : '',
        city: typeof order.customer.city === 'string' ? order.customer.city : '',
        address: typeof order.customer.address === 'string' ? order.customer.address : '',
        orderCount: 1,
        totalSpent: spent,
        lastOrderDate: order.createdAt || new Date().toISOString(),
      });
    }
  }

  return Array.from(map.values()).sort(
    (a, b) => new Date(b.lastOrderDate).getTime() - new Date(a.lastOrderDate).getTime(),
  );
}

function safeGetStorageItem(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetStorageItem(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private-mode security errors
  }
}

function safeParseArray<T>(raw: string | null, validator: (item: unknown) => item is T): T[] | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const valid = parsed.filter(validator);
    return valid.length > 0 || parsed.length === 0 ? valid : null;
  } catch {
    return null;
  }
}

export function isValidProduct(item: unknown): item is Product {
  if (!item || typeof item !== 'object') return false;
  const p = item as Partial<Product>;
  return (
    typeof p.id === 'string' &&
    p.id.trim().length > 0 &&
    typeof p.name === 'string' &&
    p.name.trim().length > 0 &&
    typeof p.category === 'string' &&
    typeof p.price === 'number' &&
    Number.isFinite(p.price) &&
    p.price >= 0 &&
    typeof p.image === 'string'
  );
}

function normalizeProduct(p: Product): Product {
  return {
    ...p,
    wardrobeGroup: typeof p.wardrobeGroup === 'string' && p.wardrobeGroup ? p.wardrobeGroup : 'shawls',
    color: typeof p.color === 'string' ? p.color : '',
    material: typeof p.material === 'string' ? p.material : '',
    description: typeof p.description === 'string' ? p.description : '',
    craftNote: typeof p.craftNote === 'string' ? p.craftNote : '',
    origin: typeof p.origin === 'string' ? p.origin : 'Kashmir',
    sizes:
      Array.isArray(p.sizes) && p.sizes.length > 0
        ? p.sizes.map(String)
        : ['Standard'],
    originalPrice:
      typeof p.originalPrice === 'number' && Number.isFinite(p.originalPrice)
        ? p.originalPrice
        : null,
    discount: typeof p.discount === 'string' ? p.discount : '',
    rating: typeof p.rating === 'string' ? p.rating : '4.8',
    reviews: typeof p.reviews === 'number' && Number.isFinite(p.reviews) ? p.reviews : 1,
    tag: p.tag === 'new' ? 'new' : 'bestseller',
    images: Array.isArray(p.images) ? p.images.filter((u): u is string => typeof u === 'string') : undefined,
    stock: typeof p.stock === 'number' && Number.isFinite(p.stock) ? p.stock : 10,
    status: p.status === 'draft' || p.status === 'out_of_stock' ? p.status : 'active',
  };
}

export function isValidCategory(item: unknown): item is CategoryItem {
  if (!item || typeof item !== 'object') return false;
  const c = item as Partial<CategoryItem>;
  return (
    typeof c.id === 'string' &&
    c.id.trim().length > 0 &&
    typeof c.name === 'string' &&
    c.name.trim().length > 0 &&
    typeof c.wardrobeGroup === 'string'
  );
}

export function isValidOrder(item: unknown): item is AdminOrder {
  if (!item || typeof item !== 'object') return false;
  const o = item as Partial<AdminOrder>;
  return (
    typeof o.orderNumber === 'string' &&
    typeof o.status === 'string' &&
    typeof o.total === 'number' &&
    Number.isFinite(o.total) &&
    Array.isArray(o.items) &&
    Boolean(o.customer && typeof o.customer.name === 'string' && typeof o.customer.phone === 'string')
  );
}

export function isValidCustomer(item: unknown): item is CustomerRecord {
  if (!item || typeof item !== 'object') return false;
  const c = item as Partial<CustomerRecord>;
  return typeof c.id === 'string' && typeof c.name === 'string' && typeof c.phone === 'string';
}

export function isValidDiscount(item: unknown): item is DiscountOffer {
  if (!item || typeof item !== 'object') return false;
  const d = item as Partial<DiscountOffer>;
  return (
    typeof d.id === 'string' &&
    typeof d.title === 'string' &&
    typeof d.percentage === 'number' &&
    Number.isFinite(d.percentage) &&
    Array.isArray(d.productIds)
  );
}

function normalizeDiscount(d: DiscountOffer): DiscountOffer {
  return {
    ...d,
    code: typeof d.code === 'string' ? d.code : 'WINTER',
    bannerText: typeof d.bannerText === 'string' ? d.bannerText : '',
    active: Boolean(d.active),
    productIds: Array.isArray(d.productIds)
      ? d.productIds.filter((id): id is string => typeof id === 'string')
      : [],
  };
}

export function isValidSettings(item: unknown): item is WebsiteSettings {
  if (!item || typeof item !== 'object') return false;
  const s = item as Partial<WebsiteSettings>;
  return typeof s.storeName === 'string' && typeof s.currency === 'string';
}

function isExpiredAidaUrl(url: string | undefined): boolean {
  return typeof url === 'string' && url.includes('lh3.googleusercontent.com/aida/');
}

function migrateLegacyProductImages(products: Product[]): {
  migrated: Product[];
  changed: boolean;
} {
  let changed = false;
  const migrated = products.map((raw) => {
    const p = normalizeProduct(raw);
    const legacyBadUrls = LEGACY_SEED_DUPLICATE_MAP[p.id];
    const registry = PRODUCT_IMAGE_REGISTRY[p.id];
    if (!registry) return p;

    const hasBadMain =
      (legacyBadUrls && legacyBadUrls.has(p.image)) || isExpiredAidaUrl(p.image);
    const hasExpiredGallery = Array.isArray(p.images) && p.images.some(isExpiredAidaUrl);
    const hasExpiredStyling = isExpiredAidaUrl(p.stylingImage);

    if (hasBadMain || hasExpiredGallery || hasExpiredStyling) {
      changed = true;
      return {
        ...p,
        image: hasBadMain ? registry.main : p.image,
        images: hasBadMain || hasExpiredGallery ? registry.gallery : p.images,
        ...(registry.styling
          ? { stylingImage: hasBadMain || hasExpiredStyling ? registry.styling : p.stylingImage }
          : {}),
      };
    }
    return p;
  });
  return { migrated, changed };
}

function migrateLegacyCategoryImages(categories: CategoryItem[]): {
  migrated: CategoryItem[];
  changed: boolean;
} {
  let changed = false;
  const migrated = categories.map((c) => {
    const safeCategory: CategoryItem = {
      ...c,
      description: typeof c.description === 'string' ? c.description : '',
      image: typeof c.image === 'string' ? c.image : '',
      status: c.status === 'hidden' ? 'hidden' : 'active',
    };
    const legacyBadUrls = LEGACY_CATEGORY_DUPLICATE_MAP[safeCategory.id];
    const registryUrl = CATEGORY_IMAGE_REGISTRY[safeCategory.id];
    if (!registryUrl) return safeCategory;
    if (
      (legacyBadUrls && legacyBadUrls.has(safeCategory.image)) ||
      isExpiredAidaUrl(safeCategory.image)
    ) {
      changed = true;
      return { ...safeCategory, image: registryUrl };
    }
    return safeCategory;
  });
  return { migrated, changed };
}

function migrateLegacyOrderImages(orders: AdminOrder[]): {
  migrated: AdminOrder[];
  changed: boolean;
} {
  let changed = false;
  const migrated = orders.map((order) => {
    let orderChanged = false;
    const validItems = order.items.filter(
      (item): item is AdminOrder['items'][number] =>
        Boolean(item && typeof item === 'object' && typeof item.id === 'string'),
    );
    if (validItems.length !== order.items.length) {
      orderChanged = true;
    }
    const nextItems = validItems.map((item) => {
      const legacyBadUrls = LEGACY_SEED_DUPLICATE_MAP[item.id];
      const registry = PRODUCT_IMAGE_REGISTRY[item.id];
      if (
        registry &&
        item.image &&
        ((legacyBadUrls && legacyBadUrls.has(item.image)) || isExpiredAidaUrl(item.image))
      ) {
        orderChanged = true;
        return { ...item, image: registry.main };
      }
      return item;
    });
    if (orderChanged) {
      changed = true;
      return { ...order, items: nextItems };
    }
    return order;
  });
  return { migrated, changed };
}

export function readProductsStorage(): Product[] {
  if (!isBrowser()) return PRODUCTS;
  const parsed = safeParseArray(safeGetStorageItem(STORAGE_KEYS.PRODUCTS), isValidProduct);
  if (parsed === null) {
    writeProductsStorage(PRODUCTS);
    return PRODUCTS;
  }
  const { migrated, changed } = migrateLegacyProductImages(parsed);
  if (changed) {
    writeProductsStorage(migrated);
  }
  return migrated;
}

export function writeProductsStorage(products: Product[]): void {
  if (!isBrowser()) return;
  const seen = new Set<string>();
  const deduped = products.filter((p) => {
    if (seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });
  safeSetStorageItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(deduped));
}

export function readCategoriesStorage(): CategoryItem[] {
  if (!isBrowser()) return INITIAL_CATEGORIES;
  const parsed = safeParseArray(safeGetStorageItem(STORAGE_KEYS.CATEGORIES), isValidCategory);
  if (parsed === null) {
    writeCategoriesStorage(INITIAL_CATEGORIES);
    return INITIAL_CATEGORIES;
  }
  const { migrated, changed } = migrateLegacyCategoryImages(parsed);
  if (changed) {
    writeCategoriesStorage(migrated);
  }
  return migrated;
}

export function writeCategoriesStorage(categories: CategoryItem[]): void {
  if (!isBrowser()) return;
  safeSetStorageItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
}

export function readOrdersStorage(): AdminOrder[] {
  if (!isBrowser()) return INITIAL_ORDERS;
  const parsed = safeParseArray(safeGetStorageItem(STORAGE_KEYS.ORDERS), isValidOrder);
  if (parsed === null) {
    writeOrdersStorage(INITIAL_ORDERS);
    return INITIAL_ORDERS;
  }
  const { migrated, changed } = migrateLegacyOrderImages(parsed);
  if (changed) {
    writeOrdersStorage(migrated);
  }
  return migrated;
}

export function writeOrdersStorage(orders: AdminOrder[]): void {
  if (!isBrowser()) return;
  safeSetStorageItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
}

export function readCustomersStorage(): CustomerRecord[] {
  if (!isBrowser()) return deriveCustomersFromOrders(INITIAL_ORDERS);
  const parsed = safeParseArray(safeGetStorageItem(STORAGE_KEYS.CUSTOMERS), isValidCustomer);
  if (parsed === null) {
    const derived = deriveCustomersFromOrders(readOrdersStorage());
    writeCustomersStorage(derived);
    return derived;
  }
  return parsed;
}

export function writeCustomersStorage(customers: CustomerRecord[]): void {
  if (!isBrowser()) return;
  safeSetStorageItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
}

export function readDiscountsStorage(): DiscountOffer[] {
  if (!isBrowser()) return INITIAL_DISCOUNTS;
  const parsed = safeParseArray(safeGetStorageItem(STORAGE_KEYS.DISCOUNTS), isValidDiscount);
  if (parsed === null) {
    writeDiscountsStorage(INITIAL_DISCOUNTS);
    return INITIAL_DISCOUNTS;
  }
  return parsed.map(normalizeDiscount);
}

export function writeDiscountsStorage(discounts: DiscountOffer[]): void {
  if (!isBrowser()) return;
  safeSetStorageItem(STORAGE_KEYS.DISCOUNTS, JSON.stringify(discounts));
}

export function readSettingsStorage(): WebsiteSettings {
  if (!isBrowser()) return INITIAL_WEBSITE_SETTINGS;
  try {
    const raw = safeGetStorageItem(STORAGE_KEYS.WEBSITE_SETTINGS);
    if (!raw) {
      writeSettingsStorage(INITIAL_WEBSITE_SETTINGS);
      return INITIAL_WEBSITE_SETTINGS;
    }
    const parsed = JSON.parse(raw);
    if (isValidSettings(parsed)) {
      const merged = { ...INITIAL_WEBSITE_SETTINGS, ...parsed };
      return {
        ...merged,
        storeName:
          typeof merged.storeName === 'string' && merged.storeName
            ? merged.storeName
            : INITIAL_WEBSITE_SETTINGS.storeName,
        logoText:
          typeof merged.logoText === 'string'
            ? merged.logoText
            : INITIAL_WEBSITE_SETTINGS.logoText,
        announcementBanner:
          typeof merged.announcementBanner === 'string'
            ? merged.announcementBanner
            : INITIAL_WEBSITE_SETTINGS.announcementBanner,
        whatsappNumber:
          typeof merged.whatsappNumber === 'string'
            ? merged.whatsappNumber
            : INITIAL_WEBSITE_SETTINGS.whatsappNumber,
        contactPhone:
          typeof merged.contactPhone === 'string'
            ? merged.contactPhone
            : INITIAL_WEBSITE_SETTINGS.contactPhone,
        contactEmail:
          typeof merged.contactEmail === 'string'
            ? merged.contactEmail
            : INITIAL_WEBSITE_SETTINGS.contactEmail,
        storeDescription:
          typeof merged.storeDescription === 'string'
            ? merged.storeDescription
            : INITIAL_WEBSITE_SETTINGS.storeDescription,
        heroEyebrow:
          typeof merged.heroEyebrow === 'string'
            ? merged.heroEyebrow
            : INITIAL_WEBSITE_SETTINGS.heroEyebrow,
        heroTitle:
          typeof merged.heroTitle === 'string'
            ? merged.heroTitle
            : INITIAL_WEBSITE_SETTINGS.heroTitle,
        heroSubtitle:
          typeof merged.heroSubtitle === 'string'
            ? merged.heroSubtitle
            : INITIAL_WEBSITE_SETTINGS.heroSubtitle,
      };
    }
  } catch {
    // Recover from corrupted JSON
  }
  writeSettingsStorage(INITIAL_WEBSITE_SETTINGS);
  return INITIAL_WEBSITE_SETTINGS;
}

export function writeSettingsStorage(settings: WebsiteSettings): void {
  if (!isBrowser()) return;
  safeSetStorageItem(STORAGE_KEYS.WEBSITE_SETTINGS, JSON.stringify(settings));
}

export interface StoreBackupPayload {
  version: number;
  exportedAt: string;
  products?: Product[];
  categories?: CategoryItem[];
  orders?: AdminOrder[];
  customers?: CustomerRecord[];
  discounts?: DiscountOffer[];
  settings?: WebsiteSettings;
}

export function buildBackupPayload(scope: 'products' | 'categories' | 'orders' | 'all'): StoreBackupPayload {
  const base: StoreBackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
  };
  if (scope === 'products' || scope === 'all') base.products = readProductsStorage();
  if (scope === 'categories' || scope === 'all') base.categories = readCategoriesStorage();
  if (scope === 'orders' || scope === 'all') base.orders = readOrdersStorage();
  if (scope === 'all') {
    base.customers = readCustomersStorage();
    base.discounts = readDiscountsStorage();
    base.settings = readSettingsStorage();
  }
  return base;
}

export function validateAndImportBackup(rawJson: string): {
  ok: boolean;
  message: string;
  imported: {
    products?: Product[];
    categories?: CategoryItem[];
    orders?: AdminOrder[];
    customers?: CustomerRecord[];
    discounts?: DiscountOffer[];
    settings?: WebsiteSettings;
  };
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, message: 'Invalid JSON file format.', imported: {} };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, message: 'Backup payload must be a JSON object.', imported: {} };
  }

  const obj = parsed as Partial<StoreBackupPayload>;
  const imported: {
    products?: Product[];
    categories?: CategoryItem[];
    orders?: AdminOrder[];
    customers?: CustomerRecord[];
    discounts?: DiscountOffer[];
    settings?: WebsiteSettings;
  } = {};

  let sectionCount = 0;

  if (Array.isArray(obj.products)) {
    const valid = obj.products.filter(isValidProduct);
    if (valid.length === 0 && obj.products.length > 0) {
      return { ok: false, message: 'Products array failed validation.', imported: {} };
    }
    writeProductsStorage(valid);
    imported.products = valid;
    sectionCount += 1;
  }

  if (Array.isArray(obj.categories)) {
    const valid = obj.categories.filter(isValidCategory);
    if (valid.length === 0 && obj.categories.length > 0) {
      return { ok: false, message: 'Categories array failed validation.', imported: {} };
    }
    writeCategoriesStorage(valid);
    imported.categories = valid;
    sectionCount += 1;
  }

  if (Array.isArray(obj.orders)) {
    const valid = obj.orders.filter(isValidOrder);
    if (valid.length === 0 && obj.orders.length > 0) {
      return { ok: false, message: 'Orders array failed validation.', imported: {} };
    }
    writeOrdersStorage(valid);
    imported.orders = valid;
    sectionCount += 1;
  }

  if (Array.isArray(obj.customers)) {
    const valid = obj.customers.filter(isValidCustomer);
    writeCustomersStorage(valid);
    imported.customers = valid;
    sectionCount += 1;
  }

  if (Array.isArray(obj.discounts)) {
    const valid = obj.discounts.filter(isValidDiscount);
    writeDiscountsStorage(valid);
    imported.discounts = valid;
    sectionCount += 1;
  }

  if (obj.settings && isValidSettings(obj.settings)) {
    const merged = { ...INITIAL_WEBSITE_SETTINGS, ...obj.settings };
    writeSettingsStorage(merged);
    imported.settings = merged;
    sectionCount += 1;
  }

  if (sectionCount === 0) {
    return {
      ok: false,
      message: 'No recognizable products, categories, orders, discounts, or settings found in JSON.',
      imported: {},
    };
  }

  return {
    ok: true,
    message: `Successfully imported ${sectionCount} data section(s).`,
    imported,
  };
}

export function resetAllStoreDataToDefaults() {
  writeProductsStorage(PRODUCTS);
  writeCategoriesStorage(INITIAL_CATEGORIES);
  writeOrdersStorage(INITIAL_ORDERS);
  writeCustomersStorage(deriveCustomersFromOrders(INITIAL_ORDERS));
  writeDiscountsStorage(INITIAL_DISCOUNTS);
  writeSettingsStorage(INITIAL_WEBSITE_SETTINGS);
}
