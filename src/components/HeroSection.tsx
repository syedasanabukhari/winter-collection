import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { ArrowRight } from 'lucide-react';
import { IMAGES } from '../data/catalog';
import { useStore } from '../lib/storeContext';
import { animateStaggerReveal, prefersReducedMotion } from '../lib/gsapAnimations';
import { ResilientImage } from './ResilientImage';
import { ErrorBoundary } from './ErrorBoundary';
import { WinterHeroCanvas } from './three/WinterHeroCanvas';

gsap.registerPlugin(SplitText);

interface HeroSectionProps {
  onShopNow: () => void;
  onViewBestSellers: () => void;
  onOpenCinematicScroll?: () => void;
}

export function HeroSection({ onShopNow, onViewBestSellers, onOpenCinematicScroll }: HeroSectionProps) {
  const { settings } = useStore();
  const contentRef = useRef<HTMLDivElement | null>(null);
  const headlineRef = useRef<HTMLHeadingElement | null>(null);
  const subtitleRef = useRef<HTMLParagraphElement | null>(null);

  useEffect(() => {
    const container = contentRef.current;
    const headlineEl = headlineRef.current;
    const subtitleEl = subtitleRef.current;
    if (!container || !headlineEl) return;

    const ctaCtx = animateStaggerReveal(container, '.hero-gsap-item', {
      y: 20,
      duration: 0.6,
      stagger: 0.08,
    });

    if (prefersReducedMotion()) {
      return () => ctaCtx?.revert();
    }

    let cancelled = false;
    let headlineSplit: SplitText | null = null;
    let subtitleSplit: SplitText | null = null;
    let splitCtx: gsap.Context | null = null;

    const runSplitAnimation = () => {
      if (cancelled || !headlineRef.current) return;

      splitCtx = gsap.context(() => {
        gsap.set(headlineEl, { opacity: 1 });
        headlineSplit = SplitText.create(headlineEl, {
          type: 'chars, words',
          charsClass: 'char',
          aria: 'auto',
        });

        gsap.from(headlineSplit.chars, {
          y: 36,
          opacity: 0,
          rotateX: -35,
          transformOrigin: '50% 100%',
          duration: 0.72,
          stagger: 0.03,
          ease: 'power3.out',
          onComplete: () => {
            headlineSplit?.revert();
            headlineSplit = null;
          },
        });

        if (subtitleEl) {
          gsap.set(subtitleEl, { opacity: 1 });
          subtitleSplit = SplitText.create(subtitleEl, {
            type: 'words',
            aria: 'auto',
          });

          gsap.from(subtitleSplit.words, {
            y: 16,
            opacity: 0,
            duration: 0.55,
            stagger: 0.025,
            delay: 0.25,
            ease: 'power2.out',
            onComplete: () => {
              subtitleSplit?.revert();
              subtitleSplit = null;
            },
          });
        }
      }, container);
    };

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(runSplitAnimation);
    } else {
      runSplitAnimation();
    }

    return () => {
      cancelled = true;
      headlineSplit?.revert();
      subtitleSplit?.revert();
      splitCtx?.revert();
      ctaCtx?.revert();
    };
  }, [settings.heroTitle, settings.heroSubtitle]);

  return (
    <section
      id="home"
      className="relative w-full min-h-[640px] lg:min-h-[760px] flex items-center overflow-hidden bg-primary"
    >
      <ResilientImage
        src={IMAGES.heroDraped}
        alt="Model wearing an ivory winter outfit with an intricately embroidered chocolate-brown Pashmina shawl draped over her shoulders"
        className="absolute inset-0 w-full h-full object-cover object-top"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-scrim/85 via-scrim/65 to-scrim/20" />

      {/* Three.js Subtle Winter Snowfall & Crystalline Glow Overlay */}
      <div className="absolute inset-0 z-[1] pointer-events-none">
        <ErrorBoundary fallback={null}>
          <WinterHeroCanvas className="w-full h-full" />
        </ErrorBoundary>
      </div>

      <div ref={contentRef} className="relative z-10 max-w-7xl mx-auto w-full px-6 lg:px-8 py-16">
        <div className="max-w-xl flex flex-col gap-4" style={{ perspective: '700px' }}>
          <span className="hero-gsap-item font-label text-xs font-bold uppercase tracking-widest text-on-primary">
            {settings.heroEyebrow}
          </span>
          <h1
            ref={headlineRef}
            className="font-display text-[36px] leading-[42px] lg:text-[64px] lg:leading-[70px] tracking-[-0.5px] lg:tracking-[-1px] font-medium text-on-primary text-balance"
          >
            {settings.heroTitle}
          </h1>
          <p
            ref={subtitleRef}
            className="font-body text-base leading-[26px] text-on-primary/95 text-pretty max-w-md"
          >
            {settings.heroSubtitle}
          </p>
          <div className="hero-gsap-item pt-2 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onShopNow}
              className="inline-flex items-center justify-center gap-2 bg-surface-container-lowest text-primary px-8 py-3.5 rounded font-label text-sm font-bold uppercase tracking-wider transition-colors hover:bg-secondary-container whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Shop Now</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onViewBestSellers}
              className="inline-flex items-center justify-center gap-2 bg-scrim/40 border border-on-primary text-on-primary px-8 py-3.5 rounded font-label text-sm font-bold uppercase tracking-wider transition-colors hover:bg-scrim/60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>View Best Sellers</span>
            </button>
            {onOpenCinematicScroll && (
              <button
                type="button"
                onClick={onOpenCinematicScroll}
                className="inline-flex items-center justify-center gap-2 bg-secondary text-on-secondary px-6 py-3.5 rounded font-label text-sm font-bold uppercase tracking-wider transition-colors hover:bg-secondary/90 whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
              >
                <span>🎬 Cinematic Scroll View</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
