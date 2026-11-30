import { useEffect, useRef } from 'react';
import { Heart, Star, X } from 'lucide-react';
import { CategoryItem, Product, formatPKR } from '../data/catalog';
import { useStore } from '../lib/storeContext';
import { animateStaggerReveal } from '../lib/gsapAnimations';
import { ResilientImage } from './ResilientImage';
import { StackedCategorySlider } from './StackedCategorySlider';

interface CategoriesAndCatalogProps {
  products: Product[];
  activeFilter: 'all' | 'bestseller' | 'new';
  activeCategory: Product['wardrobeGroup'] | null;
  searchQuery: string;
  wishlist: Record<string, boolean>;
  onFilterChange: (filter: 'all' | 'bestseller' | 'new') => void;
  onSelectCategory: (cat: CategoryItem) => void;
  onClearFilters: () => void;
  onToggleWishlist: (id: string) => void;
  onAddToCart: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
}

export function CategoriesAndCatalog({
  products,
  activeFilter,
  activeCategory,
  searchQuery,
  wishlist,
  onFilterChange,
  onSelectCategory,
  onClearFilters,
  onToggleWishlist,
  onAddToCart,
  onSelectProduct,
}: CategoriesAndCatalogProps) {
  const { activeCategories } = useStore();
  const categoriesRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const ctx = animateStaggerReveal(categoriesRef.current, '.category-reveal-card', {
      y: 16,
      duration: 0.45,
      stagger: 0.05,
      scrollTrigger: true,
    });
    return () => ctx?.revert();
  }, [activeCategories.length]);

  const activeCategoryLabel = activeCategory
    ? activeCategories.find((c) => c.wardrobeGroup === activeCategory)?.name || activeCategory
    : null;

  return (
    <>
      {/* 3. WINTER CLOTHING CATEGORIES */}
      <section id="categories" className="py-16 bg-surface">
        <div ref={categoriesRef} className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-col gap-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="font-label text-xs font-bold uppercase tracking-widest text-secondary">
                Curated Wardrobe
              </span>
              <h2 className="font-headline text-[26px] leading-[32px] lg:text-[36px] lg:leading-[44px] font-semibold text-on-surface">
                Winter Clothing Categories
              </h2>
            </div>
            <p className="font-body text-sm leading-[22px] text-on-surface-variant max-w-md">
              Layered warmth crafted in cream, beige, and espresso tones for effortless cold-weather dressing.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-5">
              <StackedCategorySlider
                categories={activeCategories}
                activeCategory={activeCategory}
                onSelectCategory={onSelectCategory}
              />
            </div>

            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-4 items-stretch">
              {activeCategories.map((cat) => {
                const isSelected = activeCategory === cat.wardrobeGroup;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onSelectCategory(cat)}
                    className={`category-reveal-card group flex flex-col bg-surface-container-lowest border rounded overflow-hidden text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-primary ring-1 ring-primary'
                        : 'border-outline-variant hover:border-primary'
                    }`}
                  >
                    <div className="aspect-[3/4] w-full overflow-hidden bg-surface-container">
                      <ResilientImage
                        src={cat.image}
                        alt={cat.name}
                        className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                    </div>
                    <div className="p-2.5 w-full text-center">
                      <span className="font-title text-sm font-bold text-on-surface">
                        {cat.name}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 4. BEST SELLERS & NEW ARRIVALS */}
      <section
        id="products"
        className="py-16 bg-surface-container-low border-y border-outline-variant"
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-col gap-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="font-label text-xs font-bold uppercase tracking-widest text-secondary">
                Shop the Season
              </span>
              <h2 className="font-headline text-[26px] leading-[32px] lg:text-[36px] lg:leading-[44px] font-semibold text-on-surface">
                Best Sellers &amp; New Arrivals
              </h2>
            </div>

            <div className="inline-flex bg-surface-container-lowest border border-outline-variant rounded p-1 self-start">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'bestseller', label: 'Best Sellers' },
                  { id: 'new', label: 'New Arrivals' },
                ] as const
              ).map((tab) => {
                const isActive = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onFilterChange(tab.id)}
                    className={`px-4 py-2 rounded-sm font-label text-xs font-bold uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface-variant hover:text-primary'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {(activeCategoryLabel || searchQuery.trim()) && (
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-surface-container-lowest border border-outline-variant rounded text-sm">
              <div className="flex flex-wrap items-center gap-2 text-on-surface-variant">
                <span>Showing results</span>
                {activeCategoryLabel && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-bold text-primary">{activeCategoryLabel}</span>
                  </>
                )}
                {searchQuery.trim() && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-bold text-primary">“{searchQuery.trim()}”</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{products.length} items</span>
              </div>
              <button
                type="button"
                onClick={onClearFilters}
                className="inline-flex items-center gap-1 font-label text-xs font-bold uppercase tracking-wider text-primary hover:text-secondary cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Filters</span>
              </button>
            </div>
          )}

          {products.length === 0 ? (
            <div className="bg-surface-container-lowest border border-outline-variant rounded p-12 text-center flex flex-col items-center gap-3">
              <p className="font-headline text-2xl text-on-surface">
                No pieces match your current filter
              </p>
              <p className="font-body text-sm text-on-surface-variant max-w-md">
                Try clearing your search or category filter to browse our complete Winter ’26 collection.
              </p>
              <button
                type="button"
                onClick={onClearFilters}
                className="mt-2 px-6 py-2.5 rounded bg-primary text-on-primary font-label text-xs font-bold uppercase tracking-wider hover:bg-primary-container transition-colors cursor-pointer"
              >
                Show All Pieces
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
              {products.map((product) => {
                const isWished = !!wishlist[product.id];
                const isOutOfStock = product.stock <= 0 || product.status === 'out_of_stock';
                return (
                  <article
                    key={product.id}
                    className="group bg-surface-container-lowest border border-outline-variant rounded overflow-hidden flex flex-col h-full transition-shadow hover:shadow-md"
                  >
                    <div className="relative aspect-[3/4] bg-surface-container overflow-hidden">
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="w-full h-full block text-left cursor-pointer"
                        aria-label={`View details for ${product.name}`}
                      >
                        <ResilientImage
                          src={product.image}
                          alt={product.name}
                          className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
                        />
                      </button>
                      <span
                        className={`absolute top-3 left-3 px-2.5 py-1 rounded-sm font-label text-[11px] font-bold uppercase tracking-wider pointer-events-none ${
                          isOutOfStock
                            ? 'bg-error text-on-error'
                            : 'bg-secondary-container text-on-secondary-container'
                        }`}
                      >
                        {isOutOfStock ? 'Out of Stock' : product.discount}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleWishlist(product.id)}
                        aria-label={`Toggle wishlist for ${product.name}`}
                        aria-pressed={isWished}
                        className="absolute top-3 right-3 w-9 h-9 rounded-full bg-surface-container-lowest/95 border border-outline-variant inline-flex items-center justify-center text-on-surface hover:text-primary transition-colors cursor-pointer"
                      >
                        <Heart
                          className={`h-4 w-4 ${isWished ? 'fill-primary text-primary' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    <div className="p-4 flex flex-col gap-1.5 flex-1">
                      <span className="font-label text-[11px] font-bold uppercase tracking-wider text-secondary">
                        {product.category}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="text-left font-title text-base font-bold text-on-surface hover:text-primary transition-colors text-balance cursor-pointer"
                      >
                        {product.name}
                      </button>
                      <div className="flex items-center gap-1 text-secondary">
                        <Star className="h-3.5 w-3.5 fill-secondary text-secondary" aria-hidden="true" />
                        <span className="font-body text-xs text-on-surface-variant tabular-nums">
                          {product.rating} ({product.reviews} reviews)
                        </span>
                      </div>

                      <div className="mt-auto pt-2 flex items-baseline gap-2">
                        <span className="font-title text-base font-bold text-primary tabular-nums">
                          {formatPKR(product.price)}
                        </span>
                        {product.originalPrice && (
                          <span className="font-body text-xs text-on-surface-variant line-through tabular-nums">
                            {formatPKR(product.originalPrice)}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={isOutOfStock}
                        onClick={() => onAddToCart(product)}
                        className="mt-2 w-full bg-primary text-on-primary py-2.5 px-4 rounded font-label text-xs font-bold uppercase tracking-wider hover:bg-primary-container transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {isOutOfStock ? 'Sold Out' : 'Add to Bag'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
