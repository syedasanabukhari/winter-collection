import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Menu, X, ShoppingBag, Home, Compass, Package, PhoneCall } from 'lucide-react';

interface DynamicIslandMenuProps {
  onNavigateSection: (sectionId: string) => void;
  onOpenCart: () => void;
  cartCount: number;
}

export function DynamicIslandMenu({ onNavigateSection, onOpenCart, cartCount }: DynamicIslandMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const islandRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    const island = islandRef.current;
    const content = contentRef.current;
    if (!island || !content) return;

    const tl = gsap.timeline({ paused: true });
    tlRef.current = tl;

    tl.to(island, {
      width: 'min(90vw, 420px)',
      height: '320px',
      borderRadius: '24px',
      backgroundColor: '#321910',
      borderColor: '#C6A378',
      boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
      duration: 0.6,
      ease: 'back.out(1.4)',
    })
    .fromTo(
      content.children,
      { opacity: 0, y: 15 },
      { opacity: 1, y: 0, duration: 0.4, stagger: 0.08, ease: 'power2.out' },
      '-=0.3'
    );

    return () => {
      tl.kill();
    };
  }, []);

  const handleToggle = () => {
    const tl = tlRef.current;
    if (!tl) return;

    if (!isOpen) {
      setIsOpen(true);
      tl.play();
    } else {
      tl.reverse();
      window.setTimeout(() => {
        setIsOpen(false);
      }, 500);
    }
  };

  const handleItemClick = (sectionId: string) => {
    const tl = tlRef.current;
    if (tl) tl.reverse();
    setIsOpen(false);
    onNavigateSection(sectionId);
  };

  return (
    <div className="fixed bottom-6 left-6 z-50 flex flex-col items-start pointer-events-auto">
      <div
        ref={islandRef}
        className="relative overflow-hidden bg-[#321910]/95 backdrop-blur-md border border-[#C6A378]/40 text-white rounded-full flex items-center justify-center transition-colors shadow-2xl"
        style={{ width: '56px', height: '56px' }}
      >
        <button
          type="button"
          onClick={handleToggle}
          aria-label={isOpen ? 'Close menu' : 'Open dynamic navigation menu'}
          className={`absolute w-11 h-11 rounded-full bg-[#C6A378] text-[#321910] inline-flex items-center justify-center hover:bg-white transition-all cursor-pointer z-20 shadow-md ${
            isOpen ? 'top-4 right-4' : 'top-1.5 left-1.5'
          }`}
        >
          {isOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>

        <div
          ref={contentRef}
          className={`absolute inset-0 p-6 flex flex-col justify-between transition-opacity duration-300 ${
            isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        >
          <div className="flex items-center gap-2.5 pr-14">
            <span className="w-8 h-8 rounded-full bg-[#C6A378] text-[#321910] inline-flex items-center justify-center font-bold text-xs">
              ZP
            </span>
            <div>
              <h3 className="font-serif text-base font-semibold text-white">Zari &amp; Pashm Atelier</h3>
              <p className="text-[10px] text-[#C6A378] uppercase tracking-widest font-sans">Dynamic Navigation</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 my-2">
            <button
              type="button"
              onClick={() => handleItemClick('home')}
              className="flex items-center gap-2 p-2.5 rounded-lg bg-white/5 hover:bg-white/15 text-left text-xs font-sans font-bold uppercase tracking-wider text-white transition-colors cursor-pointer"
            >
              <Home className="h-4 w-4 text-[#C6A378]" aria-hidden="true" />
              <span>Home</span>
            </button>
            <button
              type="button"
              onClick={() => handleItemClick('shawl-collection')}
              className="flex items-center gap-2 p-2.5 rounded-lg bg-white/5 hover:bg-white/15 text-left text-xs font-sans font-bold uppercase tracking-wider text-white transition-colors cursor-pointer"
            >
              <Compass className="h-4 w-4 text-[#C6A378]" aria-hidden="true" />
              <span>Shawls</span>
            </button>
            <button
              type="button"
              onClick={() => handleItemClick('products')}
              className="flex items-center gap-2 p-2.5 rounded-lg bg-white/5 hover:bg-white/15 text-left text-xs font-sans font-bold uppercase tracking-wider text-white transition-colors cursor-pointer"
            >
              <Package className="h-4 w-4 text-[#C6A378]" aria-hidden="true" />
              <span>Catalog</span>
            </button>
            <button
              type="button"
              onClick={() => handleItemClick('footer')}
              className="flex items-center gap-2 p-2.5 rounded-lg bg-white/5 hover:bg-white/15 text-left text-xs font-sans font-bold uppercase tracking-wider text-white transition-colors cursor-pointer"
            >
              <PhoneCall className="h-4 w-4 text-[#C6A378]" aria-hidden="true" />
              <span>Contact</span>
            </button>
          </div>

          <div className="pt-2 border-t border-white/15 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                if (tlRef.current) tlRef.current.reverse();
                setIsOpen(false);
                onOpenCart();
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-[#C6A378] text-[#321910] text-xs font-sans font-bold uppercase tracking-wider hover:bg-white transition-colors cursor-pointer"
            >
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bag ({cartCount})</span>
            </button>
            <span className="text-[10px] text-white/60 font-sans tracking-widest uppercase">GSAP easeReverse</span>
          </div>
        </div>
      </div>
    </div>
  );
}
