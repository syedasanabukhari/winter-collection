import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Observer } from 'gsap/Observer';
import { X, ChevronDown, ArrowRight } from 'lucide-react';
import { IMAGES } from '../data/catalog';

gsap.registerPlugin(Observer);

interface CinematicScrollShowcaseProps {
  onClose: () => void;
  onExploreCatalog: () => void;
}

export function CinematicScrollShowcase({ onClose, onExploreCatalog }: CinematicScrollShowcaseProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);

  const sectionsData = [
    {
      eyebrow: 'Winter ’26 Collection',
      title: 'Zari & Pashm Luxury Atelier',
      subtitle: 'Immerse in handcrafted Ladakhi Pashmina, Sozni needlework, and heirloom winter warmth.',
      bg: IMAGES.heroDraped,
      cta: 'Explore All Collections',
    },
    {
      eyebrow: 'Signature Heritage',
      title: 'Heirloom Kani & Sozni Weaves',
      subtitle: '14 weeks of artisanal loom work preserving Kashmiri shawl heritage in cream, beige, and espresso.',
      bg: IMAGES.shawlBannerWide,
      cta: 'View Shawl Traditions',
    },
    {
      eyebrow: 'Macro Texture & Craft',
      title: 'Pure Cashmere & Merino Wool',
      subtitle: 'Cloud-soft drape, immaculate border embroidery, and timeless luxury for the winter season.',
      bg: IMAGES.shawlMacroEmbroidery,
      cta: 'Shop Best Sellers',
    },
    {
      eyebrow: 'Editorial Lookbook',
      title: 'Courtyards & Northern Retreats',
      subtitle: 'Sophisticated cold-weather layering designed for elegance across Lahore and beyond.',
      bg: 'https://images.unsplash.com/photo-1548624313-0396c75e4b1a?auto=format&fit=crop&w=1800&q=80',
      cta: 'View Gallery Looks',
    },
    {
      eyebrow: 'Atelier Concierge',
      title: 'Complimentary Nationwide COD',
      subtitle: 'Order with absolute confidence with door-to-door Cash on Delivery across Pakistan.',
      bg: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=1800&q=80',
      cta: 'Shop Winter Outfits',
    },
  ];

  useEffect(() => {
    const ctx = gsap.context(() => {
      const sections = gsap.utils.toArray<HTMLElement>('.cinematic-section');
      const images = gsap.utils.toArray<HTMLElement>('.cinematic-bg');
      const outerWrappers = gsap.utils.toArray<HTMLElement>('.cinematic-outer');
      const innerWrappers = gsap.utils.toArray<HTMLElement>('.cinematic-inner');
      const wrap = gsap.utils.wrap(0, sections.length);

      let currentIndex = 0;
      let animating = false;

      // Initial setup
      gsap.set(outerWrappers, { yPercent: 100 });
      gsap.set(innerWrappers, { yPercent: -100 });
      gsap.set(sections[0], { autoAlpha: 1, className: 'cinematic-section active' });
      gsap.set(outerWrappers[0], { yPercent: 0 });
      gsap.set(innerWrappers[0], { yPercent: 0 });

      function gotoSection(index: number, direction: number) {
        if (animating) return;
        animating = true;
        index = wrap(index);
        setCurrentIdx(index);

        let fromTop = direction === -1,
          dFactor = fromTop ? -1 : 1,
          tl = gsap.timeline({
            defaults: { duration: 1.25, ease: 'power1.inOut' },
            onComplete: () => {
              animating = false;
            },
          });

        if (currentIndex >= 0) {
          gsap.set(sections[currentIndex], { zIndex: 0, className: 'cinematic-section' });
          tl.to(images[currentIndex], { yPercent: -15 * dFactor }).set(sections[currentIndex], {
            autoAlpha: 0,
          });
        }

        gsap.set(sections[index], { autoAlpha: 1, zIndex: 1, className: 'cinematic-section active' });
        tl.fromTo(
          [outerWrappers[index], innerWrappers[index]],
          { yPercent: (i: number) => (i ? -100 * dFactor : 100 * dFactor) },
          { yPercent: 0 },
          0,
        ).fromTo(images[index], { yPercent: 15 * dFactor }, { yPercent: 0 }, 0);

        currentIndex = index;
      }

      const observer = Observer.create({
        type: 'wheel,touch,pointer',
        wheelSpeed: -1,
        onDown: () => {
          if (!animating) gotoSection(currentIndex + 1, 1);
        },
        onUp: () => {
          if (!animating) gotoSection(currentIndex - 1, -1);
        },
        tolerance: 10,
        preventDefault: true,
      });

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'ArrowDown' || e.key === 'PageDown') {
          if (!animating) gotoSection(currentIndex + 1, 1);
        } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
          if (!animating) gotoSection(currentIndex - 1, -1);
        } else if (e.key === 'Escape') {
          onClose();
        }
      };
      window.addEventListener('keydown', handleKeyDown);

      return () => {
        observer.kill();
        window.removeEventListener('keydown', handleKeyDown);
      };
    }, containerRef);

    return () => ctx.revert();
  }, [onClose]);

  return (
    <div ref={containerRef} className="cinematic-root">
      {/* Top Header Navigation inside Cinematic View */}
      <header className="absolute top-0 left-0 right-0 z-50 px-6 lg:px-12 py-6 flex items-center justify-between pointer-events-auto">
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-full bg-[#EFE3D6] text-[#321910] inline-flex items-center justify-center font-bold">
            ZP
          </span>
          <span className="font-serif text-xl font-semibold tracking-tight">Zari &amp; Pashm</span>
        </div>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onExploreCatalog}
            className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded bg-white text-[#321910] font-sans text-xs font-bold uppercase tracking-wider hover:bg-[#EFE3D6] transition-colors cursor-pointer"
          >
            <span>Explore Catalog</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-black/50 backdrop-blur border border-white/20 text-white font-sans text-xs font-bold uppercase tracking-wider hover:bg-black/70 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Exit Cinematic View</span>
          </button>
        </div>
      </header>

      {/* Side Dot Navigation */}
      <nav className="absolute right-6 top-1/2 -translate-y-1/2 z-50 hidden md:flex flex-col gap-3 pointer-events-auto">
        {sectionsData.map((_, idx) => (
          <button
            key={idx}
            type="button"
            aria-label={`Go to section ${idx + 1}`}
            className={`w-3 h-3 rounded-full transition-all cursor-pointer ${
              currentIdx === idx ? 'bg-white scale-125 ring-2 ring-white/50' : 'bg-white/40 hover:bg-white/70'
            }`}
          />
        ))}
      </nav>

      {/* Sections */}
      {sectionsData.map((sec, idx) => (
        <section key={idx} className="cinematic-section absolute inset-0 w-full h-full">
          <div className="cinematic-outer w-full h-full overflow-hidden">
            <div className="cinematic-inner w-full h-full overflow-hidden relative">
              <div
                className="cinematic-bg absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: `url(${sec.bg})` }}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/50 to-black/30" />
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 lg:p-12 text-center max-w-4xl mx-auto">
                  <span className="font-sans text-xs font-bold uppercase tracking-[0.2em] text-[#C6A378] mb-3 animate-fade-up">
                    {sec.eyebrow}
                  </span>
                  <h2 className="section-heading font-serif text-3xl sm:text-5xl lg:text-7xl font-semibold text-white mb-4 text-balance">
                    {sec.title}
                  </h2>
                  <p className="font-sans text-sm sm:text-base text-white/90 max-w-xl mx-auto mb-8 font-light leading-relaxed">
                    {sec.subtitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onExploreCatalog();
                    }}
                    className="inline-flex items-center gap-2 px-8 py-3.5 rounded bg-white text-[#321910] font-sans text-xs font-bold uppercase tracking-wider hover:bg-[#EFE3D6] transition-colors cursor-pointer shadow-2xl"
                  >
                    <span>{sec.cta}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      ))}

      {/* Bottom Scroll Hint */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-1 opacity-75 pointer-events-none">
        <span className="font-sans text-[10px] font-bold uppercase tracking-widest text-white/80">Scroll to Explore</span>
        <ChevronDown className="h-4 w-4 text-white animate-bounce" aria-hidden="true" />
      </div>
    </div>
  );
}
