import { useState } from 'react';
import { Menu, Search, ShoppingBag, X } from 'lucide-react';
import { Product } from '../data/catalog';
import { useStore } from '../lib/storeContext';
import { ResilientImage } from './ResilientImage';

interface HeaderProps {
  cartCount: number;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenCart: () => void;
  onQuickNavigate: (options: {
    sectionId: string;
    filterTab?: 'all' | 'bestseller' | 'new';
    wardrobeGroup?: Product['wardrobeGroup'] | null;
  }) => void;
}

export function Header({
  cartCount,
  searchQuery,
  onSearchChange,
  onOpenCart,
  onQuickNavigate,
}: HeaderProps) {
  const { settings, activeCategories, discounts } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const todayIso = new Date().toISOString().slice(0, 10);
  const activePromo = discounts.find(
    (d) =>
      d.active &&
      typeof d.bannerText === 'string' &&
      d.bannerText.trim().length > 0 &&
      (!d.startDate || d.startDate <= todayIso) &&
      (!d.expiryDate || d.expiryDate >= todayIso),
  );
  const baseBanner = settings.announcementBanner.trim();
  const promoBanner = activePromo
    ? `${activePromo.bannerText.trim()} (${activePromo.code || 'WINTER'})`
    : '';
  const bannerMessage = [baseBanner, promoBanner].filter(Boolean).join(' · ');

  const customExtraCategories = activeCategories.filter(
    (c) => !['shawls', 'sweaters', 'suits'].includes(c.wardrobeGroup),
  );

  const handleNavClick = (
    sectionId: string,
    filterTab?: 'all' | 'bestseller' | 'new',
    wardrobeGroup?: Product['wardrobeGroup'] | null,
  ) => {
    setMobileMenuOpen(false);
    onQuickNavigate({ sectionId, filterTab, wardrobeGroup });
  };

  return (
    <>
      {/* Slim Announcement Bar */}
      {bannerMessage && (
        <div className="bg-primary text-on-primary py-2 px-4 text-center">
          <p className="font-label text-[11px] font-bold uppercase tracking-widest leading-[14px]">
            {bannerMessage}
          </p>
        </div>
      )}

      {/* Sticky Navigation Bar */}
      <header className="sticky top-0 z-40 bg-surface-container-lowest border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-4 lg:px-8 h-20 flex items-center justify-between gap-6">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('home', 'all', null);
            }}
            className="flex items-center gap-2.5 shrink-0 whitespace-nowrap"
          >
            {settings.logoImage && (
              <ResilientImage
                src={settings.logoImage}
                alt={settings.storeName}
                className="w-9 h-9 rounded-full object-cover border border-outline-variant"
              />
            )}
            <span className="font-headline text-[28px] font-semibold leading-[34px] text-primary tracking-tight">
              {settings.logoText || settings.storeName}
            </span>
          </a>



          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-low text-on-surface border border-outline-variant hover:border-primary transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-[18px] w-[18px]" aria-hidden="true" />
              ) : (
                <Menu className="h-[18px] w-[18px]" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              aria-label="Toggle search"
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen((prev) => !prev)}
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-low text-on-surface border border-outline-variant transition-colors hover:border-primary hover:text-primary cursor-pointer"
            >
              <Search className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label="Open shopping bag"
              onClick={onOpenCart}
              className="relative inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-full bg-primary text-on-primary transition-colors hover:bg-primary-container whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span className="font-label text-xs font-bold uppercase tracking-wider hidden sm:inline">
                Bag
              </span>
              <span
                role="status"
                className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-secondary-container text-on-secondary-container font-label text-[11px] font-bold tabular-nums"
              >
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Menu */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile Navigation"
            className="lg:hidden border-t border-outline-variant bg-surface-container-lowest px-4 py-4 flex flex-col gap-2"
          >
            <button
              type="button"
              onClick={() => handleNavClick('home', 'all', null)}
              className="text-left py-2 font-label text-xs font-bold uppercase tracking-wider text-primary"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('categories', 'all', null)}
              className="text-left py-2 font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant"
            >
              Winter Collection
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('shawl-collection')}
              className="text-left py-2 font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant"
            >
              Shawls
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('products', 'all', null)}
              className="text-left py-2 font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant"
            >
              Best Sellers &amp; New Arrivals
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('footer')}
              className="text-left py-2 font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant"
            >
              Contact Us
            </button>
          </nav>
        )}

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="border-t border-outline-variant bg-surface-container-low py-4 px-4 lg:px-8">
            <div className="max-w-3xl mx-auto">
              <label className="flex flex-col gap-1.5">
                <span className="sr-only">Search collection</span>
                <div className="relative flex items-center">
                  <Search
                    aria-hidden="true"
                    className="absolute left-3 h-4 w-4 text-on-surface-variant"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => {
                      onSearchChange(e.target.value);
                      if (e.target.value.trim().length === 1) {
                        const productsEl = document.getElementById('products');
                        productsEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }
                    }}
                    placeholder="Search Pashmina shawls, Sozni embroidery, sweaters, winter suits..."
                    className="w-full rounded bg-surface-container-lowest border border-outline-variant pl-10 pr-4 py-2.5 font-body text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
              </label>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
