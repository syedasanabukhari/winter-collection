import { useCallback, useEffect, useMemo, useState } from 'react';
import { CategoryItem, Product, ShawlTypeInfo } from './data/catalog';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ShawlCollectionSection } from './components/ShawlCollectionSection';
import { CategoriesAndCatalog } from './components/CategoriesAndCatalog';
import { ClientCareTopic, GalleryAndFooter } from './components/GalleryAndFooter';
import { CartDrawer } from './components/CartDrawer';
import {
  ClientCareModal,
  ProductDetailModal,
  ShawlCollectionModal,
} from './components/Modals';
import { Chatbot } from './components/chatbot/Chatbot';
import { CinematicScrollShowcase } from './components/CinematicScrollShowcase';
import { InfiniteDraggableSnapGallery } from './components/InfiniteDraggableSnapGallery';
import { DynamicIslandMenu } from './components/DynamicIslandMenu';
import { ScrollImageSequence } from './components/ScrollImageSequence';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AdminPortal } from './pages/admin/AdminPortal';
import { searchCatalog } from './lib/productSearch';
import { useStore } from './lib/storeContext';

const ACCENT_PALETTES = {
  espresso: { primary: '#321910', container: '#4A2E23' },
  forest: { primary: '#23362B', container: '#344F40' },
  walnut: { primary: '#4E3222', container: '#674633' },
};

export default function App() {
  const {
    activeStoreProducts,
    cart,
    wishlist,
    settings,
    addToCart,
    incrementCartItem,
    decrementCartItem,
    removeCartItem,
    clearCart,
    toggleWishlist,
  } = useStore();

  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/',
  );

  const [activeFilter, setActiveFilter] = useState<'all' | 'bestseller' | 'new'>('all');
  const [activeCategory, setActiveCategory] = useState<Product['wardrobeGroup'] | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [shawlModalOpen, setShawlModalOpen] = useState(false);
  const [clientCareTopic, setClientCareTopic] = useState<ClientCareTopic | null>(null);
  const [showCinematicScroll, setShowCinematicScroll] = useState(false);

  const selectedProduct = useMemo(
    () =>
      selectedProductId
        ? activeStoreProducts.find((p) => p.id === selectedProductId) ?? null
        : null,
    [activeStoreProducts, selectedProductId],
  );

  const handleSelectProduct = useCallback((product: Product | null) => {
    setSelectedProductId(product ? product.id : null);
  }, []);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Sync Admin theme accent tone and store document title
  useEffect(() => {
    const palette = ACCENT_PALETTES[settings.accentTone] ?? ACCENT_PALETTES.espresso;
    document.documentElement.style.setProperty('--color-primary', palette.primary);
    document.documentElement.style.setProperty('--color-primary-container', palette.container);
    if (settings.storeName) {
      document.title = pathname.startsWith('/admin')
        ? `${settings.storeName} — Admin Dashboard`
        : `${settings.storeName} — Luxury Winter Fashion`;
    }
  }, [settings.accentTone, settings.storeName, pathname]);

  const navigatePath = useCallback((nextPath: string) => {
    if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
      setPathname(nextPath);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim();
    const searched = q ? searchCatalog({ query: q }, activeStoreProducts) : activeStoreProducts;
    return searched.filter((product) => {
      const matchesTab = activeFilter === 'all' || product.tag === activeFilter;
      const matchesCategory = !activeCategory || product.wardrobeGroup === activeCategory;
      return matchesTab && matchesCategory;
    });
  }, [activeStoreProducts, activeFilter, activeCategory, searchQuery]);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.qty, 0), [cart]);

  if (pathname.startsWith('/admin')) {
    return <AdminPortal pathname={pathname} onNavigatePath={navigatePath} />;
  }

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleQuickNavigate = (options: {
    sectionId: string;
    filterTab?: 'all' | 'bestseller' | 'new';
    wardrobeGroup?: Product['wardrobeGroup'] | null;
  }) => {
    if (options.filterTab !== undefined) {
      setActiveFilter(options.filterTab);
    }
    if (options.wardrobeGroup !== undefined) {
      setActiveCategory(options.wardrobeGroup);
    }
    scrollToSection(options.sectionId);
  };

  const handleAddToCart = (product: Product, selectedSize?: string) => {
    addToCart(product, selectedSize);
    setCartOpen(true);
  };

  const handleSelectShawlType = (shawlType: ShawlTypeInfo) => {
    setActiveFilter('all');
    setActiveCategory('shawls');
    setSearchQuery(shawlType.filterTerm === 'wool' ? '' : shawlType.filterTerm);
    scrollToSection('products');
  };

  const handleSelectCategory = (cat: CategoryItem) => {
    setActiveCategory((prev) => (prev === cat.wardrobeGroup ? null : cat.wardrobeGroup));
    setSearchQuery('');
    scrollToSection('products');
  };

  const handleClearFilters = () => {
    setActiveFilter('all');
    setActiveCategory(null);
    setSearchQuery('');
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <Header
        cartCount={cartCount}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenCart={() => setCartOpen(true)}
        onQuickNavigate={handleQuickNavigate}
      />

      <main className="flex-1">
        <HeroSection
          onShopNow={() => scrollToSection('shawl-collection')}
          onViewBestSellers={() =>
            handleQuickNavigate({
              sectionId: 'products',
              filterTab: 'bestseller',
              wardrobeGroup: null,
            })
          }
        />

        <ScrollImageSequence />

        <ShawlCollectionSection
          onOpenShawlCollectionModal={() => setShawlModalOpen(true)}
          onSelectShawlType={handleSelectShawlType}
          onSelectProduct={handleSelectProduct}
        />

        <InfiniteDraggableSnapGallery
          onSelectProduct={handleSelectProduct}
          onAddToCart={(product) => handleAddToCart(product)}
        />

        <CategoriesAndCatalog
          products={filteredProducts}
          activeFilter={activeFilter}
          activeCategory={activeCategory}
          searchQuery={searchQuery}
          wishlist={wishlist}
          onFilterChange={setActiveFilter}
          onSelectCategory={handleSelectCategory}
          onClearFilters={handleClearFilters}
          onToggleWishlist={toggleWishlist}
          onAddToCart={(product) => handleAddToCart(product)}
          onSelectProduct={handleSelectProduct}
        />

        <GalleryAndFooter
          onSelectProduct={handleSelectProduct}
          onOpenClientCare={setClientCareTopic}
          onNavigateSection={scrollToSection}
          onNavigateAdmin={() => navigatePath('/admin')}
        />
      </main>

      <CartDrawer
        open={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onIncrement={incrementCartItem}
        onDecrement={decrementCartItem}
        onRemove={removeCartItem}
        onClearCart={clearCart}
      />

      <ProductDetailModal
        product={selectedProduct}
        isWished={selectedProduct ? !!wishlist[selectedProduct.id] : false}
        onClose={() => setSelectedProductId(null)}
        onToggleWishlist={toggleWishlist}
        onAddToCart={handleAddToCart}
      />

      <ShawlCollectionModal
        open={shawlModalOpen}
        onClose={() => setShawlModalOpen(false)}
        onSelectShawlType={handleSelectShawlType}
      />

      <ClientCareModal
        topic={clientCareTopic}
        onClose={() => setClientCareTopic(null)}
      />

      <ErrorBoundary fallback={null}>
        <Chatbot
          onAddToCart={(product) => handleAddToCart(product)}
          onSelectProduct={handleSelectProduct}
        />
      </ErrorBoundary>

      {showCinematicScroll && (
        <CinematicScrollShowcase
          onClose={() => setShowCinematicScroll(false)}
          onExploreCatalog={() => {
            setShowCinematicScroll(false);
            scrollToSection('products');
          }}
        />
      )}

      <DynamicIslandMenu
        onNavigateSection={scrollToSection}
        onOpenCart={() => setCartOpen(true)}
        cartCount={cartCount}
      />
    </div>
  );
}
