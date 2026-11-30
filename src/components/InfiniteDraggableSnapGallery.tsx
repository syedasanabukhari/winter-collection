import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Draggable } from 'gsap/Draggable';
import { Product, formatPKR } from '../data/catalog';
import { useStore } from '../lib/storeContext';
import { ResilientImage } from './ResilientImage';
import { ChevronLeft, ChevronRight, Eye, ShoppingBag, Sparkles } from 'lucide-react';

gsap.registerPlugin(Draggable);

interface InfiniteDraggableSnapGalleryProps {
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export function InfiniteDraggableSnapGallery({ onSelectProduct, onAddToCart }: InfiniteDraggableSnapGalleryProps) {
  const { activeStoreProducts } = useStore();
  const products = activeStoreProducts.length > 0 ? activeStoreProducts : [];
  const [currentIndex, setCurrentIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  const displayList = products.length > 0 ? products : [];

  useEffect(() => {
    const track = trackRef.current;
    if (!track || displayList.length === 0) return;

    const cards = gsap.utils.toArray<HTMLElement>('.snap-card', track);
    if (cards.length === 0) return;

    const updateCards = (activeIndex: number) => {
      cards.forEach((card, idx) => {
        let diff = idx - activeIndex;
        if (diff > cards.length / 2) diff -= cards.length;
        if (diff < -cards.length / 2) diff += cards.length;

        const xPos = diff * 300;
        const scale = diff === 0 ? 1.12 : Math.max(0.72, 1 - Math.abs(diff) * 0.14);
        const opacity = diff === 0 ? 1 : Math.max(0.35, 1 - Math.abs(diff) * 0.28);
        const zIndex = 10 - Math.abs(diff);

        gsap.to(card, {
          x: xPos,
          scale: scale,
          opacity: opacity,
          zIndex: zIndex,
          rotationY: diff * -10,
          duration: 0.65,
          ease: 'power3.out',
        });
      });
    };

    updateCards(currentIndex);

    let drag = Draggable.create(track, {
      type: 'x',
      inertia: true,
      bounds: { minX: -(cards.length - 1) * 300, maxX: 0 },
      onDragEnd() {
        const moveIndex = Math.round(-this.x / 300);
        const clamped = Math.max(0, Math.min(cards.length - 1, moveIndex));
        setCurrentIndex(clamped);
        updateCards(clamped);
      },
    })[0];

    return () => {
      drag.kill();
    };
  }, [currentIndex, displayList]);

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : displayList.length - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev < displayList.length - 1 ? prev + 1 : 0));
  };

  if (displayList.length === 0) return null;

  return (
    <section className="py-24 bg-surface-container-low border-y border-outline-variant overflow-hidden relative">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 mb-12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="font-label text-xs font-bold uppercase tracking-widest text-secondary inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>CodePen Inspired GSAP Carousel</span>
          </span>
          <h2 className="font-headline text-[30px] leading-[36px] lg:text-[44px] lg:leading-[52px] font-semibold text-on-surface mt-1">
            Infinite Draggable &amp; Snapping Card Deck
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous card"
            className="w-12 h-12 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface hover:border-primary hover:bg-primary hover:text-on-primary transition-colors inline-flex items-center justify-center cursor-pointer shadow-sm"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next card"
            className="w-12 h-12 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface hover:border-primary hover:bg-primary hover:text-on-primary transition-colors inline-flex items-center justify-center cursor-pointer shadow-sm"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div ref={containerRef} className="relative w-full h-[580px] sm:h-[620px] flex items-center justify-center overflow-hidden">
        <div ref={trackRef} className="absolute flex items-center justify-center cursor-grab active:cursor-grabbing will-change-transform">
          {displayList.map((product, idx) => {
            const isActive = idx === currentIndex;
            return (
              <div
                key={product.id}
                onClick={() => setCurrentIndex(idx)}
                className={`snap-card absolute w-[280px] sm:w-[320px] bg-surface-container-lowest border rounded-2xl overflow-hidden shadow-2xl flex flex-col transition-shadow duration-300 cursor-pointer ${
                  isActive ? 'border-primary ring-2 ring-primary/40 shadow-2xl' : 'border-outline-variant'
                }`}
              >
                <div className="relative aspect-[3/4] bg-surface-container overflow-hidden">
                  <ResilientImage
                    src={product.image}
                    alt={product.name}
                    className="w-full h-full object-cover object-top transition-transform duration-500 hover:scale-105"
                  />
                  {product.discount && (
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-sm bg-secondary-container text-on-secondary-container font-label text-[11px] font-bold uppercase tracking-wider">
                      {product.discount}
                    </span>
                  )}
                </div>

                <div className="p-5 flex flex-col gap-2 bg-surface-container-lowest">
                  <span className="font-label text-[11px] font-bold uppercase tracking-wider text-secondary">
                    {product.category}
                  </span>
                  <h3 className="font-headline text-lg font-semibold text-on-surface line-clamp-1">
                    {product.name}
                  </h3>
                  <div className="pt-2 border-t border-outline-variant flex items-center justify-between">
                    <span className="font-title text-base font-bold text-primary tabular-nums">
                      {formatPKR(product.price)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectProduct(product);
                        }}
                        aria-label="Quick view"
                        className="w-9 h-9 rounded-full bg-surface-container-low border border-outline-variant inline-flex items-center justify-center text-on-surface hover:border-primary hover:text-primary transition-colors cursor-pointer"
                      >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAddToCart(product);
                        }}
                        aria-label="Add to bag"
                        className="w-9 h-9 rounded-full bg-primary text-on-primary inline-flex items-center justify-center hover:bg-primary-container transition-colors cursor-pointer"
                      >
                        <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
