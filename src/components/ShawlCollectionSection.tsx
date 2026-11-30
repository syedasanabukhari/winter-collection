import { useEffect, useMemo, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { IMAGES, Product, SHAWL_TYPES, ShawlTypeInfo, formatPKR } from '../data/catalog';
import { SEED_PRODUCT_IDS } from '../lib/imageRegistry';
import { useStore } from '../lib/storeContext';
import { animateStaggerReveal } from '../lib/gsapAnimations';
import { ResilientImage } from './ResilientImage';

interface ShawlCollectionSectionProps {
  onOpenShawlCollectionModal: () => void;
  onSelectShawlType: (shawlType: ShawlTypeInfo) => void;
  onSelectProduct: (product: Product) => void;
}

export function ShawlCollectionSection({
  onOpenShawlCollectionModal,
  onSelectShawlType,
  onSelectProduct,
}: ShawlCollectionSectionProps) {
  const { activeStoreProducts } = useStore();
  const sectionRef = useRef<HTMLElement | null>(null);

  const featuredThree = SHAWL_TYPES.slice(0, 3);
  const compactThree = SHAWL_TYPES.slice(3, 6);

  const liveFeaturedShawls = useMemo(() => {
    const shawls = activeStoreProducts.filter(
      (p) =>
        (p.wardrobeGroup === 'shawls' || p.category.toLowerCase().includes('shawl')) &&
        p.featured &&
        !SEED_PRODUCT_IDS.has(p.id),
    );
    return shawls.slice(0, 4);
  }, [activeStoreProducts]);

  useEffect(() => {
    const ctx = animateStaggerReveal(sectionRef.current, '.shawl-reveal-card', {
      y: 20,
      duration: 0.55,
      stagger: 0.07,
      scrollTrigger: true,
    });
    return () => ctx?.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="shawl-collection"
      className="py-16 bg-surface-container-low border-b border-outline-variant"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-col gap-8">
        {/* Section Header */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-7 flex flex-col gap-2">
            <span className="font-label text-xs font-bold uppercase tracking-widest text-secondary">
              Signature Heritage Highlight
            </span>
            <h2 className="font-display text-[28px] leading-[34px] lg:text-[48px] lg:leading-[54px] font-medium tracking-[-0.5px] text-on-surface text-balance">
              The Special Premium Shawl Collection
            </h2>
          </div>
          <p className="lg:col-span-5 font-body text-base leading-[26px] text-on-surface-variant text-pretty">
            Woven in limited batches across Kashmir and Swat, each shawl showcases unbroken borders, hand-stitched Sozni florals, and cloud-soft winter drape.
          </p>
        </div>

        {/* Wide Editorial Shawl Banner + Macro Craft Detail */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 relative rounded overflow-hidden bg-surface-container border border-outline-variant min-h-[380px] group">
            <ResilientImage
              src={IMAGES.shawlBannerWide}
              alt="Model showcasing an expansive hand-embroidered Kashmiri shawl draped wide across her shoulders"
              className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-scrim/90 via-scrim/50 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6 lg:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="font-label text-[11px] font-bold uppercase tracking-widest text-on-primary">
                  Full-Draped Silhouette
                </span>
                <h3 className="font-headline text-[26px] leading-[32px] lg:text-[36px] lg:leading-[44px] font-semibold text-on-primary text-balance">
                  Heirloom Sozni &amp; Kani Weaves
                </h3>
              </div>
              <button
                type="button"
                onClick={onOpenShawlCollectionModal}
                className="inline-flex items-center gap-2 bg-surface-container-lowest text-primary px-6 py-2.5 rounded font-label text-xs font-bold uppercase tracking-wider hover:bg-secondary-container transition-colors shrink-0 whitespace-nowrap cursor-pointer"
              >
                <span>Explore All 6 Shawl Types</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant rounded overflow-hidden flex flex-col h-full">
            <div className="aspect-[4/3] overflow-hidden bg-surface-container">
              <ResilientImage
                src={IMAGES.shawlMacroEmbroidery}
                alt="Macro close-up of chocolate-brown Kashmiri wool shawl with fine ivory Sozni embroidery"
                className="w-full h-full object-cover transition-transform duration-500 ease-out hover:scale-105"
              />
            </div>
            <div className="p-6 flex flex-col gap-2 flex-1">
              <span className="font-label text-[11px] font-bold uppercase tracking-wider text-secondary">
                Craft &amp; Texture Close-Up
              </span>
              <h3 className="font-headline text-[22px] leading-[28px] font-semibold text-on-surface">
                Intricate Sozni Borders &amp; Pure Wool Weave
              </h3>
              <p className="font-body text-sm leading-[22px] text-on-surface-variant text-pretty">
                Every border is hand-embroidered with ivory silk-cotton thread over chocolate-dyed winter wool, taking up to 14 weeks per piece.
              </p>
              <div className="mt-auto pt-3 flex items-center justify-between border-t border-outline-variant">
                <span className="font-body text-xs text-on-surface-variant">
                  100% Pure Cashmere &amp; Merino
                </span>
                <span className="font-label text-xs font-bold text-primary tabular-nums">
                  From PKR 14,500
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 3 Portrait Shawl Type Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
          {featuredThree.map((item) => (
            <article
              key={item.id}
              onClick={() => onSelectShawlType(item)}
              className="shawl-reveal-card group bg-surface-container-lowest border border-outline-variant rounded overflow-hidden flex flex-col h-full cursor-pointer transition-shadow hover:shadow-md"
            >
              <div className="aspect-[3/4] overflow-hidden bg-surface-container relative">
                <ResilientImage
                  src={item.image}
                  alt={item.title}
                  className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
                />
                <span className="absolute top-3 left-3 bg-surface-container-lowest/95 text-primary px-2.5 py-1 rounded-sm font-label text-[11px] font-bold uppercase tracking-wider">
                  {item.badge}
                </span>
              </div>
              <div className="p-4 flex flex-col gap-1 flex-1">
                <h3 className="font-headline text-[22px] leading-[28px] font-semibold text-on-surface">
                  {item.title}
                </h3>
                <p className="font-body text-sm leading-[22px] text-on-surface-variant">
                  {item.description}
                </p>
                <span className="mt-auto pt-2 font-label text-xs font-bold text-primary tabular-nums">
                  {item.priceRange}
                </span>
              </div>
            </article>
          ))}
        </div>

        {/* Live Featured Shawls from Admin Atelier */}
        {liveFeaturedShawls.length > 0 && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="font-label text-xs font-bold uppercase tracking-widest text-secondary">
                Live Atelier Shawls ({liveFeaturedShawls.length} Featured)
              </span>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {liveFeaturedShawls.map((shawl) => (
                <button
                  key={shawl.id}
                  type="button"
                  onClick={() => onSelectProduct(shawl)}
                  className="shawl-reveal-card group bg-surface-container-lowest border border-outline-variant rounded overflow-hidden text-left flex flex-col hover:border-primary transition-colors cursor-pointer"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-surface-container relative">
                    <ResilientImage
                      src={shawl.image}
                      alt={shawl.name}
                      className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute top-2 left-2 bg-secondary-container text-on-secondary-container px-2 py-0.5 rounded-sm font-label text-[10px] font-bold uppercase">
                      {shawl.discount}
                    </span>
                  </div>
                  <div className="p-3 flex flex-col gap-0.5 w-full">
                    <span className="font-title text-sm font-bold text-on-surface truncate">
                      {shawl.name}
                    </span>
                    <span className="font-body text-xs text-primary font-bold tabular-nums">
                      {formatPKR(shawl.price)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Compact Strip for Kashmiri, Wool, Luxury Winter Shawls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {compactThree.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectShawlType(item)}
              className="bg-surface-container-lowest border border-outline-variant rounded p-4 flex items-center justify-between text-left hover:border-primary transition-colors cursor-pointer"
            >
              <div>
                <h4 className="font-title text-base font-bold text-on-surface">{item.title}</h4>
                <p className="font-body text-xs text-on-surface-variant">{item.subtitle}</p>
              </div>
              <ArrowRight className="h-5 w-5 text-primary shrink-0" aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
