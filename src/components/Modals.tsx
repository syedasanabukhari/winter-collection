import { useEffect, useState } from 'react';
import { ArrowRight, Box, Check, Heart, Image as ImageIcon, ShieldCheck, Star, Truck, X } from 'lucide-react';
import {
  Product,
  SHAWL_TYPES,
  ShawlTypeInfo,
  formatPKR,
} from '../data/catalog';
import { useStore } from '../lib/storeContext';
import { ResilientImage } from './ResilientImage';
import { ClientCareTopic } from './GalleryAndFooter';
import { ShawlWeavePreview3D } from './three/ShawlWeavePreview3D';

interface ProductDetailModalProps {
  product: Product | null;
  isWished: boolean;
  onClose: () => void;
  onToggleWishlist: (id: string) => void;
  onAddToCart: (product: Product, selectedSize: string) => void;
}

export function ProductDetailModal({
  product,
  isWished,
  onClose,
  onToggleWishlist,
  onAddToCart,
}: ProductDetailModalProps) {
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [viewMode, setViewMode] = useState<'photo' | '3d'>('photo');
  const [activeImage, setActiveImage] = useState<string>('');

  useEffect(() => {
    if (product) {
      setViewMode('photo');
      setActiveImage(product.image);
      const firstSize =
        Array.isArray(product.sizes) && product.sizes.length > 0 ? product.sizes[0] : 'Standard';
      setSelectedSize(firstSize);
    }
  }, [product]);

  if (!product) return null;

  const productSizes =
    Array.isArray(product.sizes) && product.sizes.length > 0 ? product.sizes : ['Standard'];
  const activeSize =
    selectedSize && productSizes.includes(selectedSize)
      ? selectedSize
      : productSizes[0];

  const galleryImages = Array.from(
    new Set(
      [
        product.image,
        ...(Array.isArray(product.images) ? product.images : []),
        ...(product.stylingImage ? [product.stylingImage] : []),
      ].filter(Boolean),
    ),
  );
  const displayedImg = activeImage && galleryImages.includes(activeImage) ? activeImage : product.image;
  const isOutOfStock = product.stock <= 0 || product.status === 'out_of_stock';

  const colorLower = (product.color || '').toLowerCase();
  const weaveColorHex = colorLower.includes('black')
    ? '#1C1715'
    : colorLower.includes('cream') || colorLower.includes('ivory')
      ? '#DFD3C3'
      : colorLower.includes('green') || colorLower.includes('emerald')
        ? '#243E36'
        : '#3E2217';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-surface-container-lowest border border-outline-variant rounded-lg shadow-2xl grid grid-cols-1 md:grid-cols-12"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-surface-container-lowest/95 border border-outline-variant inline-flex items-center justify-center text-on-surface hover:border-primary cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Gallery / Interactive 3D Left */}
        <div className="md:col-span-6 bg-surface-container relative min-h-[340px] md:min-h-[520px] flex flex-col">
          <div className="relative flex-1 min-h-[320px]">
            {viewMode === 'photo' ? (
              <ResilientImage
                src={displayedImg}
                alt={product.name}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div className="w-full h-full min-h-[340px] bg-surface-container-low">
                <ShawlWeavePreview3D colorHex={weaveColorHex} accentHex="#C6A378" />
              </div>
            )}

            <span
              className={`absolute top-4 left-4 px-2.5 py-1 rounded-sm font-label text-[11px] font-bold uppercase tracking-wider ${
                isOutOfStock
                  ? 'bg-error text-on-error'
                  : 'bg-secondary-container text-on-secondary-container'
              }`}
            >
              {isOutOfStock ? 'Out of Stock' : product.discount}
            </span>

            {/* Photo vs 3D Toggle */}
            <div className="absolute bottom-4 left-4 z-10 inline-flex bg-surface-container-lowest/95 border border-outline-variant rounded p-1 gap-1">
              <button
                type="button"
                onClick={() => setViewMode('photo')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-sm font-label text-[11px] font-bold uppercase cursor-pointer ${
                  viewMode === 'photo'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                <ImageIcon className="h-3 w-3" aria-hidden="true" />
                <span>Photo</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-sm font-label text-[11px] font-bold uppercase cursor-pointer ${
                  viewMode === '3d'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                <Box className="h-3 w-3" aria-hidden="true" />
                <span>3D Weave</span>
              </button>
            </div>
          </div>

          {viewMode === 'photo' && galleryImages.length > 1 && (
            <div className="p-3 bg-surface-container-low border-t border-outline-variant flex gap-2 overflow-x-auto">
              {galleryImages.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(imgUrl)}
                  aria-label={`View image ${idx + 1}`}
                  className={`w-14 h-16 rounded overflow-hidden border shrink-0 cursor-pointer ${
                    displayedImg === imgUrl ? 'border-primary ring-1 ring-primary' : 'border-outline-variant'
                  }`}
                >
                  <ResilientImage
                    src={imgUrl}
                    alt={`${product.name} thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover object-top"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Purchase Module Right */}
        <div className="md:col-span-6 p-6 lg:p-8 flex flex-col gap-4">
          <div>
            <span className="font-label text-xs font-bold uppercase tracking-widest text-secondary">
              {product.category} · {product.origin}
            </span>
            <h2
              id="pdp-title"
              className="font-headline text-[28px] leading-[34px] font-semibold text-on-surface mt-1 text-balance"
            >
              {product.name}
            </h2>
            <div className="flex items-center gap-1.5 mt-2 text-secondary">
              <Star className="h-4 w-4 fill-secondary text-secondary" aria-hidden="true" />
              <span className="font-body text-sm text-on-surface-variant tabular-nums">
                {product.rating} ({product.reviews} verified reviews)
              </span>
            </div>
          </div>

          <div className="flex items-baseline gap-3 py-2 border-y border-outline-variant">
            <span className="font-title text-2xl font-bold text-primary tabular-nums">
              {formatPKR(product.price)}
            </span>
            {product.originalPrice && (
              <span className="font-body text-sm text-on-surface-variant line-through tabular-nums">
                {formatPKR(product.originalPrice)}
              </span>
            )}
          </div>

          <p className="font-body text-sm leading-[22px] text-on-surface">
            {product.description}
          </p>
          <p className="font-body text-sm leading-[22px] text-on-surface-variant">
            {product.craftNote}
          </p>

          {(product.embroideryType || product.borderDesign) && (
            <div className="rounded bg-surface-container-low border border-outline-variant p-3 text-xs flex flex-col gap-1">
              {product.embroideryType && (
                <div>
                  <strong className="text-on-surface">Embroidery:</strong>{' '}
                  <span className="text-on-surface-variant">{product.embroideryType}</span>
                </div>
              )}
              {product.borderDesign && (
                <div>
                  <strong className="text-on-surface">Border Design:</strong>{' '}
                  <span className="text-on-surface-variant">{product.borderDesign}</span>
                </div>
              )}
            </div>
          )}

          {/* Size / Drape Selector */}
          <div className="flex flex-col gap-2">
            <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
              Select Size / Drape
            </span>
            <div className="flex flex-wrap gap-2">
              {productSizes.map((size) => {
                const isSelected = activeSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`px-3.5 py-2 rounded border font-label text-xs font-bold transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface-container-low text-on-surface border-outline-variant hover:border-primary'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={() => {
                onAddToCart(product, activeSize);
                onClose();
              }}
              className="flex-1 bg-primary text-on-primary py-3.5 px-6 rounded font-label text-sm font-bold uppercase tracking-wider hover:bg-primary-container transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isOutOfStock ? 'Currently Sold Out' : 'Add to Bag'}
            </button>
            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              aria-label="Toggle wishlist"
              className="w-12 h-12 rounded border border-outline-variant inline-flex items-center justify-center text-on-surface hover:border-primary cursor-pointer"
            >
              <Heart
                className={`h-5 w-5 ${isWished ? 'fill-primary text-primary' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>

          <div className="mt-auto pt-4 border-t border-outline-variant flex flex-col gap-2 text-xs text-on-surface-variant">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-secondary shrink-0" aria-hidden="true" />
              <span>Complimentary Cash on Delivery across Lahore, Islamabad, Karachi &amp; nationwide.</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-secondary shrink-0" aria-hidden="true" />
              <span>Dry clean only · Includes heirloom breathable cotton dust bag.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ShawlCollectionModalProps {
  open: boolean;
  onClose: () => void;
  onSelectShawlType: (shawlType: ShawlTypeInfo) => void;
}

export function ShawlCollectionModal({
  open,
  onClose,
  onSelectShawlType,
}: ShawlCollectionModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shawl-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-surface-container-lowest border border-outline-variant rounded-lg shadow-2xl p-6 lg:p-8 flex flex-col gap-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-outline-variant pb-4">
          <div>
            <span className="font-label text-xs font-bold uppercase tracking-widest text-secondary">
              Winter ’26 Heritage Archive
            </span>
            <h2
              id="shawl-modal-title"
              className="font-headline text-[28px] leading-[34px] lg:text-[36px] lg:leading-[44px] font-semibold text-on-surface"
            >
              All 6 Heirloom Shawl Traditions
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shawl collection explorer"
            className="w-9 h-9 rounded-full border border-outline-variant inline-flex items-center justify-center text-on-surface hover:border-primary cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {SHAWL_TYPES.map((item) => (
            <div
              key={item.id}
              className="bg-surface-container-low border border-outline-variant rounded overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] overflow-hidden bg-surface-container relative">
                <ResilientImage
                  src={item.image}
                  alt={item.title}
                  className="w-full h-full object-cover object-top"
                />
                <span className="absolute top-3 left-3 bg-surface-container-lowest/95 text-primary px-2 py-0.5 rounded-sm font-label text-[11px] font-bold uppercase">
                  {item.origin}
                </span>
              </div>
              <div className="p-4 flex flex-col gap-2 flex-1">
                <span className="font-label text-[11px] font-bold uppercase tracking-wider text-secondary">
                  {item.subtitle} · {item.craftTime}
                </span>
                <h3 className="font-headline text-xl font-semibold text-on-surface">
                  {item.title}
                </h3>
                <p className="font-body text-sm text-on-surface-variant">
                  {item.description}
                </p>
                <div className="mt-auto pt-3 flex items-center justify-between border-t border-outline-variant">
                  <span className="font-label text-xs font-bold text-primary tabular-nums">
                    {item.priceRange}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectShawlType(item);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 font-label text-xs font-bold uppercase tracking-wider text-primary hover:text-secondary cursor-pointer"
                  >
                    <span>Shop Weave</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

interface ClientCareModalProps {
  topic: ClientCareTopic | null;
  onClose: () => void;
}

export function ClientCareModal({ topic, onClose }: ClientCareModalProps) {
  const { settings } = useStore();
  if (!topic) return null;

  const CLIENT_CARE_COPY: Record<
    ClientCareTopic,
    { kicker: string; title: string; points: string[] }
  > = {
    about: {
      kicker: 'Our Heritage',
      title: `About ${settings.storeName}`,
      points: [
        `Founded between Lahore and the craft valleys of Kashmir and Swat, ${settings.storeName} preserves hand-spun Ladakhi Pashmina, wooden-bobbin Kani looms, and fine Sozni needlework.`,
        'Each heirloom shawl is produced in small seasonal batches taking 3 to 24 weeks to complete, paired with breathable winter khaddar and merino knitwear.',
      ],
    },
    shipping: {
      kicker: 'Nationwide Delivery',
      title: 'Shipping & Returns',
      points: [
        'Complimentary Cash on Delivery across Lahore, Islamabad, Karachi, and all major cities in Pakistan within 2–4 working days.',
        'Unworn garments and shawls with original atelier tags and dust bags may be exchanged or returned within 14 days of delivery.',
      ],
    },
    privacy: {
      kicker: 'Client Trust',
      title: 'Privacy Policy',
      points: [
        'Delivery details entered during Cash on Delivery checkout are used solely to dispatch your parcel and coordinate courier confirmation.',
        'Your shopping bag and wishlist preferences remain stored locally on your device unless you submit a Cash on Delivery order.',
      ],
    },
    contact: {
      kicker: 'Atelier Concierge',
      title: `Contact ${settings.storeName}`,
      points: [
        'Lahore Flagship Salon: Gulberg III, Lahore · Open Mon–Sat 11:00 AM – 9:00 PM.',
        `Client Care & Custom Bridal Shawl Appointments: ${settings.contactPhone} · ${settings.contactEmail}`,
      ],
    },
  };

  const info = CLIENT_CARE_COPY[topic];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="care-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-surface-container-lowest border border-outline-variant rounded-lg shadow-2xl p-6 lg:p-8 flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="font-label text-xs font-bold uppercase tracking-widest text-secondary">
              {info.kicker}
            </span>
            <h2
              id="care-modal-title"
              className="font-headline text-[28px] leading-[34px] font-semibold text-on-surface"
            >
              {info.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="w-9 h-9 rounded-full border border-outline-variant inline-flex items-center justify-center text-on-surface hover:border-primary cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-3 py-2">
          {info.points.map((point, idx) => (
            <div key={idx} className="flex items-start gap-2.5 text-sm leading-[22px] text-on-surface-variant">
              <Check className="h-4 w-4 text-primary shrink-0 mt-1" aria-hidden="true" />
              <p>{point}</p>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="self-end px-6 py-2.5 rounded bg-primary text-on-primary font-label text-xs font-bold uppercase tracking-wider hover:bg-primary-container transition-colors cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>
  );
}
