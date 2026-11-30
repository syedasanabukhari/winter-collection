import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { Draggable } from 'gsap/Draggable';
import { Product, formatPKR } from '../data/catalog';
import { useStore } from '../lib/storeContext';
import { ResilientImage } from './ResilientImage';
import { Sparkles, ShoppingBag, Eye, MoveHorizontal } from 'lucide-react';

gsap.registerPlugin(Draggable);

interface InfiniteDraggableGalleryProps {
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export function InfiniteDraggableGallery({ onSelectProduct, onAddToCart }: InfiniteDraggableGalleryProps) {
  const { activeStoreProducts } = useStore();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const products = activeStoreProducts.length > 0 ? activeStoreProducts : [];

  useEffect(() => {
    const container = containerRef.current;
    const wrapper = wrapperRef.current;
    if (!container || !wrapper || products.length === 0) return;

    const cards = gsap.utils.toArray<HTMLElement>('.draggable-card', container);
    if (cards.length === 0) return;

    let slideWidth = cards[0].offsetWidth + 24; // width + gap
    let totalWidth = cards.length * slideWidth;

    let animation = gsap.to(container, {
      x: `-=${totalWidth / 2}`,
      ease: 'none',
      duration: 35,
      repeat: -1,
      modifiers: {
        x: gsap.utils.unitize((x) => parseFloat(x) % (totalWidth / 2)),
      },
    });

    let proxy = document.createElement('div');
    let drag = Draggable.create(proxy, {
      type: 'x',
      trigger: wrapper,
      inertia: true,
      onPress() {
        animation.pause();
      },
      onRelease() {
        animation.play();
      },
      onDrag() {
        gsap.set(container, { x: this.x });
      },
      onThrowUpdate() {
        gsap.set(container, { x: this.x });
      },
    })[0];

    return () => {
      animation.kill();
      drag.kill();
      proxy.remove();
    };
  }, [products]);

  if (products.length === 0) return null;

  return (
    <section className="py-20 bg-surface border-y border-outline-variant overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="font-label text-xs font-bold uppercase tracking-widest text-secondary inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Interactive Atelier Gallery</span>
          </span>
          <h2 className="font-headline text-[28px] leading-[34px] lg:text-[40px] lg:leading-[48px] font-semibold text-on-surface mt-1">
            Infinite Draggable Winter Showcase
          </h2>
        </div>
        <div className="inline-flex items-center gap-2 text-xs font-label uppercase tracking-wider text-on-surface-variant bg-surface-container-low px-4 py-2 rounded-full border border-outline-variant">
          <MoveHorizontal className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>Drag or Swipe to Explore</span>
        </div>
      </div>

      <div ref={wrapperRef} className="relative w-full overflow-hidden cursor-grab active:cursor-grabbing py-4 select-none">
        <div ref={containerRef} className="flex gap-6 pl-6 will-change-transform">
          {[...products, ...products, ...products].map((product, idx) => (
            <div
              key={`${product.id}-${idx}`}
              className="draggable-card shrink-0 w-[300px] sm:w-[340px] bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-lg flex flex-col group transition-transform duration-300 hover:-translate-y-1.5 hover:shadow-2xl"
            >
              <div className="relative aspect-[3/4] bg-surface-container overflow-hidden">
                <ResilientImage
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                  <div className="w-full flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="flex-1 py-2.5 rounded bg-white text-primary font-label text-xs font-bold uppercase tracking-wider hover:bg-[#EFE3D6] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      <span>Quick View</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddToCart(product)}
                      className="w-10 h-10 rounded bg-primary text-on-primary inline-flex items-center justify-center hover:bg-primary-container transition-colors cursor-pointer"
                      aria-label="Add to bag"
                    >
                      <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                {product.discount && (
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-sm bg-secondary-container text-on-secondary-container font-label text-[11px] font-bold uppercase tracking-wider">
                    {product.discount}
                  </span>
                )}
              </div>

              <div className="p-5 flex flex-col gap-2 flex-1 bg-surface-container-lowest">
                <span className="font-label text-[11px] font-bold uppercase tracking-wider text-secondary">
                  {product.category}
                </span>
                <h3 className="font-headline text-lg font-semibold text-on-surface line-clamp-1">
                  {product.name}
                </h3>
                <p className="font-body text-xs text-on-surface-variant line-clamp-2">
                  {product.description}
                </p>
                <div className="mt-auto pt-3 border-t border-outline-variant flex items-baseline justify-between">
                  <span className="font-title text-base font-bold text-primary tabular-nums">
                    {formatPKR(product.price)}
                  </span>
                  {product.originalPrice && (
                    <span className="font-body text-xs text-on-surface-variant line-through tabular-nums">
                      {formatPKR(product.originalPrice)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
