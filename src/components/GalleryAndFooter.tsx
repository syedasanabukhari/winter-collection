import { useState } from 'react';
import { Camera, Lock, MessageCircle } from 'lucide-react';
import { GALLERY_LOOKS, Product } from '../data/catalog';
import { useStore } from '../lib/storeContext';
import { ResilientImage } from './ResilientImage';

export type ClientCareTopic = 'about' | 'shipping' | 'privacy' | 'contact';

interface GalleryAndFooterProps {
  onSelectProduct: (product: Product) => void;
  onOpenClientCare: (topic: ClientCareTopic) => void;
  onNavigateSection: (sectionId: string) => void;
  onNavigateAdmin: () => void;
}

export function GalleryAndFooter({
  onSelectProduct,
  onOpenClientCare,
  onNavigateSection,
  onNavigateAdmin,
}: GalleryAndFooterProps) {
  const { settings, activeStoreProducts } = useStore();
  const [activeLookIndex, setActiveLookIndex] = useState(0);
  const currentLook = GALLERY_LOOKS[activeLookIndex] ?? GALLERY_LOOKS[0];
  const featuredProduct =
    activeStoreProducts.find((p) => p.id === currentLook.featuredProductId) ??
    activeStoreProducts[0];

  const whatsappDigits = (settings.whatsappNumber || '').replace(/\D/g, '') || '923001234567';

  return (
    <>
      {/* 5. WINTER FASHION GALLERY */}
      <section id="gallery" className="py-16 bg-surface">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-col gap-8">
          <div className="text-center max-w-2xl mx-auto flex flex-col gap-2">
            <span className="font-label text-xs font-bold uppercase tracking-widest text-secondary">
              Editorial Lookbook
            </span>
            <h2 className="font-headline text-[26px] leading-[32px] lg:text-[36px] lg:leading-[44px] font-semibold text-on-surface">
              Winter Fashion Gallery
            </h2>
            <p className="font-body text-sm leading-[22px] text-on-surface-variant">
              Draping ideas from Lahore courtyards to northern winter retreats—pair our heirloom shawls over tailored coats and pure khaddar suits.
            </p>
          </div>

          <div className="relative rounded overflow-hidden border border-outline-variant min-h-[420px] group">
            <ResilientImage
              src={currentLook.image}
              alt={currentLook.title}
              className="w-full h-[460px] object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-scrim/90 via-scrim/55 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6 lg:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="font-label text-[11px] font-bold uppercase tracking-wider text-on-primary">
                  {currentLook.noteNumber}
                </span>
                <h3 className="font-headline text-[28px] leading-[34px] font-semibold text-on-primary">
                  {currentLook.title}
                </h3>
                <p className="font-body text-sm text-on-primary/90 mt-1">
                  {currentLook.caption}
                </p>
              </div>
              {featuredProduct && (
                <button
                  type="button"
                  onClick={() => onSelectProduct(featuredProduct)}
                  className="bg-surface-container-lowest text-primary px-5 py-2.5 rounded font-label text-xs font-bold uppercase tracking-wider hover:bg-secondary-container transition-colors shrink-0 whitespace-nowrap cursor-pointer"
                >
                  Shop Featured Piece
                </button>
              )}
            </div>
          </div>

          {/* Look Switcher */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {GALLERY_LOOKS.map((look, index) => {
              const isSelected = index === activeLookIndex;
              return (
                <button
                  key={look.id}
                  type="button"
                  onClick={() => setActiveLookIndex(index)}
                  className={`text-left p-4 rounded border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-surface-container-lowest border-primary'
                      : 'bg-surface-container-low border-outline-variant hover:border-primary'
                  }`}
                >
                  <span className="font-label text-[11px] font-bold uppercase tracking-wider text-secondary">
                    {look.noteNumber}
                  </span>
                  <p className="font-title text-sm font-bold text-on-surface mt-0.5">
                    {look.title}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer
        id="footer"
        className="bg-primary text-on-primary border-t border-primary-container"
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-16 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 flex flex-col gap-4">
            <span className="font-headline text-[36px] leading-[44px] font-semibold text-on-primary">
              {settings.storeName}
            </span>
            <p className="font-body text-sm leading-[22px] text-on-primary-container max-w-md text-pretty">
              {settings.storeDescription}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={`https://wa.me/${whatsappDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded border border-on-primary/30 text-on-primary hover:bg-primary-container transition-colors whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span className="font-label text-xs font-bold uppercase tracking-wider">
                  WhatsApp Atelier
                </span>
              </a>
              <button
                type="button"
                onClick={() => onNavigateSection('gallery')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded border border-on-primary/30 text-on-primary hover:bg-primary-container transition-colors whitespace-nowrap cursor-pointer"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span className="font-label text-xs font-bold uppercase tracking-wider">
                  Lookbook
                </span>
              </button>
              <button
                type="button"
                onClick={onNavigateAdmin}
                className="inline-flex items-center gap-2 px-4 py-2 rounded border border-on-primary/30 text-on-primary hover:bg-primary-container transition-colors whitespace-nowrap cursor-pointer"
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="font-label text-xs font-bold uppercase tracking-wider">
                  Admin Portal
                </span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="font-label text-xs font-bold uppercase tracking-widest text-secondary-container mb-1">
              Atelier
            </h3>
            <button
              type="button"
              onClick={() => onOpenClientCare('about')}
              className="text-left font-body text-sm text-on-primary-container hover:text-on-primary transition-colors cursor-pointer"
            >
              About Us
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('products')}
              className="text-left font-body text-sm text-on-primary-container hover:text-on-primary transition-colors cursor-pointer"
            >
              Winter Collection
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('gallery')}
              className="text-left font-body text-sm text-on-primary-container hover:text-on-primary transition-colors cursor-pointer"
            >
              Fashion Gallery
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="font-label text-xs font-bold uppercase tracking-widest text-secondary-container mb-1">
              Client Care
            </h3>
            <button
              type="button"
              onClick={() => onOpenClientCare('contact')}
              className="text-left font-body text-sm text-on-primary-container hover:text-on-primary transition-colors cursor-pointer"
            >
              Contact Us
            </button>
            <button
              type="button"
              onClick={() => onOpenClientCare('shipping')}
              className="text-left font-body text-sm text-on-primary-container hover:text-on-primary transition-colors cursor-pointer"
            >
              Shipping &amp; Returns
            </button>
            <button
              type="button"
              onClick={() => onOpenClientCare('privacy')}
              className="text-left font-body text-sm text-on-primary-container hover:text-on-primary transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
          </div>
        </div>
        <div className="border-t border-primary-container py-4 px-6 text-center">
          <p className="font-body text-xs text-on-primary-container">
            © 2026 {settings.storeName} · {settings.contactPhone} · {settings.contactEmail}
          </p>
        </div>
      </footer>
    </>
  );
}
