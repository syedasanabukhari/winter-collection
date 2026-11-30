import { ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AdminOrder,
  CategoryItem,
  CustomerRecord,
  DiscountOffer,
  OrderStatus,
  PRODUCTS,
  Product,
  WebsiteSettings,
} from '../data/catalog';
import {
  STORAGE_KEYS,
  isBrowser,
  readCategoriesStorage,
  readCustomersStorage,
  readDiscountsStorage,
  readOrdersStorage,
  readProductsStorage,
  readSettingsStorage,
  resetAllStoreDataToDefaults,
  validateAndImportBackup,
  writeDiscountsStorage,
  writeSettingsStorage,
} from './storage';
import {
  bulkDeleteProductsInStorage,
  computeEffectiveProducts,
  createProductInStorage,
  deleteProductInStorage,
  updateProductInStorage,
} from './productService';
import {
  createCategoryInStorage,
  deleteCategoryInStorage,
  updateCategoryInStorage,
} from './categoryService';
import {
  deleteCustomerInStorage,
  recordOrderInStorage,
  updateCustomerInStorage,
  updateOrderDetailsInStorage,
  updateOrderStatusInStorage,
} from './orderService';
import { AdminSession, getAdminSession, logoutAdmin } from './auth';

export interface CartItem {
  id: string;
  name: string;
  price: number;
  qty: number;
  size?: string;
  image: string;
}

const CART_STORAGE_KEY = 'zp_cart_v1';
const WISHLIST_STORAGE_KEY = 'zp_wishlist_v1';

interface StoreContextValue {
  rawProducts: Product[];
  products: Product[];
  activeStoreProducts: Product[];
  categories: CategoryItem[];
  activeCategories: CategoryItem[];
  orders: AdminOrder[];
  customers: CustomerRecord[];
  discounts: DiscountOffer[];
  settings: WebsiteSettings;
  cart: CartItem[];
  wishlist: Record<string, boolean>;
  adminSession: AdminSession | null;

  // Cart & Wishlist
  addToCart: (product: Product, selectedSize?: string) => void;
  incrementCartItem: (id: string, size?: string) => void;
  decrementCartItem: (id: string, size?: string) => void;
  removeCartItem: (id: string, size?: string) => void;
  clearCart: () => void;
  toggleWishlist: (id: string) => void;

  // Product CRUD
  createProduct: (
    input: Omit<Product, 'id' | 'rating' | 'reviews' | 'createdAt'> & { id?: string },
  ) => Product;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  bulkDeleteProducts: (ids: string[]) => void;

  // Category CRUD
  createCategory: (input: Omit<CategoryItem, 'id'> & { id?: string }) => CategoryItem;
  updateCategory: (id: string, updates: Partial<CategoryItem>) => void;
  deleteCategory: (id: string) => void;

  // Orders & Customers
  recordCustomerOrder: (order: AdminOrder) => void;
  updateOrderStatus: (orderNumber: string, status: OrderStatus) => void;
  updateOrderDetails: (orderNumber: string, customer: AdminOrder['customer']) => void;
  updateCustomer: (id: string, updates: Partial<CustomerRecord>) => void;
  deleteCustomer: (id: string) => void;

  // Discounts & Settings
  upsertDiscount: (discount: DiscountOffer) => void;
  deleteDiscount: (id: string) => void;
  updateSettings: (settings: WebsiteSettings) => void;

  // Backup / Restore & Auth
  importBackup: (rawJson: string) => { ok: boolean; message: string };
  restoreDefaults: () => void;
  refreshAdminSession: () => void;
  signOutAdmin: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function isValidCartItem(item: unknown): item is CartItem {
  if (!item || typeof item !== 'object') return false;
  const c = item as Partial<CartItem>;
  return (
    typeof c.id === 'string' &&
    c.id.length > 0 &&
    typeof c.name === 'string' &&
    typeof c.price === 'number' &&
    Number.isFinite(c.price) &&
    typeof c.qty === 'number' &&
    Number.isFinite(c.qty) &&
    c.qty > 0
  );
}

function buildInitialCart(seedProducts: Product[]): CartItem[] {
  if (isBrowser()) {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter(isValidCartItem);
          if (valid.length > 0 || parsed.length === 0) {
            return valid.map((item) => {
              const live = seedProducts.find((p) => p.id === item.id);
              const safeImage = typeof item.image === 'string' ? item.image : '';
              return live && live.image !== safeImage
                ? { ...item, image: live.image }
                : { ...item, image: safeImage };
            });
          }
        }
      }
    } catch {
      // Ignore storage error
    }
  }
  const p0 = seedProducts[0] ?? PRODUCTS[0];
  const p3 = seedProducts[3] ?? PRODUCTS[3];
  return [
    {
      id: p0.id,
      name: p0.name,
      price: p0.price,
      qty: 1,
      size: p0.sizes?.[0] || 'Standard',
      image: p0.image,
    },
    {
      id: p3.id,
      name: p3.name,
      price: p3.price,
      qty: 1,
      size: p3.sizes?.[0] || 'Standard',
      image: p3.image,
    },
  ];
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [rawProducts, setRawProducts] = useState<Product[]>(() => readProductsStorage());
  const [categories, setCategories] = useState<CategoryItem[]>(() => readCategoriesStorage());
  const [orders, setOrders] = useState<AdminOrder[]>(() => readOrdersStorage());
  const [customers, setCustomers] = useState<CustomerRecord[]>(() => readCustomersStorage());
  const [discounts, setDiscounts] = useState<DiscountOffer[]>(() => readDiscountsStorage());
  const [settings, setSettings] = useState<WebsiteSettings>(() => readSettingsStorage());
  const [adminSession, setAdminSession] = useState<AdminSession | null>(() => getAdminSession());

  const [cart, setCart] = useState<CartItem[]>(() => buildInitialCart(rawProducts));
  const [wishlist, setWishlist] = useState<Record<string, boolean>>(() => {
    if (!isBrowser()) return {};
    try {
      const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch {
      // Ignore
    }
    return {};
  });

  // Apply active promotional discounts dynamically
  const products = useMemo(
    () => computeEffectiveProducts(rawProducts, discounts),
    [rawProducts, discounts],
  );

  const activeStoreProducts = useMemo(
    () => products.filter((p) => p.status !== 'draft'),
    [products],
  );

  const activeCategories = useMemo(
    () => categories.filter((c) => c.status === 'active'),
    [categories],
  );

  useEffect(() => {
    if (!isBrowser()) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore
    }
  }, [cart]);

  useEffect(() => {
    if (!isBrowser()) return;
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // Ignore
    }
  }, [wishlist]);

  // Keep cart prices/images synced when admin updates or deletes a product
  useEffect(() => {
    setCart((prev) =>
      prev
        .filter((item) => products.some((p) => p.id === item.id))
        .map((item) => {
          const live = products.find((p) => p.id === item.id);
          if (!live) return item;
          if (live.price === item.price && live.name === item.name && live.image === item.image) {
            return item;
          }
          return { ...item, price: live.price, name: live.name, image: live.image };
        }),
    );
  }, [products]);

  // Cross-tab LocalStorage sync
  useEffect(() => {
    if (!isBrowser()) return;
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.PRODUCTS) setRawProducts(readProductsStorage());
      if (e.key === STORAGE_KEYS.CATEGORIES) setCategories(readCategoriesStorage());
      if (e.key === STORAGE_KEYS.ORDERS) setOrders(readOrdersStorage());
      if (e.key === STORAGE_KEYS.CUSTOMERS) setCustomers(readCustomersStorage());
      if (e.key === STORAGE_KEYS.DISCOUNTS) setDiscounts(readDiscountsStorage());
      if (e.key === STORAGE_KEYS.WEBSITE_SETTINGS) setSettings(readSettingsStorage());
      if (e.key === STORAGE_KEYS.ADMIN_SESSION) setAdminSession(getAdminSession());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const addToCart = useCallback((product: Product, selectedSize?: string) => {
    const size = selectedSize || product.sizes[0] || 'Standard';
    setCart((prev) => {
      const idx = prev.findIndex(
        (item) => item.id === product.id && (item.size || 'Standard') === size,
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          price: product.price,
          qty: 1,
          size,
          image: product.image,
        },
      ];
    });
  }, []);

  const incrementCartItem = useCallback((id: string, size?: string) => {
    setCart((prev) =>
      prev.map((item) =>
        item.id === id && item.size === size ? { ...item, qty: item.qty + 1 } : item,
      ),
    );
  }, []);

  const decrementCartItem = useCallback((id: string, size?: string) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id && item.size === size ? { ...item, qty: item.qty - 1 } : item,
        )
        .filter((item) => item.qty > 0),
    );
  }, []);

  const removeCartItem = useCallback((id: string, size?: string) => {
    setCart((prev) => prev.filter((item) => !(item.id === id && item.size === size)));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback((id: string) => {
    setWishlist((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const createProduct = useCallback(
    (input: Omit<Product, 'id' | 'rating' | 'reviews' | 'createdAt'> & { id?: string }) => {
      const { products: next, created } = createProductInStorage(input);
      setRawProducts(next);
      return created;
    },
    [],
  );

  const updateProduct = useCallback((id: string, updates: Partial<Product>) => {
    setRawProducts(updateProductInStorage(id, updates));
  }, []);

  const deleteProduct = useCallback((id: string) => {
    const { products: nextProducts, discounts: nextDiscounts } = deleteProductInStorage(id);
    setRawProducts(nextProducts);
    setDiscounts(nextDiscounts);
  }, []);

  const bulkDeleteProducts = useCallback((ids: string[]) => {
    const { products: nextProducts, discounts: nextDiscounts } = bulkDeleteProductsInStorage(ids);
    setRawProducts(nextProducts);
    setDiscounts(nextDiscounts);
  }, []);

  const createCategory = useCallback((input: Omit<CategoryItem, 'id'> & { id?: string }) => {
    const { categories: next, created } = createCategoryInStorage(input);
    setCategories(next);
    return created;
  }, []);

  const updateCategory = useCallback((id: string, updates: Partial<CategoryItem>) => {
    const { categories: nextCategories, products: nextProducts } = updateCategoryInStorage(id, updates);
    setCategories(nextCategories);
    setRawProducts(nextProducts);
  }, []);

  const deleteCategory = useCallback((id: string) => {
    setCategories(deleteCategoryInStorage(id));
  }, []);

  const recordCustomerOrder = useCallback((order: AdminOrder) => {
    const { orders: nextOrders, customers: nextCustomers } = recordOrderInStorage(order);
    setOrders(nextOrders);
    setCustomers(nextCustomers);
  }, []);

  const updateOrderStatus = useCallback((orderNumber: string, status: OrderStatus) => {
    const { orders: nextOrders, customers: nextCustomers } = updateOrderStatusInStorage(orderNumber, status);
    setOrders(nextOrders);
    setCustomers(nextCustomers);
  }, []);

  const updateOrderDetails = useCallback((orderNumber: string, customer: AdminOrder['customer']) => {
    setOrders(updateOrderDetailsInStorage(orderNumber, customer));
  }, []);

  const updateCustomer = useCallback((id: string, updates: Partial<CustomerRecord>) => {
    setCustomers(updateCustomerInStorage(id, updates));
  }, []);

  const deleteCustomer = useCallback((id: string) => {
    setCustomers(deleteCustomerInStorage(id));
  }, []);

  const upsertDiscount = useCallback((discount: DiscountOffer) => {
    const title = discount.title.trim();
    const code = discount.code.trim().toUpperCase();
    if (!title) {
      throw new Error('Discount campaign title is required.');
    }
    if (!code) {
      throw new Error('Promo code is required.');
    }
    if (!Number.isFinite(discount.percentage) || discount.percentage < 1 || discount.percentage > 90) {
      throw new Error('Discount percentage must be between 1% and 90%.');
    }
    if (discount.startDate && discount.expiryDate && discount.expiryDate < discount.startDate) {
      throw new Error('Expiry date cannot be earlier than the start date.');
    }

    const current = readDiscountsStorage();
    const dupCode = current.find(
      (d) => d.id !== discount.id && d.code.trim().toUpperCase() === code,
    );
    if (dupCode) {
      throw new Error(`Promo code "${code}" is already used by "${dupCode.title}".`);
    }

    const sanitized: DiscountOffer = {
      ...discount,
      title,
      code,
      percentage: Math.round(discount.percentage),
      bannerText: discount.bannerText.trim() || `${Math.round(discount.percentage)}% ${title}`,
    };

    const exists = current.some((d) => d.id === sanitized.id);
    const next = exists
      ? current.map((d) => (d.id === sanitized.id ? sanitized : d))
      : [sanitized, ...current];
    writeDiscountsStorage(next);
    setDiscounts(next);
  }, []);

  const deleteDiscount = useCallback((id: string) => {
    const current = readDiscountsStorage();
    if (!current.some((d) => d.id === id)) {
      throw new Error('Discount campaign could not be found.');
    }
    const next = current.filter((d) => d.id !== id);
    writeDiscountsStorage(next);
    setDiscounts(next);
  }, []);

  const updateSettings = useCallback((nextSettings: WebsiteSettings) => {
    if (!nextSettings.storeName.trim()) {
      throw new Error('Store name is required.');
    }
    if (!nextSettings.currency.trim()) {
      throw new Error('Store currency is required.');
    }
    writeSettingsStorage(nextSettings);
    setSettings(readSettingsStorage());
  }, []);

  const importBackup = useCallback((rawJson: string) => {
    try {
      const result = validateAndImportBackup(rawJson);
      if (result.ok) {
        if (result.imported.products) setRawProducts(readProductsStorage());
        if (result.imported.categories) setCategories(readCategoriesStorage());
        if (result.imported.orders) setOrders(readOrdersStorage());
        if (result.imported.customers) setCustomers(readCustomersStorage());
        if (result.imported.discounts) setDiscounts(readDiscountsStorage());
        if (result.imported.settings) setSettings(readSettingsStorage());
      }
      return { ok: result.ok, message: result.message };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Unable to import backup data.',
      };
    }
  }, []);

  const restoreDefaults = useCallback(() => {
    resetAllStoreDataToDefaults();
    setRawProducts(readProductsStorage());
    setCategories(readCategoriesStorage());
    setOrders(readOrdersStorage());
    setCustomers(readCustomersStorage());
    setDiscounts(readDiscountsStorage());
    setSettings(readSettingsStorage());
  }, []);

  const refreshAdminSession = useCallback(() => {
    setAdminSession(getAdminSession());
  }, []);

  const signOutAdmin = useCallback(() => {
    logoutAdmin();
    setAdminSession(null);
  }, []);

  const value: StoreContextValue = {
    rawProducts,
    products,
    activeStoreProducts,
    categories,
    activeCategories,
    orders,
    customers,
    discounts,
    settings,
    cart,
    wishlist,
    adminSession,
    addToCart,
    incrementCartItem,
    decrementCartItem,
    removeCartItem,
    clearCart,
    toggleWishlist,
    createProduct,
    updateProduct,
    deleteProduct,
    bulkDeleteProducts,
    createCategory,
    updateCategory,
    deleteCategory,
    recordCustomerOrder,
    updateOrderStatus,
    updateOrderDetails,
    updateCustomer,
    deleteCustomer,
    upsertDiscount,
    deleteDiscount,
    updateSettings,
    importBackup,
    restoreDefaults,
    refreshAdminSession,
    signOutAdmin,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside a StoreProvider');
  }
  return ctx;
}
