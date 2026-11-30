import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { CategoryItem } from '../data/catalog';
import { prefersReducedMotion } from '../lib/gsapAnimations';
import { ResilientImage } from './ResilientImage';

interface StackedCategorySliderProps {
  categories: CategoryItem[];
  activeCategory: string | null;
  onSelectCategory: (cat: CategoryItem) => void;
}

export function StackedCategorySlider({
  categories,
  activeCategory,
  onSelectCategory,
}: StackedCategorySliderProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const stackContainerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const isAnimatingRef = useRef(false);

  // Sync stack front card whenever external activeCategory changes
  useEffect(() => {
    if (!activeCategory || categories.length === 0) return;
    const matchIdx = categories.findIndex((c) => c.wardrobeGroup === activeCategory);
    if (matchIdx !== -1 && matchIdx !== activeIndex) {
      setActiveIndex(matchIdx);
    }
  }, [activeCategory, categories]);

  // Clamp activeIndex if categories length changes from Admin
  useEffect(() => {
    if (categories.length > 0 && activeIndex >= categories.length) {
      setActiveIndex(0);
    }
  }, [categories.length, activeIndex]);

  const count = categories.length;
  const offset = 22; // Vertical depth step matching CodePen stacked card geometry

  useLayoutEffect(() => {
    const container = stackContainerRef.current;
    if (!container || count === 0) return;

    const reduced = prefersReducedMotion();
    const ctx = gsap.context(() => {
      categories.forEach((cat, idx) => {
        const el = cardRefs.current[cat.id];
        if (!el) return;

        // Relative depth from front card (0 = front, 1 = second, ..., count-1 = back)
        const depth = (idx - activeIndex + count) % count;
        const visibleDepth = Math.min(depth, 4);
        const isHiddenBack = depth >= 5;

        const targetY = -visibleDepth * offset;
        const targetScale = 1 - visibleDepth * 0.055;
        const targetOpacity = isHiddenBack ? 0 : Math.max(0.32, 1 - visibleDepth * 0.16);
        const targetZ = count - depth;

        if (reduced) {
          gsap.set(el, {
            y: targetY,
            scale: targetScale,
            opacity: targetOpacity,
            rotateX: 0,
            zIndex: targetZ,
          });
        } else {
          gsap.to(el, {
            y: targetY,
            scale: targetScale,
            opacity: targetOpacity,
            rotateX: 0,
            zIndex: targetZ,
            duration: 0.52,
            ease: 'power3.out',
            overwrite: 'auto',
          });
        }
      });
    }, container);

    return () => ctx.revert();
  }, [activeIndex, categories, count]);

  if (count === 0) return null;

  const currentCat = categories[activeIndex % count];

  const moveCard = (direction: 'next' | 'prev') => {
    if (count <= 1 || isAnimatingRef.current) return;

    const reduced = prefersReducedMotion();
    const nextIdx =
      direction === 'next'
        ? (activeIndex + 1) % count
        : (activeIndex - 1 + count) % count;

    if (reduced) {
      setActiveIndex(nextIdx);
      return;
    }

    const frontCat = categories[activeIndex % count];
    const frontEl = cardRefs.current[frontCat.id];

    if (direction === 'next' && frontEl) {
      isAnimatingRef.current = true;
      gsap.to(frontEl, {
        y: 52,
        scale: 0.94,
        opacity: 0,
        rotateX: -6,
        duration: 0.24,
        ease: 'power2.in',
        onComplete: () => {
          setActiveIndex(nextIdx);
          setTimeout(() => {
            isAnimatingRef.current = false;
          }, 260);
        },
      });
    } else {
      isAnimatingRef.current = true;
      setActiveIndex(nextIdx);
      setTimeout(() => {
        isAnimatingRef.current = false;
      }, 320);
    }
  };

  return (
    <div className="flex flex-col items-center lg:items-start w-full">
      {/* Stacked 3D Perspective Stage */}
      <div
        ref={stackContainerRef}
        className="relative w-full max-w-[340px] sm:max-w-[360px] pt-24 pb-4 mx-auto lg:mx-0 select-none"
        style={{ perspective: '900px' }}
      >
        <div className="relative w-full aspect-[3/4]">
          {categories.map((cat, idx) => {
            const depth = (idx - activeIndex + count) % count;
            const isFront = depth === 0;
            return (
              <div
                key={cat.id}
                ref={(el) => {
                  cardRefs.current[cat.id] = el;
                }}
                onClick={() => (isFront ? moveCard('next') : setActiveIndex(idx))}
                role="button"
                tabIndex={isFront ? 0 : -1}
                aria-label={`${cat.name} — Click to cycle stacked category cards`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    moveCard('next');
                  }
                }}
                style={{ transformOrigin: 'center bottom' }}
                className={`absolute inset-0 rounded border overflow-hidden bg-surface-container-lowest transition-shadow cursor-pointer ${
                  isFront
                    ? 'border-primary/40 shadow-xl'
                    : 'border-outline-variant shadow-md'
                }`}
              >
                <ResilientImage
                  src={cat.image}
                  alt={cat.name}
                  className="w-full h-full object-cover object-top pointer-events-none"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent pointer-events-none" />
                <div className="absolute inset-x-0 bottom-0 p-5 text-white flex flex-col gap-1 pointer-events-none">
                  <span className="font-label text-[11px] font-bold uppercase tracking-widest text-white/80 tabular-nums">
                    {String(idx + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
                  </span>
                  <h3 className="font-headline text-2xl font-semibold leading-tight text-white">
                    {cat.name}
                  </h3>
                  <p className="font-body text-xs text-white/85 line-clamp-2 leading-relaxed">
                    {cat.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Controls & Direct Category Action */}
      <div className="w-full max-w-[340px] sm:max-w-[360px] mx-auto lg:mx-0 flex flex-col gap-3 pt-2">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => moveCard('prev')}
              aria-label="Previous category card"
              className="w-10 h-10 rounded border border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary hover:text-primary inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => moveCard('next')}
              aria-label="Next category card"
              className="w-10 h-10 rounded border border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary hover:text-primary inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <span className="font-body text-xs text-on-surface-variant tabular-nums">
            Click card to cycle · {String((activeIndex % count) + 1).padStart(2, '0')} /{' '}
            {String(count).padStart(2, '0')}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onSelectCategory(currentCat)}
          className="w-full py-2.5 px-4 rounded bg-primary text-on-primary font-label text-xs font-bold uppercase tracking-wider hover:bg-primary-container transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <span>Shop {currentCat.name}</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
